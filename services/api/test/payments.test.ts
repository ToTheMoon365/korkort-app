// Orders and payments with Mollie in test mode (ADR-007, WP-028): the price
// comes only from the price table (SWR-API-034), Mollie's webhook gives
// access only for a paid payment (SWR-API-035), once (SWR-API-036), for the
// access period (SWR-API-037), and the pilot refuses Mollie's live key
// (SWR-API-039). A stand-in answers for Mollie.
import { eq } from 'drizzle-orm';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { descriptionOf, pilotCatalogue, productsOf } from '../src/catalogue.ts';
import {
  createApp,
  mollie,
  schema,
  type LogEntry,
  type LogLevel,
  type OrderView,
  type PriceView,
  type SyncResponse,
} from '../src/index.ts';

import {
  adminRequest,
  fakeMollie,
  invite,
  signedIn,
  staffSignedIn,
  testApi,
  type FakeMollie,
  type TestApi,
} from './harness.ts';

// 10:00 in Stockholm on 10 February 2027.
const now = new Date('2027-02-10T09:00:00Z');
const minute = 60 * 1000;
const webhookUrl = 'https://api.teoriproffs.example/api/payments/webhook';
const resultUrl = 'https://teoriproffs.example/kop/resultat';
const checkoutUrl = 'https://teoriproffs.example/kop';
const catalogue = [
  { id: 'se-b', country: 'SE', licenceCategory: 'B' },
  { id: 'se-am', country: 'SE', licenceCategory: 'AM' },
];

let api: TestApi;
let stand: FakeMollie;
let owner: string;
let learner: string;
let logged: { level: LogLevel; entry: LogEntry }[];

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'], now });
  stand = fakeMollie();
  logged = [];
  api = await testApi({
    payments: {
      provider: mollie({ apiKey: stand.apiKey, fetch: stand.fetch }),
      webhookUrl,
      resultUrl,
      checkoutUrl,
    },
    catalogue,
    log: (level, entry) => {
      logged.push({ level, entry });
    },
  });
  owner = await staffSignedIn(api, 'owner@example.org');
  // The invitation's access ends before the purchased access, so that the two stay apart.
  await invite(api, 'tester@example.org', { accessEndsOn: '2027-03-31' });
  learner = await signedIn(api, 'tester@example.org');
});

afterEach(async () => {
  vi.useRealTimers();
  await api.close();
});

async function setPrice(product: string, months: number, amount: number) {
  const response = await adminRequest(api, owner, 'POST', '/prices', { product, months, amount });
  expect(response.status).toBe(200);
}

/** A checkout token for the learner (SWR-WEB-002). */
async function checkoutToken(token: string | null = learner): Promise<Response> {
  return api.app.request('/api/checkout-tokens', {
    method: 'POST',
    headers: token === null ? {} : { authorization: `Bearer ${token}` },
  });
}

async function newCheckoutToken(): Promise<string> {
  const response = await checkoutToken();
  expect(response.status).toBe(201);
  return ((await response.json()) as { token: string }).token;
}

/** Sends an order as the web checkout does. */
async function order(body: object): Promise<Response> {
  return api.app.request('/api/orders', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
}

/** Orders a product and returns the order with Mollie's payment ID. */
async function ordered(
  product: string,
  months: number,
): Promise<OrderView & { paymentId: string }> {
  const response = await order({ checkoutToken: await newCheckoutToken(), product, months });
  expect(response.status).toBe(201);
  const { order: created } = (await response.json()) as { order: OrderView };
  const [row] = await api.db.select().from(schema.orders).where(eq(schema.orders.id, created.id));
  if (row?.paymentId === undefined || row.paymentId === null) {
    throw new Error('The order has no payment.');
  }
  return { ...created, paymentId: row.paymentId };
}

/** Calls the webhook as Mollie does, with the payment's ID only. */
async function webhook(id: string): Promise<Response> {
  return api.app.request('/api/payments/webhook', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: `id=${id}`,
  });
}

/** The entitlements that purchases gave. */
async function purchased() {
  const rows = await api.db
    .select()
    .from(schema.entitlements)
    .where(eq(schema.entitlements.source, 'web-purchase'));
  return rows.map((row) => ({
    package: row.package,
    orderId: row.orderId,
    startsAt: row.startsAt.toISOString(),
    endsOn: row.endsOn,
  }));
}

