import { describe, expect, it } from 'vitest';

import { accessPeriods, fittingPeriod, lastDayOfPeriod } from '../src/index.ts';

/** How many days there are between two days such as 2026-12-20. */
function daysBetween(from: string, to: string): number {
  return (Date.parse(to) - Date.parse(from)) / 86_400_000;
}

/** Every day of three years, of which one is a leap year. */
const days = Array.from({ length: 3 * 365 + 1 }, (_, index) =>
  new Date(Date.UTC(2027, 0, 1 + index)).toISOString().slice(0, 10),
);

describe('the access period that fits the test (SWR-APP-302)', () => {
  it('TC-APP-251 is the shortest one that lasts until the test', () => {
    const fits = [0, 1, 21, 22, 77, 78, 300].map((ahead) => fittingPeriod(ahead));

    expect(fits).toEqual([1, 1, 1, 3, 3, 12, 12]);
  });

  it('TC-APP-251 is 3 months without a test ahead', () => {
    expect(fittingPeriod(undefined)).toBe(3);
    expect(fittingPeriod(-1)).toBe(3);
    expect(fittingPeriod(-40)).toBe(3);
  });

  it('TC-APP-251 leaves at least a week after the test, on whichever day it is bought', () => {
    for (const day of days) {
      for (const ahead of [21, 77]) {
        const last = lastDayOfPeriod(day, fittingPeriod(ahead));
        expect(daysBetween(day, last) - ahead, `${day}, ${String(ahead)} days`).toBeGreaterThan(6);
      }
    }
  });
});

describe('the last day of an access period (SWR-APP-303)', () => {
  const lastDays = (day: string) => accessPeriods.map((months) => lastDayOfPeriod(day, months));

  it('TC-APP-251 is the same day of a later month', () => {
    expect(lastDays('2026-12-20')).toEqual(['2027-01-20', '2027-03-20', '2027-12-20']);
  });

  it('TC-APP-251 is the last day of a month that lacks the day', () => {
    expect(lastDays('2027-01-31')).toEqual(['2027-02-28', '2027-04-30', '2028-01-31']);
    expect(lastDays('2026-11-30')).toEqual(['2026-12-30', '2027-02-28', '2027-11-30']);
    expect(lastDays('2027-08-31')).toEqual(['2027-09-30', '2027-11-30', '2028-08-31']);
    expect(lastDays('2027-11-30')).toEqual(['2027-12-30', '2028-02-29', '2028-11-30']);
    expect(lastDays('2028-02-29')).toEqual(['2028-03-29', '2028-05-29', '2029-02-28']);
  });
});
