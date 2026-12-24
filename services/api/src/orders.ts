// Orders and their payments (ADR-007, section 2). In the pilot, the app gets
// a short-lived checkout token for the signed-in account (SWR-APP-099), and
// the web checkout creates the order with it (SWR-WEB-002). The API takes
// the amount only from its price table (SWR-API-034) and creates the
// payment at Mollie. Mollie then calls the webhook with the payment's ID
// only. The API fetches the payment and trusts nothing else, and it grants
// access only when the payment is paid (SWR-API-035): one entitlement for
// each package of the order, however often the webhook comes
// (SWR-API-036), from the time of payment until the access period has
// passed, without renewal (SWR-API-037).
import { createHash, randomBytes, randomUUID } from 'node:crypto';

import { and, eq, gt, lt } from 'drizzle-orm';
import { Hono } from 'hono';
import { z } from 'zod';

import type { Auth } from './auth.ts';
import { accessPeriods, descriptionOf, productIn, type Catalogue } from './catalogue.ts';
import type { Database } from './db/database.ts';
import { checkoutTokens, entitlements, orders } from './db/schema.ts';
import { swedishDate } from './invitations.ts';
import type { Logger } from './log.ts';
import {
  molliePaymentId,
  type Payment,
  type PaymentMode,
  type PaymentProvider,
  type PaymentStatus,
} from './mollie.ts';
import { priceList, priceOf, vatIn } from './prices.ts';

/** How long a checkout token holds, from the app to the payment. */
const checkoutTokenMinutes = 60;

/** Mollie and the addresses of the checkout. */
export interface PaymentOptions {
  provider: PaymentProvider;
  /** Where Mollie calls the webhook, such as https://api.teoriproffs.se/api/payments/webhook. */
  webhookUrl: string;
  /** The web checkout's result page, to which Mollie sends the buyer back with ?order=<id> (SWR-WEB-006). */
  resultUrl: string;
  /** The web checkout's first page (W01), which the app opens with a checkout token (SWR-APP-099). */
  checkoutUrl: string;
}