async function orderStatus(id: string): Promise<OrderView> {
  const response = await api.app.request(`/api/orders/${id}`);
  expect(response.status).toBe(200);
  return ((await response.json()) as { order: OrderView }).order;
}

/** What the next sync gives the app of an account, the learner's unless another is given. */
async function synced(token = learner): Promise<SyncResponse> {
  const response = await api.app.request('/api/sync', {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
    body: JSON.stringify({ cursor: null }),
  });
  expect(response.status).toBe(200);
  return (await response.json()) as SyncResponse;
}

describe('the order amount (SWR-API-034)', () => {
  it('TC-API-022 creates the payment with the price from the price table, whatever amount the request names', async () => {
    await setPrice('se-b', 3, 34_900);
    const response = await order({
      checkoutToken: await newCheckoutToken(),
      product: 'se-b',
      months: 3,
      amount: 100,
      price: { currency: 'SEK', value: '1.00' },
    });
    expect(response.status).toBe(201);
    const { order: created, checkoutUrl } = (await response.json()) as {
      order: OrderView;
      checkoutUrl: string;
    };
    expect(created).toMatchObject({
      product: 'se-b',
      packages: ['se-b'],
      months: 3,
      amount: 34_900,
      vat: 6_980,
      currency: 'SEK',
      status: 'open',
      mode: 'test',
    });
    expect(checkoutUrl).toMatch(/^https:\/\/www\.mollie\.com\/checkout\/test-mode\?/);

    expect(stand.requests).toHaveLength(1);
    expect(stand.requests[0]).toEqual({
      method: 'POST',
      url: 'https://api.mollie.com/v2/payments',
      body: {
        amount: { currency: 'SEK', value: '349.00' },
        description: 'Teoriproffs, behörighet B, 3 månader',
        redirectUrl: `${resultUrl}?order=${created.id}`,
        webhookUrl,
        metadata: { orderId: created.id },
        method: ['swish', 'creditcard'],
        locale: 'sv_SE',
      },
    });
  });
});

