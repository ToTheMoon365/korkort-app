// The purchases of an account as a sync gives them to the app, for the row
// and the receipts of the settings (S24, S51, SWR-API-110, SWR-APP-328). An
// order that failed, was cancelled or was never finished is no purchase, so
// the app hears nothing of it.
import { and, eq, inArray } from 'drizzle-orm';

import type { Database } from './db/database.ts';
import { entitlements, orders } from './db/schema.ts';

/** The states of an order that are a purchase, as the app shows them. */
const states = { paid: 'paid', pending: 'waiting', authorized: 'waiting' } as const;
type ShownStatus = keyof typeof states;
const shownStatuses = Object.keys(states) as ShownStatus[];

function isShown(status: (typeof orders.$inferSelect)['status']): status is ShownStatus {
  return status in states;
}

/** A purchase as a sync gives it to the app. */
export interface SyncedPurchase {
  id: string;
  /** The number of the purchase, which its receipt shows, such as 7F3A 21C9. */
  number: string;
  /** Where the learner paid. Those of the app stores come with the launch (ADR-009). */
  soldBy: 'web';
  packages: string[];
  /** The access period in months. */
  months: number;
  /** The last day of the access, in Swedish time, or null while the payment waits. */
  endsOn: string | null;
  /** The price with VAT, in the currency's minor unit. */
  amount: number;
  /** The VAT in the price, in the currency's minor unit. */
  vat: number;
  currency: string;
  status: 'paid' | 'waiting';
  /** When the learner made the order, in milliseconds since 1970. */
  orderedAt: number;
  /** When the learner paid, in milliseconds since 1970, or null while the payment waits. */
  paidAt: number | null;
  /** Whether the payment was a test, in which no money moved. */
  test: boolean;
}

/** The number of a purchase: the start of its order's ID in two groups, so that someone can read it out. */
function numberOf(orderId: string): string {
  return `${orderId.slice(0, 4)} ${orderId.slice(4, 8)}`.toUpperCase();
}

/** The purchases of the account that are paid or wait for their payment, the latest first (SWR-API-110). */
export async function purchasesOf(db: Database, userId: string): Promise<SyncedPurchase[]> {
  const rows = await db
    .select({ order: orders, endsOn: entitlements.endsOn })
    .from(orders)
    .leftJoin(entitlements, eq(entitlements.orderId, orders.id))
    .where(and(eq(orders.userId, userId), inArray(orders.status, shownStatuses)));
  // A bundle has an entitlement for each of its packages, all with the same last day.
  const purchases = new Map<string, SyncedPurchase>();
  for (const { order, endsOn } of rows) {
    if (!isShown(order.status)) continue;
    purchases.set(order.id, {
      id: order.id,
      number: numberOf(order.id),
      soldBy: 'web',
      packages: order.packages,
      months: order.months,
      endsOn,
      amount: order.amount,
      vat: order.vat,
      currency: order.currency,
      status: states[order.status],
      orderedAt: order.createdAt.getTime(),
      paidAt: order.paidAt?.getTime() ?? null,
      test: order.mode === 'test',
    });
  }
  const timeOf = ({ paidAt, orderedAt }: SyncedPurchase) => paidAt ?? orderedAt;
  return [...purchases.values()].sort((a, b) => timeOf(b) - timeOf(a));
}
