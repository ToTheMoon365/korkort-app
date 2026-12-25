// The purchases of the signed-in account, as the API gives them with every
// sync (SWR-API-110), so that the settings show them and their receipts
// without a connection (SWR-APP-332). Each account has a store of its own
// (D-192), so no account sees another's.
import type { Database } from './database.ts';

/** A purchase, as the API gives it. */
export interface DevicePurchase {
  id: string;
  /** The number that the receipt shows, such as 7F3A 21C9. */
  number: string;
  /** Where the learner paid, such as web. The app knows the names of those that it shows. */
  soldBy: string;
  packages: string[];
  /** The access period in months. */
  months: number;
  /** The last day of the access, in Swedish time, such as 2027-03-20, or null while the purchase waits. */
  endsOn: string | null;
  /** The price with VAT, in the currency's minor unit. */
  amount: number;
  /** The VAT in the price, in the currency's minor unit. */
  vat: number;
  currency: string;
  /** Whether it is paid, or waits for its payment or for someone's approval. */
  status: 'paid' | 'waiting';
  /** When the learner made it, in milliseconds since 1970. */
  orderedAt: number;
  /** When the learner paid, in milliseconds since 1970, or null while it waits. */
  paidAt: number | null;
  /** When the money came back, in milliseconds since 1970. An API without refunds leaves it out. */
  refundedAt?: number | null;
  /** Whether it was a test, in which no money moved. */
  test: boolean;
}

interface PurchaseRow {
  id: string;
  number: string;
  sold_by: string;
  packages: string;
  months: number;
  ends_on: string | null;
  amount: number;
  vat: number;
  currency: string;
  status: DevicePurchase['status'];
  ordered_at: number;
  paid_at: number | null;
  refunded_at: number | null;
  test: number;
}

/** Takes the purchases of a sync in place of those on the device. */
export function takePurchases(db: Database, purchases: readonly DevicePurchase[]): void {
  db.runSync('DELETE FROM purchases', []);
  for (const purchase of purchases) {
    db.runSync(
      `INSERT INTO purchases
         (id, number, sold_by, packages, months, ends_on, amount, vat, currency, status,
          ordered_at, paid_at, refunded_at, test)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        purchase.id,
        purchase.number,
        purchase.soldBy,
        JSON.stringify(purchase.packages),
        purchase.months,
        purchase.endsOn,
        purchase.amount,
        purchase.vat,
        purchase.currency,
        purchase.status,
        purchase.orderedAt,
        purchase.paidAt,
        purchase.refundedAt ?? null,
        purchase.test ? 1 : 0,
      ],
    );
  }
}

/** The purchases of the last sync, the latest first. */
export function devicePurchases(db: Database): DevicePurchase[] {
  return db
    .getAllSync<PurchaseRow>(
      'SELECT * FROM purchases ORDER BY coalesce(paid_at, ordered_at) DESC, rowid',
      [],
    )
    .map((row) => ({
      id: row.id,
      number: row.number,
      soldBy: row.sold_by,
      packages: JSON.parse(row.packages) as string[],
      months: row.months,
      endsOn: row.ends_on,
      amount: row.amount,
      vat: row.vat,
      currency: row.currency,
      status: row.status,
      orderedAt: row.ordered_at,
      paidAt: row.paid_at,
      refundedAt: row.refunded_at,
      test: row.test === 1,
    }));
}