describe('the confirmation of a payment (SWR-API-035 to SWR-API-037)', () => {
  it('TC-API-023 gives access only for a paid payment, once, from the time of payment until the period has passed', async () => {
    await setPrice('se-b', 3, 34_900);
    const bought = await ordered('se-b', 3);

    // The webhook of an open payment, and one with an ID that Mollie does not know.
    expect((await webhook(bought.paymentId)).status).toBe(200);
    expect((await webhook('tr_unknown0000')).status).toBe(200);
    expect(await purchased()).toEqual([]);
    expect((await orderStatus(bought.id)).status).toBe('open');

    // The tester pays five minutes later, and Mollie calls three times.
    const paidAt = new Date(now.getTime() + 5 * minute);
    stand.pay(bought.paymentId, paidAt);
    vi.setSystemTime(paidAt.getTime() + minute);
    for (let call = 0; call < 3; call += 1) {
      expect((await webhook(bought.paymentId)).status).toBe(200);
    }
    expect(await purchased()).toEqual([
      {
        package: 'se-b',
        orderId: bought.id,
        startsAt: paidAt.toISOString(),
        endsOn: '2027-05-10',
      },
    ]);
    expect(await orderStatus(bought.id)).toMatchObject({
      status: 'paid',
      paidAt: paidAt.toISOString(),
    });
    expect((await synced()).entitlements).toContainEqual({
      package: 'se-b',
      endsOn: '2027-05-10',
    });

    // The access holds on its last day, and ends with it: nothing renews it.
    vi.setSystemTime(new Date('2027-05-10T21:59:00Z'));
    learner = await signedIn(api, 'tester@example.org');
    expect((await synced()).entitlements).toEqual([{ package: 'se-b', endsOn: '2027-05-10' }]);
    vi.setSystemTime(new Date('2027-05-10T22:00:00Z'));
    expect((await synced()).entitlements).toEqual([]);
    expect(stand.requests.filter((request) => request.method === 'POST')).toHaveLength(1);
    expect(await api.db.select().from(schema.orders)).toHaveLength(1);
    expect(await purchased()).toHaveLength(1);
  });

  it('ends a period that starts on a day the end month lacks on the month’s last day', async () => {
    await setPrice('se-b', 3, 34_900);
    vi.setSystemTime(new Date('2027-11-30T08:00:00Z'));
    learner = await signedIn(api, 'tester@example.org');
    const bought = await ordered('se-b', 3);
    stand.pay(bought.paymentId, new Date('2027-11-30T08:02:00Z'));
    await webhook(bought.paymentId);
    expect((await purchased())[0]?.endsOn).toBe('2028-02-29');
  });

  it('gives no access for a payment of another amount, nor to a deleted account', async () => {
    await setPrice('se-b', 1, 19_900);
    const changed = await ordered('se-b', 1);
    stand.payment(changed.paymentId).amount.value = '1.00';
    stand.pay(changed.paymentId, now);
    expect((await webhook(changed.paymentId)).status).toBe(200);
    expect(await purchased()).toEqual([]);
    expect((await orderStatus(changed.id)).status).toBe('open');
    expect(logged).toContainEqual({
      level: 'error',
      entry: {
        event: 'payment-confirmed',
        paymentId: changed.paymentId,
        orderId: changed.id,
        confirmation: 'other amount',
      },
    });

    const orphan = await ordered('se-b', 1);
    await api.db.delete(schema.users).where(eq(schema.users.email, 'tester@example.org'));
    stand.pay(orphan.paymentId, now);
    expect((await webhook(orphan.paymentId)).status).toBe(200);
    expect(await purchased()).toEqual([]);
    expect((await orderStatus(orphan.id)).status).toBe('paid');
  });

  it('asks Mollie to call again while it cannot fetch the payment', async () => {
    await setPrice('se-b', 3, 34_900);
    const bought = await ordered('se-b', 3);
    stand.pay(bought.paymentId, now);
    stand.setReachable(false);
    expect((await webhook(bought.paymentId)).status).toBe(503);
    expect(await purchased()).toEqual([]);
    stand.setReachable(true);
    expect((await webhook(bought.paymentId)).status).toBe(200);
    expect(await purchased()).toHaveLength(1);
    expect((await webhook('not-a-payment')).status).toBe(400);
  });
});

describe('the purchases in the sync (SWR-API-110)', () => {
  it('TC-API-065 gives the account its own orders that are paid or wait for their payment, the latest first', async () => {
    await setPrice('se-b', 1, 19_900);
    await setPrice('se-b', 3, 34_900);
    const month = await ordered('se-b', 1);
    vi.setSystemTime(now.getTime() + 10 * minute);
    const quarter = await ordered('se-b', 3);
    const failed = await ordered('se-b', 1);
    // A buyer who opens the checkout and never pays leaves an open order.
    await ordered('se-b', 1);

    const paidAt = new Date(now.getTime() + 2 * minute);
    stand.pay(month.paymentId, paidAt);
    stand.setStatus(quarter.paymentId, 'pending');
    stand.setStatus(failed.paymentId, 'failed');
    for (const { paymentId } of [month, quarter, failed]) await webhook(paymentId);

    // Another account buys too, and its sync has only its own purchase.
    await invite(api, 'other@example.org');
    const other = await signedIn(api, 'other@example.org');
    const token = ((await (await checkoutToken(other)).json()) as { token: string }).token;
    const response = await order({ checkoutToken: token, product: 'se-b', months: 1 });
    const { order: theirs } = (await response.json()) as { order: OrderView };
    const [row] = await api.db.select().from(schema.orders).where(eq(schema.orders.id, theirs.id));
    stand.pay(row?.paymentId ?? '', now);
    await webhook(row?.paymentId ?? '');

    const number = (id: string) => `${id.slice(0, 4)} ${id.slice(4, 8)}`.toUpperCase();
    const paid = {
      id: month.id,
      number: number(month.id),
      soldBy: 'web',
      packages: ['se-b'],
      months: 1,
      endsOn: '2027-03-10',
      amount: 19_900,
      vat: 3_980,
      currency: 'SEK',
      status: 'paid',
      orderedAt: now.getTime(),
      paidAt: paidAt.getTime(),
      test: true,
    };
    const waiting = {
      ...paid,
      id: quarter.id,
      number: number(quarter.id),
      months: 3,
      endsOn: null,
      amount: 34_900,
      vat: 6_980,
      status: 'waiting',
      orderedAt: now.getTime() + 10 * minute,
      paidAt: null,
    };
    expect((await synced()).purchases).toEqual([waiting, paid]);
    expect((await synced(other)).purchases.map(({ id }) => id)).toEqual([theirs.id]);

    const answeredAt = new Date(now.getTime() + 30 * minute);
    stand.pay(quarter.paymentId, answeredAt);
    await webhook(quarter.paymentId);
    expect((await synced()).purchases).toEqual([
      { ...waiting, endsOn: '2027-05-10', status: 'paid', paidAt: answeredAt.getTime() },
      paid,
    ]);
  });
});

