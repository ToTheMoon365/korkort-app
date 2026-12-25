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

/** The address whose account has the settings of a tester (SWR-APP-334). */
const testerAddress = 'haidar@test.se';

/** The accounts with access to the whole package, which the PO tests with (D-191). */
export const accountsWithAccess: readonly string[] = [
  testerAddress,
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
  /** Whether it was the tester's before its address changed. */
  tester?: boolean | undefined;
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

/** Whether the account at the address is the tester's: the one of haidar@test.se, also once its address has changed. */
export function isTester(email: string): boolean {
  return email === testerAddress || accountOf(email).tester === true;
}

/** Changes what the account has, which stays the tester's or a learner's. */
function change(email: string, has: Omit<TestAccount, 'tester'>): void {
  const { tester } = accountOf(email);
  keep({ ...everyAccount(), [email]: { ...has, tester } });
}

function keep(accounts: Record<string, TestAccount>): void {
  Storage.setItemSync(key, JSON.stringify(accounts));
  listeners.forEach((listener) => {
    listener();
  });
}

/** Gives the account a new address, with all that it has. The old one is free for another account. */
export function moveAccount(from: string, to: string): void {
  const account = { ...accountOf(from), tester: isTester(from) };
  const others = Object.entries(everyAccount()).filter(([email]) => email !== from);
  keep({ ...Object.fromEntries(others), [to]: account });
}

/** Calls the listener when an account has changed, until the returned function is called. */
export function onTestAccounts(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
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

/** The last day of what the account has been given and has paid by the time, also once it is over, or undefined with nothing. */
function latestDayIn(account: TestAccount, time: number): string | undefined {
  const given = givenUntil(account.given);
  return [
    ...(given === undefined ? [] : [given]),
    ...paidBy(account, time).map(({ endsOn }) => endsOn),
  ]
    .sort()
    .at(-1);
}

/** The last day of the account's access at the time, or undefined without access. */
function lastDayIn(account: TestAccount, time: number): string | undefined {
  const day = latestDayIn(account, time);
  return day !== undefined && day >= dateOf(new Date(time)) ? day : undefined;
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
  change(email, {
    first: rest.first,
    purchases,
    given: ends === 'refunded' ? undefined : account.given,
  });
}

/**
 * What the account has bought or been given, for the page of a tester
 * (SWR-APP-336, SWR-APP-337): its last day, which has passed when the time is
 * over, how much of it the tester has left, and the last day without that
 * choice. Undefined in the free version.
 */
export function boughtBy(
  email: string,
  now: number,
): { lastDay: string; timeLeft: TimeLeft; whole: string } | undefined {
  const account = accountOf(email);
  const lastDay = latestDayIn(account, now);
  if (lastDay === undefined) return undefined;
  if (account.whole === undefined) return { lastDay, timeLeft: 'whole', whole: lastDay };
  return {
    lastDay,
    timeLeft: lastDay < dateOf(new Date(now)) ? 'ended' : 'last days',
    whole: latestDayIn({ ...account, ...account.whole }, now) ?? lastDay,
  };
}

/** Puts the account in the free version. What it has bought waits. */
export function makeFree(email: string): void {
  const { purchases, whole } = accountOf(email);
  const all = whole?.purchases ?? purchases;
  change(email, { purchases: all, first: all.length });
}

/** Brings back what the account has bought, or sells it 3 months when none of that lasts today. */
export function makeBought(email: string, now: number): void {
  const { purchases } = accountOf(email);
  change(email, { purchases, first: 0 });
  if (lastDayAt(email, now) === undefined) sellTo(email, 3, { now, ends: 'paid' });
}

/** Lets the bought time last until the day, or, without one, as long as it was bought for. */
export function chooseLastDay(email: string, day: string | undefined, now: number): void {
  const account = accountOf(email);
  const whole = account.whole ?? { purchases: account.purchases, given: account.given };
  if (day === undefined) {
    change(email, { ...account, ...whole, whole: undefined });
    return;
  }
  const given = whole.given === undefined ? undefined : { until: day };
  change(email, {
    first: account.first,
    given,
    purchases: endingOn({ ...account, ...whole }, day, now),
    whole,
  });
}

/**
 * Takes the account back to today on the phone, for the jumps of a tester
 * (SWR-APP-339): all of its time is left again, and what it bought on a day
 * that has not come is not bought. An account that is bought by the day of
 * the app stays so, also when that was all that it had.
 */
export function backToToday(email: string): void {
  const account = accountOf(email);
  const bought = latestDayIn(account, Date.now()) !== undefined;
  const now = phoneNow();
  const whole = account.whole ?? account;
  const purchases = whole.purchases.filter(({ orderedAt }) => orderedAt <= now);
  const first = Math.min(account.first, purchases.length);
  change(email, { purchases, first, given: whole.given });
  if (bought && lastDayAt(email, now) === undefined) makeBought(email, now);
}

/**
 * The purchases of the account as if they had been made at another time, so
 * that the access ends on the day: the one that lasts longest ends then, and
 * each one before it when the next one starts.
 */
function endingOn(account: TestAccount, day: string, now: number): readonly TestPurchase[] {
  let until = day;
  const moved = new Map<TestPurchase, TestPurchase>();
  const longestFirst = paidBy(account, now).sort((a, b) => (a.endsOn < b.endsOn ? 1 : -1));
  for (const purchase of longestFirst) {
    if (moved.size > 0 && purchase.endsOn <= until) break;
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
