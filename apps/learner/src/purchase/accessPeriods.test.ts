import { describe, expect, it } from '@jest/globals';

import { periodFor, reachOf, startOf, testAhead, wayShare } from './accessPeriods';

describe('the access periods against the test day (SWR-APP-302, SWR-APP-304)', () => {
  it('takes only a test day that lies ahead, today too', () => {
    expect(testAhead('', '2026-12-20')).toBeUndefined();
    expect(testAhead('2026-12-19', '2026-12-20')).toBeUndefined();
    expect(testAhead('2026-12-20', '2026-12-20')).toBe('2026-12-20');
    expect(testAhead('2027-02-05', '2026-12-20')).toBe('2027-02-05');
  });

  it('chooses the period that fits the days to the test', () => {
    expect(periodFor(undefined, '2026-12-20')).toBe(3);
    expect(periodFor('2026-12-29', '2026-12-20')).toBe(1);
    expect(periodFor('2027-02-05', '2026-12-20')).toBe(3);
    expect(periodFor('2027-07-08', '2026-12-20')).toBe(12);
    // The access that the learner has lasts until the test already.
    expect(periodFor('2027-02-05', '2027-03-20')).toBe(1);
  });

  it('starts a period today, or on the last day that the learner has', () => {
    expect(startOf('2026-12-20', undefined)).toBe('2026-12-20');
    expect(startOf('2026-12-20', '2027-03-20')).toBe('2027-03-20');
    // An access that has ended gives no days.
    expect(startOf('2026-12-20', '2026-12-19')).toBe('2026-12-20');
  });

  it('says how many days after or before the test it ends', () => {
    expect(reachOf('2027-03-20', '2027-02-05')).toEqual({ kind: 'lasts', days: 43 });
    expect(reachOf('2027-02-05', '2027-02-05')).toEqual({ kind: 'lasts', days: 0 });
    expect(reachOf('2027-01-20', '2027-02-05')).toEqual({ kind: 'ends', days: 16 });
    expect(reachOf('2027-03-20', undefined)).toEqual({ kind: 'noTest' });
  });

  it('says how much of the way to the test it lasts', () => {
    expect(wayShare('2026-12-20', '2027-03-20', '2027-02-05')).toBe(1);
    expect(wayShare('2026-12-20', '2027-02-05', '2027-02-05')).toBe(1);
    expect(wayShare('2026-12-20', '2027-01-20', '2027-02-05')).toBeCloseTo(31 / 47);
    expect(wayShare('2026-12-20', '2027-01-20', undefined)).toBe(1);
  });
});