describe('the order', () => {
  it('gives the address of the web checkout with a token for the signed-in account (SWR-WEB-002)', async () => {
    const response = await checkoutToken();
    expect(response.status).toBe(201);
    const { token, expiresAt, url } = (await response.json()) as {
      token: string;
      expiresAt: string;
      url: string;
    };
    expect(token).toMatch(/^[\w-]{43}$/);
    expect(expiresAt).toBe(new Date(now.getTime() + 60 * 60_000).toISOString());
    // The token travels in the fragment, which a browser never sends to a server (D-126).
    expect(url).toBe(`${checkoutUrl}#token=${token}`);
  });

  it('gives no checkout token while payments are off', async () => {
    const off = await testApi({ catalogue });
    try {
      await invite(off, 'tester@example.org', { accessEndsOn: '2027-03-31' });
      const signedInLearner = await signedIn(off, 'tester@example.org');
      const response = await off.app.request('/api/checkout-tokens', {
        method: 'POST',
        headers: { authorization: `Bearer ${signedInLearner}` },
      });
      expect(response.status).toBe(503);
      expect(await response.json()).toEqual({ error: 'Payments are off.' });
    } finally {
      await off.close();
    }
  });

  it('needs a checkout token that holds, a product of the catalogue and a price', async () => {
    expect((await checkoutToken(null)).status).toBe(401);
    await setPrice('se-b', 3, 34_900);
    const token = await newCheckoutToken();
    const refused = async (body: object) => {
      const response = await order(body);
      return [response.status, ((await response.json()) as { refused?: string }).refused];
    };
    expect(await refused({ checkoutToken: token, product: 'se-x', months: 3 })).toEqual([
      404,
      'unknown product',
    ]);
    expect(await refused({ checkoutToken: token, product: 'se-am', months: 3 })).toEqual([
      409,
      'no price',
    ]);
    expect(await refused({ checkoutToken: token, product: 'se-b', months: 6 })).toEqual([
      400,
      undefined,
    ]);
    expect(await refused({ checkoutToken: 'forged', product: 'se-b', months: 3 })).toEqual([
      401,
      'invalid token',
    ]);
    vi.setSystemTime(now.getTime() + 61 * minute);
    expect(await refused({ checkoutToken: token, product: 'se-b', months: 3 })).toEqual([
      401,
      'invalid token',
    ]);
    expect(stand.requests).toEqual([]);
  });

  it('keeps a failed order when Mollie cannot create the payment', async () => {
    await setPrice('se-b', 3, 34_900);
    const token = await newCheckoutToken();
    stand.setReachable(false);
    const response = await order({ checkoutToken: token, product: 'se-b', months: 3 });
    expect(response.status).toBe(502);
    const [stored] = await api.db.select().from(schema.orders);
    expect(stored?.status).toBe('failed');
    expect(stored?.paymentId).toBeNull();
  });

  it('TC-API-025 stores and logs nothing of card details that a request carries', async () => {
    await setPrice('se-b', 3, 34_900);
    const card = '4111111111111111';
    const response = await order({
      checkoutToken: await newCheckoutToken(),
      product: 'se-b',
      months: 3,
      cardNumber: card,
      card: { number: card, cvc: '123' },
    });
    expect(response.status).toBe(201);
    const stored = JSON.stringify(await api.db.select().from(schema.orders));
    expect(stored).not.toContain(card);
    expect(JSON.stringify(logged)).not.toContain(card);
    expect(JSON.stringify(stand.requests)).not.toContain(card);
  });
});

