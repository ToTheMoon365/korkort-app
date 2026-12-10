import { describe, expect, it } from 'vitest';

import { defaultDailyLimit, questionsLeft, swedishDay, swedishMonth } from '../src/index.ts';

describe('the day and the month in Swedish time (SWR-AI-009)', () => {
  it.each([
    // Winter time is UTC+1.
    ['2027-01-14T22:59:59.999Z', '2027-01-14'],
    ['2027-01-14T23:00:00.000Z', '2027-01-15'],
    // Summer time starts at 02:00 on 28 March 2027, which becomes 03:00.
    ['2027-03-27T22:59:59.999Z', '2027-03-27'],
    ['2027-03-27T23:00:00.000Z', '2027-03-28'],
    ['2027-03-28T00:59:59.999Z', '2027-03-28'],
    ['2027-03-28T01:00:00.000Z', '2027-03-28'],
    ['2027-03-28T21:59:59.999Z', '2027-03-28'],
    ['2027-03-28T22:00:00.000Z', '2027-03-29'],
    // Summer time ends at 03:00 on 31 October 2027, which becomes 02:00.
    ['2027-10-30T21:59:59.999Z', '2027-10-30'],
    ['2027-10-30T22:00:00.000Z', '2027-10-31'],
    ['2027-10-31T22:59:59.999Z', '2027-10-31'],
    ['2027-10-31T23:00:00.000Z', '2027-11-01'],
  ])('puts %s on %s', (instant, day) => {
    expect(swedishDay(new Date(instant))).toBe(day);
  });

  it('starts the month at midnight Swedish time', () => {
    expect(swedishMonth(new Date('2027-03-31T21:59:59.999Z'))).toBe('2027-03');
    expect(swedishMonth(new Date('2027-03-31T22:00:00.000Z'))).toBe('2027-04');
    expect(swedishMonth(new Date('2027-12-31T23:00:00.000Z'))).toBe('2028-01');
  });
});

describe('the questions left (SWR-AI-010)', () => {
  it('counts down from the daily limit and stops at zero', () => {
    expect(defaultDailyLimit).toBe(20);
    expect(questionsLeft(0, 20)).toBe(20);
    expect(questionsLeft(19, 20)).toBe(1);
    expect(questionsLeft(20, 20)).toBe(0);
    // A limit lowered during the day leaves nothing, not a negative number.
    expect(questionsLeft(12, 10)).toBe(0);
  });
});
