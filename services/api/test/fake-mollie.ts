// A stand-in for Mollie's Payments API in the tests (ADR-007, section 4:
// automated tests never call Mollie). It answers with the shapes of
// Mollie's API reference: a payment object with its status, amount,
// metadata, mode and the link to the checkout page, and a problem object
// for an error. Like Mollie, it checks the API key and the request.
import { randomBytes } from 'node:crypto';

import { mollieApiUrl, type Fetch, type PaymentStatus } from '../src/index.ts';

interface StoredPayment {
  id: string;
  mode: 'test';
  status: PaymentStatus;
  createdAt: string;
  paidAt?: string;
  amount: { currency: string; value: string };
  description: string;
  method: unknown;
  locale: unknown;
  redirectUrl: string;
  webhookUrl: string;
  metadata: unknown;
}

function hal(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/hal+json' },
  });
}

function problem(status: number, title: string, detail: string): Response {
  return new Response(JSON.stringify({ status, title, detail }), {
    status,
    headers: { 'content-type': 'application/problem+json' },
  });
}

function resource(payment: StoredPayment) {
  const links: Record<string, { href: string; type: string }> = {
    self: { href: `${mollieApiUrl}/payments/${payment.id}`, type: 'application/hal+json' },
  };
  if (payment.status === 'open') {
    links.checkout = {
      href: `https://www.mollie.com/checkout/test-mode?method=swish&token=${payment.id}`,
      type: 'text/html',
    };
  }
  return { resource: 'payment', ...payment, sequenceType: 'oneoff', _links: links };
}

/** A body of a create request in the shape that Mollie accepts. */
function invalidIn(body: Record<string, unknown>): string | undefined {
  const amount = body.amount as { currency?: unknown; value?: unknown } | undefined;
  if (typeof amount?.currency !== 'string' || !/^[A-Z]{3}$/.test(amount.currency)) {
    return 'The amount currency is invalid.';
  }
  if (typeof amount.value !== 'string' || !/^\d+\.\d{2}$/.test(amount.value)) {
    return 'The amount contains an invalid value.';
  }
  if (typeof body.description !== 'string' || body.description === '') {
    return 'The description is empty.';
  }
  if (typeof body.redirectUrl !== 'string') return 'The redirect URL is missing.';
  if (typeof body.webhookUrl !== 'string' || new URL(body.webhookUrl).hostname === 'localhost') {
    return "The webhook URL is invalid because it is unreachable from Mollie's point of view.";
  }
  return undefined;
}

export type FakeMollie = ReturnType<typeof fakeMollie>;

/** A stand-in for Mollie with a test key. */
export function fakeMollie(apiKey = 'test_teoriproffsStandInForMollie0001') {
  const payments = new Map<string, StoredPayment>();
  /** Every request that reached the stand-in, with its body. */
  const requests: { method: string; url: string; body: Record<string, unknown> | undefined }[] = [];
  let reachable = true;

  function stored(id: string): StoredPayment {
    const payment = payments.get(id);
    if (payment === undefined) throw new Error(`Mollie has no payment ${id}.`);
    return payment;
  }

  const fetch: Fetch = (url, init) => {
    if (!reachable) return Promise.reject(new TypeError('fetch failed'));
    const method = init.method ?? 'GET';
    const body =
      typeof init.body === 'string'
        ? (JSON.parse(init.body) as Record<string, unknown>)
        : undefined;
    requests.push({ method, url, body });
    if (new Headers(init.headers).get('authorization') !== `Bearer ${apiKey}`) {
      return Promise.resolve(
        problem(401, 'Unauthorized Request', 'Missing authentication, or failed to authenticate'),
      );
    }
    if (method === 'POST' && url === `${mollieApiUrl}/payments` && body !== undefined) {
      const invalid = invalidIn(body);
      if (invalid !== undefined) {
        return Promise.resolve(problem(422, 'Unprocessable Entity', invalid));
      }
      const payment: StoredPayment = {
        id: `tr_${randomBytes(6).toString('hex')}`,
        mode: 'test',
        status: 'open',
        createdAt: new Date().toISOString(),
        amount: body.amount as StoredPayment['amount'],
        description: body.description as string,
        method: body.method ?? null,
        locale: body.locale ?? null,
        redirectUrl: body.redirectUrl as string,
        webhookUrl: body.webhookUrl as string,
        metadata: body.metadata ?? null,
      };
      payments.set(payment.id, payment);
      return Promise.resolve(hal(201, resource(payment)));
    }
    const id = /\/payments\/(tr_\w+)$/.exec(url)?.[1];
    if (method === 'GET' && id !== undefined) {
      const payment = payments.get(id);
      return Promise.resolve(
        payment === undefined
          ? problem(404, 'Not Found', `No payment exists with token ${id}.`)
          : hal(200, resource(payment)),
      );
    }
    return Promise.resolve(problem(404, 'Not Found', 'The resource does not exist.'));
  };

  return {
    apiKey,
    fetch,
    requests,
    /** The payment as Mollie stores it. */
    payment: stored,
    /** The buyer pays on Mollie's test checkout page. */
    pay(id: string, at: Date) {
      const payment = stored(id);
      payment.status = 'paid';
      payment.paidAt = at.toISOString();
    },
    /** The payment moves to another status, as when the buyer cancels or it expires. */
    setStatus(id: string, status: PaymentStatus) {
      stored(id).status = status;
    },
    /** Whether Mollie answers at all. */
    setReachable(value: boolean) {
      reachable = value;
    },
  };
}