function hashOf(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

/** Creates a checkout token for the account, and deletes the account's expired tokens. */
async function createCheckoutToken(
  db: Database,
  userId: string,
  now: Date,
): Promise<{ token: string; expiresAt: string }> {
  const token = randomBytes(32).toString('base64url');
  const expiresAt = new Date(now.getTime() + checkoutTokenMinutes * 60_000);
  await db
    .delete(checkoutTokens)
    .where(and(eq(checkoutTokens.userId, userId), lt(checkoutTokens.expiresAt, now)));
  await db
    .insert(checkoutTokens)
    .values({ tokenHash: hashOf(token), userId, createdAt: now, expiresAt });
  return { token, expiresAt: expiresAt.toISOString() };
}

/**
 * The address at which the app opens the web checkout: its first page, with
 * the token in the fragment, as #token=<token>. A browser never sends the
 * fragment to a server, so the token reaches no server log and no Referer
 * header. The checkout reads it in the browser and sends it with the order
 * (D-126).
 */
function checkoutAddress(checkoutUrl: string, token: string): string {
  const address = new URL(checkoutUrl);
  address.hash = new URLSearchParams({ token }).toString();
  return address.href;
}

/** The account of a checkout token that still holds. */
async function accountOfToken(db: Database, token: string, now: Date): Promise<string | undefined> {
  const [row] = await db
    .select({ userId: checkoutTokens.userId })
    .from(checkoutTokens)
    .where(and(eq(checkoutTokens.tokenHash, hashOf(token)), gt(checkoutTokens.expiresAt, now)));
  return row?.userId;
}

/** An order as the web checkout's result page shows it (SWR-WEB-006). */
export interface OrderView {
  id: string;
  product: string;
  packages: string[];
  months: number;
  /** The price with VAT, in the currency's minor unit. */
  amount: number;
  vat: number;
  currency: string;
  status: PaymentStatus;
  mode: PaymentMode;
  createdAt: string;
  paidAt: string | null;
}

function orderView(order: typeof orders.$inferSelect): OrderView {
  return {
    id: order.id,
    product: order.product,
    packages: order.packages,
    months: order.months,
    amount: order.amount,
    vat: order.vat,
    currency: order.currency,
    status: order.status,
    mode: order.mode,
    createdAt: order.createdAt.toISOString(),
    paidAt: order.paidAt?.toISOString() ?? null,
  };
}

/**
 * An order as the web checkout sends it. The request names no amount: an
 * amount in it is dropped, and the price comes only from the price table
 * (SWR-API-034).
 */
const orderRequest = z.object({
  checkoutToken: z.string().min(1).max(200),
  product: z.string().min(1).max(100),
  months: z.literal(accessPeriods, { error: 'must be 3, 6 or 12' }),
});

type OrderRefusal = 'invalid token' | 'unknown product' | 'no price' | 'payment failed';

/** Creates an order with the price from the price table, and its payment at Mollie. */
async function createOrder(
  db: Database,
  payments: PaymentOptions,
  catalogue: Catalogue,
  request: z.output<typeof orderRequest>,
  now: Date,
  log: Logger,
): Promise<{ order: OrderView; checkoutUrl: string } | { refused: OrderRefusal }> {
  const userId = await accountOfToken(db, request.checkoutToken, now);
  if (userId === undefined) return { refused: 'invalid token' };
  const product = productIn(catalogue, request.product);
  if (product === undefined) return { refused: 'unknown product' };
  const price = await priceOf(db, product.id, request.months);
  if (price === undefined) return { refused: 'no price' };

  const id = randomUUID();
  await db.insert(orders).values({
    id,
    userId,
    product: product.id,
    packages: product.packages,
    months: request.months,
    amount: price.amount,
    vat: vatIn(price.amount),
    currency: price.currency,
    status: 'open',
    mode: payments.provider.mode,
    createdAt: now,
  });
  const redirectUrl = new URL(payments.resultUrl);
  redirectUrl.searchParams.set('order', id);
  let payment: Payment;
  try {
    payment = await payments.provider.createPayment({
      money: price,
      description: descriptionOf(catalogue, product, request.months),
      orderId: id,
      redirectUrl: redirectUrl.href,
      webhookUrl: payments.webhookUrl,
    });
  } catch (error) {
    await db.update(orders).set({ status: 'failed' }).where(eq(orders.id, id));
    log('error', { event: 'payment-not-created', orderId: id, error: (error as Error).message });
    return { refused: 'payment failed' };
  }
  const [order] = await db
    .update(orders)
    .set({ paymentId: payment.id, status: payment.status })
    .where(eq(orders.id, id))
    .returning();
  if (order === undefined || payment.checkoutUrl === null) {
    log('error', { event: 'payment-without-checkout', orderId: id, paymentId: payment.id });
    return { refused: 'payment failed' };
  }
  log('info', { event: 'order-created', orderId: id, paymentId: payment.id, mode: order.mode });
  return { order: orderView(order), checkoutUrl: payment.checkoutUrl };
}

/**
 * The day that is the given number of months after a day, such as
 * 2027-08-10 for 6 months after 2027-02-10. A day that the month lacks
 * becomes the month's last day: 6 months after 2027-08-31 is 2028-02-29.
 */
function addMonths(day: string, months: number): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
  if (match === null) throw new Error(`${day} is not a day such as 2027-02-10.`);
  const year = Number(match[1]);
  const month = Number(match[2]) - 1 + months;
  const lastOfMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const date = Math.min(Number(match[3]), lastOfMonth);
  return new Date(Date.UTC(year, month, date)).toISOString().slice(0, 10);
}

/** What a confirmation did: the order's new status, or why it changed nothing. */
type Confirmation = PaymentStatus | 'unknown' | 'other amount';

/**
 * Fetches a payment from Mollie and applies it to its order. A paid order
 * gives an entitlement to each of its packages from the time of payment.
 * The access holds until the end of the Swedish day on which its period
 * ends, so it never ends before the period has passed (SWR-API-037).
 */
async function confirmPayment(
  db: Database,
  provider: PaymentProvider,
  paymentId: string,
  now: Date,
): Promise<{ confirmation: Confirmation; orderId: string | null }> {
  const payment = await provider.getPayment(paymentId);
  const orderId = payment?.orderId ?? null;
  if (payment === undefined || orderId === null) return { confirmation: 'unknown', orderId: null };
  return db.transaction(async (tx) => {
    const [order] = await tx.select().from(orders).where(eq(orders.id, orderId)).for('update');
    if (
      order?.mode !== payment.mode ||
      (order.paymentId !== null && order.paymentId !== payment.id)
    ) {
      return { confirmation: 'unknown' as const, orderId: null };
    }
    // Never give access for a payment of another amount than the order's.
    if (payment.money.amount !== order.amount || payment.money.currency !== order.currency) {
      return { confirmation: 'other amount' as const, orderId };
    }
    // A paid order stays paid. A refund ends its access in its own way (SWR-API-049).
    const status = order.status === 'paid' ? 'paid' : payment.status;
    const paidAt = order.paidAt ?? (status === 'paid' ? (payment.paidAt ?? now) : null);
    await tx
      .update(orders)
      .set({ status, paymentId: payment.id, paidAt })
      .where(eq(orders.id, orderId));
    const userId = order.userId;
    if (paidAt !== null && userId !== null) {
      await tx
        .insert(entitlements)
        .values(
          order.packages.map((pkg) => ({
            userId,
            package: pkg,
            source: 'web-purchase' as const,
            orderId,
            startsAt: paidAt,
            endsOn: addMonths(swedishDate(paidAt), order.months),
            createdAt: now,
          })),
        )
        .onConflictDoNothing({ target: [entitlements.orderId, entitlements.package] });
    }
    return { confirmation: status, orderId };
  });
}

