// The access periods that a package is sold for (D-203): how long each one
// lasts, and which one lasts until the learner's test.

/** The access periods in months, the shortest first (SWR-APP-301). */
export const accessPeriods = [1, 3, 12] as const;

/** An access period in months. */
export type AccessPeriod = (typeof accessPeriods)[number];

/**
 * How many days ahead the test may be for a period to fit. Each limit leaves
 * at least a week of access after the test, for a test that is moved or taken
 * again: a month has 28 days or more, and three months have 89 or more.
 */
const fitsWithin = { 1: 21, 3: 77 } as const;

/**
 * The access period that fits the learner's test date (SWR-APP-302): the
 * shortest one that lasts until it, or 3 months when no test lies ahead.
 */
export function fittingPeriod(daysToTest: number | undefined): AccessPeriod {
  if (daysToTest === undefined || daysToTest < 0) return 3;
  if (daysToTest <= fitsWithin[1]) return 1;
  return daysToTest <= fitsWithin[3] ? 3 : 12;
}

/**
 * The last day of an access period that starts on a day such as 2026-12-20
 * (SWR-APP-303): the same day of the month so many months later, or the last
 * day of that month when it lacks the day. The API counts the last day of a
 * paid order in the same way.
 */
export function lastDayOfPeriod(start: string, months: number): string {
  const [year = 0, month = 1, day = 1] = start.split('-').map(Number);
  const lastOfMonth = new Date(Date.UTC(year, month + months, 0)).getUTCDate();
  const last = new Date(Date.UTC(year, month - 1 + months, Math.min(day, lastOfMonth)));
  return last.toISOString().slice(0, 10);
}
