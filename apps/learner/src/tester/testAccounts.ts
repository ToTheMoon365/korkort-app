// What the accounts of the test server have, kept on the phone until the
// reset, as the API keeps its orders (SWR-APP-315). The access and the
// purchases that a sync gives follow from it. A purchase is paid at once, or
// when its wait for someone's approval is over, so a purchase that waits
// needs nothing to run meanwhile. A tester puts an account in the free
// version and brings its purchases back, and chooses how much time is left
// (SWR-APP-336, SWR-APP-337). In a development build Hela vägen opens every
// package, since the packages are two contents of the same licence.
import { lastDayOfPeriod, type AccessPeriod } from '@teoriproffs/core';
import type { DeviceEntitlement, DevicePurchase } from '@teoriproffs/local-store';
import Storage from 'expo-sqlite/kv-store';

import { developmentPackageNames } from '../content/releases';
import { dateOf, localDay } from '../dates';
import { prices } from '../purchase/accessPeriods';

import { phoneNow } from './clock';

/** The accounts with access to the whole package, which the PO tests with (D-191). */
export const accountsWithAccess: readonly string[] = [
  'haidar@test.se',
  'saif@test.se',
  'test_tp@test.se',
];

/** How many days such an account has left, which stays the same every day of the phone. */
const givenDays = 90;

/** How long a purchase waits before someone approves it, so that the waiting shows. */
const approvalTime = 20_000;

/** A purchase on the test server. */
interface TestPurchase {
  months: AccessPeriod;
  /** When the learner made it, in milliseconds since 1970. */
  orderedAt: number;
  /** When it is paid: at once, or when the wait for someone's approval is over. */
  paidAt: number;
  /** The last day of the access that it gives. */
  endsOn: string;
  /** When the money came back, or undefined. */
  refundedAt?: number;
}

/** The access that a test account is given, without a purchase: 90 days from every day, or until a day that a tester chose. */
type Given = '90 days' | { until: string };

interface TestAccount {
  /** Every purchase, in the order in which they were made. */
  purchases: readonly TestPurchase[];
  /** The first purchase that counts. In the free version of a tester, the earlier ones wait to come back. */
  first: number;
  given?: Given | undefined;
  /** What it had before a tester chose how much time is left. */
  whole?: Pick<TestAccount, 'purchases' | 'given'> | undefined;
}

/** How a purchase that is made up ends (SWR-APP-338). */
export type MadeUpEnd = 'paid' | 'waits' | 'refunded';

/** How much of the bought time is left (SWR-APP-337). */
export type TimeLeft = 'whole' | 'last days' | 'ended';

/** The accounts, by their addresses. */
const key = 'testServer.owned';
const listeners = new Set<() => void>();

function everyAccount(): Record<string, TestAccount> {
  return JSON.parse(Storage.getItemSync(key) ?? '{}') as Record<string, TestAccount>;
}

function accountOf(email: string): TestAccount {
  const given = accountsWithAccess.includes(email) ? '90 days' : undefined;
  return everyAccount()[email] ?? { purchases: [], first: 0, given };
}

function keep(email: string, account: TestAccount): void {
  Storage.setItemSync(key, JSON.stringify({ ...everyAccount(), [email]: account }));
  listeners.forEach((listener) => {
    listener();
  });
}

