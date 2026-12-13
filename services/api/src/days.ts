// Days and weeks in Swedish time. The business runs in Sweden, so the
// product metrics (SWR-API-069) and the share of app sessions without a
// crash (SWR-API-075) count whole days and weeks as they are there.
import { swedishDate } from './invitations.ts';

const hour = 60 * 60 * 1000;

/** The day some days before or after a day, such as 2027-02-09 for 2027-02-10 and -1. */
export function addDays(day: string, days: number): string {
  const [year, month, date] = day.split('-').map(Number);
  return new Date(Date.UTC(year ?? 0, (month ?? 1) - 1, (date ?? 1) + days))
    .toISOString()
    .slice(0, 10);
}

/**
 * The time when a day starts in Sweden. Sweden is one or two hours ahead
 * of UTC, and it changes its clocks at night, never at midnight.
 */
export function startOfSwedishDay(day: string): Date {
  const midnightUtc = new Date(`${day}T00:00:00Z`).getTime();
  for (const offset of [1, 2]) {
    const start = new Date(midnightUtc - offset * hour);
    if (swedishDate(start) === day && swedishDate(new Date(start.getTime() - 1)) !== day) {
      return start;
    }
  }
  throw new Error(`There is no start of the day ${day} in Sweden.`);
}

/** The Monday of the week that holds a day, such as 2026-12-07 for 2026-12-13. */
export function mondayOf(day: string): string {
  const weekday = new Date(`${day}T00:00:00Z`).getUTCDay();
  return addDays(day, -((weekday + 6) % 7));
}
