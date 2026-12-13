// The payment provider behind a small interface (ADR-007, section 8): create
// a payment and fetch it. Mollie's Payments API is the provider. The API
// sends it the amount, a description, the order ID and two addresses, and
// no personal data (ADR-007, section 3). Card details are entered only on
// Mollie's page and never reach the API (SWR-API-040).
import { z } from 'zod';

import { paymentStatuses } from './db/schema.ts';

export type PaymentStatus = (typeof paymentStatuses)[number];

/** Whether payments move money: Mollie's test key moves none. */
export type PaymentMode = 'test' | 'live';

/** An amount in the currency's minor unit, such as öre. */
interface Money {
  amount: number;
  currency: string;
}

interface PaymentRequest {
  money: Money;
  description: string;
  /** Our order ID, which the payment carries back to us. */
  orderId: string;
  /** Where Mollie sends the buyer after the payment. */
  redirectUrl: string;
  /** Where Mollie calls the API with the payment's ID when its status changes. */
  webhookUrl: string;
}

/** A payment as the provider reports it. */
export interface Payment {
  id: string;
  status: PaymentStatus;
  money: Money;
  /** The order ID that the API gave the payment, or null when it has none. */
  orderId: string | null;
  paidAt: Date | null;
  mode: PaymentMode;
  /** The provider's checkout page, while the buyer can still pay. */
  checkoutUrl: string | null;
}

export interface PaymentProvider {
  readonly mode: PaymentMode;
  createPayment(request: PaymentRequest): Promise<Payment>;
  /** The payment with the ID, or undefined when the provider has none. */
  getPayment(id: string): Promise<Payment | undefined>;
}

/** An answer from the provider that was not a success. */
class PaymentProviderError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'PaymentProviderError';
    this.status = status;
  }
}

/** The part of `fetch` that the adapter uses, so that the tests can stand in for Mollie. */
export type Fetch = (url: string, init: RequestInit) => Promise<Response>;

export const mollieApiUrl = 'https://api.mollie.com/v2';

/** The pattern of Mollie's payment IDs. */
export const molliePaymentId = /^tr_[A-Za-z0-9]+$/;

/** Whether a Mollie API key is a test key or a live key. */
function mollieKeyMode(apiKey: string): PaymentMode {
  if (/^test_\w+$/.test(apiKey)) return 'test';
  if (/^live_\w+$/.test(apiKey)) return 'live';
  throw new Error('A Mollie API key starts with test_ or live_.');
}

/** An amount in minor units as Mollie writes it, such as 349.00. */
function mollieValue(amount: number): string {
  return `${String(Math.trunc(amount / 100))}.${String(amount % 100).padStart(2, '0')}`;
}

const mollieAmount = z.object({
  currency: z.string().length(3),
  value: z.string().regex(/^\d+\.\d{2}$/),
});

/** The fields of Mollie's payment object that the API reads. */
const molliePayment = z.object({
  id: z.string().regex(molliePaymentId),
  mode: z.enum(['test', 'live']),
  status: z.enum(paymentStatuses),
  amount: mollieAmount,
  metadata: z.unknown(),
  paidAt: z.iso.datetime({ offset: true }).optional(),
  _links: z.object({ checkout: z.object({ href: z.url() }).optional() }).optional(),
});

function paymentFrom(data: unknown): Payment {
  const payment = molliePayment.parse(data);
  const [whole = '0', fraction = '00'] = payment.amount.value.split('.');
  const metadata = z.object({ orderId: z.uuid() }).safeParse(payment.metadata);
  return {
    id: payment.id,
    status: payment.status,
    money: {
      amount: Number(whole) * 100 + Number(fraction),
      currency: payment.amount.currency,
    },
    orderId: metadata.success ? metadata.data.orderId : null,
    paidAt: payment.paidAt === undefined ? null : new Date(payment.paidAt),
    mode: payment.mode,
    checkoutUrl: payment._links?.checkout?.href ?? null,
  };
}

/** The reason in an error of Mollie's API, which answers with a problem object. */
function problemIn(data: unknown): string | undefined {
  const problem = z.object({ title: z.string(), detail: z.string() }).safeParse(data);
  return problem.success ? `${problem.data.title}: ${problem.data.detail}` : undefined;
}

/**
 * Mollie's Payments API with the API key of the environment (ADR-007,
 * section 6). The payment offers Swish and cards on Mollie's checkout
 * page in Swedish (SWR-WEB-004).
 */
export function mollie({
  apiKey,
  fetch: send = fetch,
}: {
  apiKey: string;
  fetch?: Fetch;
}): PaymentProvider {
  const mode = mollieKeyMode(apiKey);

  async function call(method: 'GET' | 'POST', route: string, body?: object): Promise<Response> {
    return send(`${mollieApiUrl}${route}`, {
      method,
      headers: {
        authorization: `Bearer ${apiKey}`,
        accept: 'application/hal+json',
        ...(body === undefined ? {} : { 'content-type': 'application/json' }),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  }

  async function failure(response: Response, doing: string): Promise<PaymentProviderError> {
    const reason = problemIn(await response.json().catch(() => null));
    return new PaymentProviderError(
      `Mollie refused to ${doing} with status ${String(response.status)}${reason === undefined ? '' : `: ${reason}`}.`,
      response.status,
    );
  }

  return {
    mode,

    async createPayment(request) {
      const response = await call('POST', '/payments', {
        amount: { currency: request.money.currency, value: mollieValue(request.money.amount) },
        description: request.description,
        redirectUrl: request.redirectUrl,
        webhookUrl: request.webhookUrl,
        metadata: { orderId: request.orderId },
        method: ['swish', 'creditcard'],
        locale: 'sv_SE',
      });
      if (response.status !== 201) throw await failure(response, 'create the payment');
      return paymentFrom(await response.json());
    },

    async getPayment(id) {
      if (!molliePaymentId.test(id)) return undefined;
      const response = await call('GET', `/payments/${id}`);
      if (response.status === 404) return undefined;
      if (response.status !== 200) throw await failure(response, `give the payment ${id}`);
      return paymentFrom(await response.json());
    },
  };
}