const orderRefusals = {
  'invalid token': {
    status: 401,
    error: 'The checkout link has expired. Open the checkout again from the app.',
  },
  'unknown product': { status: 404, error: 'There is no such package or bundle.' },
  'no price': { status: 409, error: 'The package has no price for the access period.' },
  'payment failed': { status: 502, error: 'The payment could not be started. Try again later.' },
} as const;

export interface OrderOptions {
  db: Database;
  auth: Auth;
  catalogue: Catalogue;
  /** Mollie and the addresses of the checkout, or undefined while payments are off. */
  payments: PaymentOptions | undefined;
  log: Logger;
}

/**
 * The routes of the purchase: the prices for the web checkout, the
 * checkout token for the app, the orders and Mollie's webhook.
 */
export function orderRoutes({ db, auth, catalogue, payments, log }: OrderOptions): Hono {
  const routes = new Hono();

  // The prices that the web checkout shows (SWR-WEB-001). They need no session.
  routes.get('/prices', async (c) => {
    const priced = (await priceList(db, catalogue)).filter((price) => price.amount !== null);
    return c.json({
      prices: priced.map(({ product, kind, packages, months, amount, vat, currency }) => ({
        product,
        kind,
        packages,
        months,
        amount,
        vat,
        currency,
      })),
    });
  });

  // A checkout token for the signed-in account, with the address at which the app opens the
  // web checkout (SWR-APP-099). While payments are off, there is nothing to buy, and the app
  // says so.
  routes.post('/checkout-tokens', async (c) => {
    const session = await auth.api.getSession({ headers: c.req.raw.headers });
    if (session === null) return c.json({ error: 'Sign in first.' }, 401);
    if (payments === undefined) return c.json({ error: 'Payments are off.' }, 503);
    const { token, expiresAt } = await createCheckoutToken(db, session.user.id, new Date());
    return c.json({ token, expiresAt, url: checkoutAddress(payments.checkoutUrl, token) }, 201);
  });

  // The web checkout creates an order with a checkout token, and sends the buyer to Mollie (SWR-WEB-002).
  routes.post('/orders', async (c) => {
    if (payments === undefined) return c.json({ error: 'Payments are off.' }, 503);
    const request = orderRequest.safeParse(await c.req.json().catch(() => null));
    if (!request.success) {
      return c.json({ error: 'Invalid order.', issues: z.flattenError(request.error) }, 400);
    }
    const result = await createOrder(db, payments, catalogue, request.data, new Date(), log);
    if ('refused' in result) {
      const refusal = orderRefusals[result.refused];
      return c.json({ error: refusal.error, refused: result.refused }, refusal.status);
    }
    return c.json(result, 201);
  });

  // The order's status for the web checkout's result page (SWR-WEB-006). Its random ID is the key.
  routes.get('/orders/:id', async (c) => {
    const id = z.uuid().safeParse(c.req.param('id'));
    const [order] = id.success ? await db.select().from(orders).where(eq(orders.id, id.data)) : [];
    if (order === undefined) return c.json({ error: 'There is no such order.' }, 404);
    return c.json({ order: orderView(order) });
  });

  // Mollie's webhook, whose body holds only the payment's ID (SWR-API-035).
  routes.post('/payments/webhook', async (c) => {
    if (payments === undefined) return c.json({ error: 'Payments are off.' }, 503);
    const body: Record<string, unknown> = await c.req.parseBody().catch(() => ({}));
    const id = body.id;
    if (typeof id !== 'string' || !molliePaymentId.test(id)) {
      return c.json({ error: 'Expected the ID of a payment.' }, 400);
    }
    try {
      const { confirmation, orderId } = await confirmPayment(db, payments.provider, id, new Date());
      log(confirmation === 'other amount' ? 'error' : 'info', {
        event: 'payment-confirmed',
        paymentId: id,
        orderId,
        confirmation,
      });
    } catch (error) {
      log('error', {
        event: 'payment-not-fetched',
        paymentId: id,
        error: (error as Error).message,
      });
      // Mollie calls again with a growing interval for 26 hours.
      return c.json({ error: 'The payment could not be fetched.' }, 503);
    }
    // Also for an unknown ID, as Mollie recommends, so that the answer tells nothing.
    return c.body(null, 200);
  });

  return routes;
}
