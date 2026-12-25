// The access periods of Hela vägen as the offer (S28) shows them (D-203):
// what each one costs, until when it lasts, and how that goes with the
// learner's test day, in days and as a share of the road.
import { fittingPeriod, type AccessPeriod } from '@teoriproffs/core';

import { daysBetween } from '../dates';

/**
 * What each access period costs, in kronor with VAT (SWR-APP-301). At the
 * launch the stores say the prices that they draw (ADR-009).
 */
export const prices: Readonly<Record<AccessPeriod, number>> = { 1: 199, 3: 349, 12: 599 };

/** The days before the last one in which the app says how many are left (SWR-APP-107, SWR-APP-108). */
export const lastDays = 7;

/** How far an access lasts against the learner's test day (SWR-APP-304). */
export type Reach =
  /** Until the test day, and so many days after it. */
  | { kind: 'lasts'; days: number }
  /** It ends so many days before the test day. */
  | { kind: 'ends'; days: number }
  /** The learner has no test day ahead. */
  | { kind: 'noTest' };

/** The learner's test day when it lies ahead, today too. A day that has passed asks for a new one. */
export function testAhead(test: string, today: string): string | undefined {
  return test !== '' && test >= today ? test : undefined;
}

/**
 * The access period that the offer chooses in advance and marks as the one
 * that fits (SWR-APP-302), from the day when it would start. For a learner
 * whose access already lasts until the test, the shortest is enough.
 */
export function periodFor(testDay: string | undefined, start: string): AccessPeriod {
  if (testDay === undefined) return fittingPeriod(undefined);
  return fittingPeriod(Math.max(0, daysBetween(start, testDay)));
}

/** The day when an access period would start: today, or the last day of the access that the learner has (SWR-APP-314). */
export function startOf(today: string, lastDay: string | undefined): string {
  return lastDay !== undefined && lastDay >= today ? lastDay : today;
}

/** How far an access until the last day lasts against the test day. */
export function reachOf(lastDay: string, testDay: string | undefined): Reach {
  if (testDay === undefined) return { kind: 'noTest' };
  const days = daysBetween(testDay, lastDay);
  return days >= 0 ? { kind: 'lasts', days } : { kind: 'ends', days: -days };
}

/**
 * How much of the way from today to the test day the access lasts, from 0 to
 * 1, as the road shows it: all of it without a test day ahead.
 */
export function wayShare(today: string, lastDay: string, testDay: string | undefined): number {
  if (testDay === undefined || lastDay >= testDay) return 1;
  return daysBetween(today, lastDay) / daysBetween(today, testDay);
}