/** Calls the listener when an account has changed, for useSyncExternalStore with `testAccounts`. */
export function onTestAccounts(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** The accounts as they are kept, which is another text once one has changed. */
export function testAccounts(): string | null {
  return Storage.getItemSync(key);
}

function givenUntil(given: Given | undefined): string | undefined {
  if (given !== '90 days') return given?.until;
  // A day that a tester has moved shortens it, as it does an access that was bought.
  const last = new Date(phoneNow());
  last.setDate(last.getDate() + givenDays);
  return dateOf(last);
}

/** The purchases that count and are paid at the time, without those whose money came back. */
function paidBy({ purchases, first }: TestAccount, time: number): TestPurchase[] {
  return purchases
    .slice(first)
    .filter(({ paidAt, refundedAt }) => paidAt <= time && refundedAt === undefined);
}

/** The last day of the account's access at the time, or undefined without access. */
function lastDayIn(account: TestAccount, time: number): string | undefined {
  const given = givenUntil(account.given);
  const today = dateOf(new Date(time));
  return [
    ...(given === undefined ? [] : [given]),
    ...paidBy(account, time).map(({ endsOn }) => endsOn),
  ]
    .filter((day) => day >= today)
    .sort()
    .at(-1);
}

/** The last day of the account's access now, or undefined in the free version. */
export function lastDayAt(email: string, now: number): string | undefined {
  return lastDayIn(accountOf(email), now);
}

/** The access of the account to every package of the build. */
export function entitlementsOf(email: string, now: number): DeviceEntitlement[] {
  const endsOn = lastDayAt(email, now);
  if (endsOn === undefined) return [];
  return Object.keys(developmentPackageNames()).map((id) => ({ package: id, endsOn }));
}

/** The purchases of the account, the latest first, as the API gives them with a sync (SWR-API-110). No money moved in any. */
export function purchasesOf(email: string, now: number): DevicePurchase[] {
  const { purchases, first } = accountOf(email);
  return purchases
    .map((purchase, index): DevicePurchase => {
      const { months, orderedAt, paidAt, endsOn, refundedAt } = purchase;
      const number = `TEST ${String(index + 1).padStart(4, '0')}`;
      const paid = paidAt <= now;
      const amount = prices[months] * 100;
      return {
        id: number,
        number,
        soldBy: 'Testservern',
        packages: Object.keys(developmentPackageNames()),
        months,
        endsOn: paid ? endsOn : null,
        amount,
        // The VAT of 25 % in a price is a fifth of it.
        vat: amount / 5,
        currency: 'SEK',
        status: paid ? 'paid' : 'waiting',
        orderedAt,
        paidAt: paid ? paidAt : null,
        ...(refundedAt === undefined ? {} : { refundedAt }),
        test: true,
      };
    })
    .slice(first)
    .reverse()
    .sort((a, b) => (b.paidAt ?? b.orderedAt) - (a.paidAt ?? a.orderedAt));
}

/**
 * Sells an access period. It lasts from the day when it is paid, or from the
 * last day of the access that the account has then (SWR-APP-314).
 */
export function sellTo(
  email: string,
  months: AccessPeriod,
  { now, ends }: { now: number; ends: MadeUpEnd },
): void {
  const account = accountOf(email);
  const paidAt = ends === 'waits' ? now + approvalTime : now;
  const start = lastDayIn(account, paidAt) ?? dateOf(new Date(paidAt));
  const purchase = {
    months,
    orderedAt: now,
    paidAt,
    endsOn: lastDayOfPeriod(start, months),
    ...(ends === 'refunded' ? { refundedAt: now } : {}),
  };
  const purchases = [...account.purchases, purchase];
  // The access goes with the money, also what the account had before.
  const rest = ends === 'refunded' ? { first: purchases.length - 1 } : account;
  keep(email, {
    first: rest.first,
    purchases,
    given: ends === 'refunded' ? undefined : account.given,
  });
}

/** Whether the account has bought access, also one that a tester has let end, or the free version (SWR-APP-336). */
export function versionOf(email: string, now: number): 'free' | 'bought' {
  const account = accountOf(email);
  return account.whole !== undefined || lastDayIn(account, now) !== undefined ? 'bought' : 'free';
}

/** Puts the account in the free version. What it has bought waits. */
export function makeFree(email: string): void {
  const { purchases, whole } = accountOf(email);
  const all = whole?.purchases ?? purchases;
  keep(email, { purchases: all, first: all.length });
}

/** Brings back what the account has bought, or sells it 3 months when none of that lasts today. */
export function makeBought(email: string, now: number): void {
  const { purchases } = accountOf(email);
  keep(email, { purchases, first: 0 });
  if (lastDayAt(email, now) === undefined) sellTo(email, 3, { now, ends: 'paid' });
}

/** How much of the bought time a tester has left (SWR-APP-337). */
export function timeLeftOf(email: string, now: number): TimeLeft {
  const account = accountOf(email);
  if (account.whole === undefined) return 'whole';
  return lastDayIn(account, now) === undefined ? 'ended' : 'last days';
}

/** The last day of the bought time without a choice of a tester, or undefined in the free version. */
export function wholeLastDay(email: string, now: number): string | undefined {
  const account = accountOf(email);
  return lastDayIn({ ...account, ...account.whole }, now);
}

/** Lets the bought time last until the day, or, without one, as long as it was bought for. */
export function chooseLastDay(email: string, day: string | undefined, now: number): void {
  const account = accountOf(email);
  const whole = account.whole ?? { purchases: account.purchases, given: account.given };
  if (day === undefined) {
    keep(email, { ...account, ...whole, whole: undefined });
    return;
  }
  const given = whole.given === undefined ? undefined : { until: day };
  keep(email, {
    first: account.first,
    given,
    purchases: endingOn({ ...account, ...whole }, day, now),
    whole,
  });
}

/**
 * The purchases of the account as if they had been made so much earlier that
 * the access ends on the day: the one that lasts longest ends then, and each
 * one before it when the next one starts.
 */
function endingOn(account: TestAccount, day: string, now: number): readonly TestPurchase[] {
  let until = day;
  const moved = new Map<TestPurchase, TestPurchase>();
  const longestFirst = paidBy(account, now).sort((a, b) => (a.endsOn < b.endsOn ? 1 : -1));
  for (const purchase of longestFirst) {
    if (purchase.endsOn <= until) break;
    const start = lastDayOfPeriod(until, -purchase.months);
    const paidAt = sameTimeOn(start, purchase.paidAt);
    const orderedAt = paidAt - (purchase.paidAt - purchase.orderedAt);
    moved.set(purchase, { ...purchase, endsOn: until, paidAt, orderedAt });
    until = start;
  }
  return account.purchases.map((purchase) => moved.get(purchase) ?? purchase);
}

/** The same time of the day on another day, in milliseconds since 1970. */
function sameTimeOn(day: string, time: number): number {
  const from = new Date(time);
  const to = localDay(day);
  to.setHours(from.getHours(), from.getMinutes(), from.getSeconds(), from.getMilliseconds());
  return to.getTime();
}