describe('the prices (SWR-API-033, SWR-ADM-016)', () => {
  it('lists every product and period for the admin, and only the priced ones for the web checkout', async () => {
    await setPrice('se-bundle', 12, 79_900);
    const admin = await adminRequest(api, owner, 'GET', '/prices');
    const { prices } = (await admin.json()) as { prices: PriceView[] };
    expect(prices.map((price) => [price.product, price.months, price.amount])).toEqual([
      ['se-b', 1, null],
      ['se-b', 3, null],
      ['se-b', 12, null],
      ['se-am', 1, null],
      ['se-am', 3, null],
      ['se-am', 12, null],
      ['se-bundle', 1, null],
      ['se-bundle', 3, null],
      ['se-bundle', 12, 79_900],
    ]);
    const web = await api.app.request('/api/prices');
    expect(await web.json()).toEqual({
      prices: [
        {
          product: 'se-bundle',
          kind: 'bundle',
          packages: ['se-b', 'se-am'],
          months: 12,
          amount: 79_900,
          vat: 15_980,
          currency: 'SEK',
        },
      ],
    });

    expect(
      (
        await adminRequest(api, owner, 'POST', '/prices', {
          product: 'se-x',
          months: 3,
          amount: 100,
        })
      ).status,
    ).toBe(404);
    expect(
      (
        await adminRequest(api, owner, 'POST', '/prices', {
          product: 'se-b',
          months: 3,
          amount: 99,
        })
      ).status,
    ).toBe(400);
    expect((await adminRequest(api, learner, 'GET', '/prices')).status).toBe(403);
  });
});

describe('what is sold (D-203)', () => {
  it('TC-API-021 sells no bundle while the country has one package, and names a single month', () => {
    expect(productsOf(pilotCatalogue).map((product) => product.id)).toEqual(['se-b']);
    expect(productsOf(catalogue).map((product) => product.id)).toEqual([
      'se-b',
      'se-am',
      'se-bundle',
    ]);

    const names = productsOf(catalogue).flatMap((product) =>
      [1, 12].map((months) => descriptionOf(catalogue, product, months)),
    );
    expect(names).toEqual([
      'Teoriproffs, behörighet B, 1 månad',
      'Teoriproffs, behörighet B, 12 månader',
      'Teoriproffs, behörighet AM, 1 månad',
      'Teoriproffs, behörighet AM, 12 månader',
      'Teoriproffs, alla behörigheter, 1 månad',
      'Teoriproffs, alla behörigheter, 12 månader',
    ]);
  });
});

describe('test mode in the pilot (SWR-API-039)', () => {
  it('TC-API-024 refuses to start with a live key in the pilot, and starts with a test key', () => {
    const options = {
      db: api.db,
      auth: api.auth,
      mailer: { send: () => Promise.resolve() },
      appUrl: 'https://teoriproffs.example/app',
    };
    const payments = (apiKey: string) => ({
      provider: mollie({ apiKey, fetch: stand.fetch }),
      webhookUrl,
      resultUrl,
      checkoutUrl,
    });
    expect(() =>
      createApp({ ...options, payments: payments('live_teoriproffsLiveKey0001') }),
    ).toThrow(
      "The pilot moves no real money: give Mollie's test key, which starts with test_ (SWR-API-039, D-039).",
    );
    expect(() =>
      createApp({ ...options, phase: 'pilot', payments: payments('live_teoriproffsLiveKey0001') }),
    ).toThrow(/test_/);
    expect(() =>
      createApp({ ...options, payments: payments('test_teoriproffsTestKey0001') }),
    ).not.toThrow();
    expect(() =>
      createApp({ ...options, phase: 'launch', payments: payments('live_teoriproffsLiveKey0001') }),
    ).not.toThrow();
    expect(() => mollie({ apiKey: 'sk_teoriproffs' })).toThrow(
      'A Mollie API key starts with test_ or live_.',
    );
  });
});
