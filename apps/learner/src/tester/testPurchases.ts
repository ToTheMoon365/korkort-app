// What the accounts of the test server have bought (SWR-APP-315), kept on the
// phone until the reset, as the API keeps its orders. The access and the
// purchases that a sync gives follow from it. A purchase is paid at once, or
// when its wait for someone's approval is over, so a purchase that waits needs
// nothing to run meanwhile.
import { lastDayOfPeriod, type AccessPeriod } from '@teoriproffs/core';
import type { DevicePurchase } from '@teoriproffs/local-store';
import Storage from 'expo-sqlite/kv-store';

import { dateOf } from '../dates';
import { prices } from '../purchase/accessPeriods';

/** The accounts with access to the whole package, which the PO tests with (D-191). */
export const accountsWithAccess: readonly string[] = [
  'haidar@test.se',
  'saif@test.se',
  'test_tp@test.se',
];

/** How many days such an account has left, which stays the same every day. */
const accessDays = 90;

/** A purchase on the test server. */
interface TestPurchase {
  packageId: string;
  months: AccessPeriod;
  /** When the learner made it, in milliseconds since 1970. */
  orderedAt: number;
  /** When it is paid: at once, or when the wait for someone's approval is over. */
  paidAt: number;
}

/** A purchase with its number, and with the last day of the access that it gives. */
interface Lasting extends TestPurchase {
  number: string;
  endsOn: string;
}

/** The purchases of every account, by its address. */
const key = 'testServer.purchases';

function everyPurchase(): Record<string, TestPurchase[]> {
  return JSON.parse(Storage.getItemSync(key) ?? '{}') as Record<string, TestPurchase[]>;
}

/** Keeps a purchase of the account. */
export function keepPurchase(email: string, purchase: TestPurchase): void {
  const all = everyPurchase();
  const kept = { ...all, [email]: [...(all[email] ?? []), purchase] };
  Storage.setItemSync(key, JSON.stringify(kept));
}

/** The last day of the access to the package at a time, or undefined without access. */
function lastDayIn(
  email: string,
  purchases: readonly Lasting[],
  packageId: string,
  time: number,
): string | undefined {
  const today = dateOf(new Date(time));
  const given = new Date(time);
  given.setDate(given.getDate() + accessDays);
  return [
    ...(accountsWithAccess.includes(email) ? [dateOf(given)] : []),
    ...purchases
      .filter((purchase) => purchase.packageId === packageId && purchase.paidAt <= time)
      .map((purchase) => purchase.endsOn),
  ]
    .filter((day) => day >= today)
    .sort()
    .at(-1);
}

/**
 * The purchases of the account in the order in which they were paid. Each
 * lasts from the day when it was paid, or from the last day of the access that
 * the account had then.
 */
function lastingOf(email: string): Lasting[] {
  const kept = (everyPurchase()[email] ?? [])
    .map((purchase, index) => ({
      ...purchase,
      number: `TEST ${String(index + 1).padStart(4, '0')}`,
    }))
    .sort((a, b) => a.paidAt - b.paidAt);
  return kept.reduce<Lasting[]>((earlier, purchase) => {
    const { packageId, months, paidAt } = purchase;
    const start = lastDayIn(email, earlier, packageId, paidAt) ?? dateOf(new Date(paidAt));
    return [...earlier, { ...purchase, endsOn: lastDayOfPeriod(start, months) }];
  }, []);
}

/** The last day of the account's access to the package, or undefined without access. */
export function lastDayAt(email: string, packageId: string, now: number): string | undefined {
  return lastDayIn(email, lastingOf(email), packageId, now);
}

/** The purchases of the account, the latest first, as the API gives them with a sync (SWR-API-110). No money moved in any. */
export function purchasesOf(email: string, now: number): DevicePurchase[] {
  const latestFirst = lastingOf(email).reverse();
  return latestFirst.map(({ packageId, months, number, orderedAt, paidAt, endsOn }) => {
    const paid = paidAt <= now;
    const amount = prices[months] * 100;
    return {
      id: number,
      number,
      soldBy: 'Testservern',
      packages: [packageId],
      months,
      endsOn: paid ? endsOn : null,
      amount,
      // The VAT of 25 % in a price is a fifth of it.
      vat: amount / 5,
      currency: 'SEK',
      status: paid ? 'paid' : 'waiting',
      orderedAt,
      paidAt: paid ? paidAt : null,
      test: true,
    };
  });
}
