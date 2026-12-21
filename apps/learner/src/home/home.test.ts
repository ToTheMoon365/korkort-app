import { describe, expect, it } from '@jest/globals';

import { standingOf, testDayOf } from './home';

const format = { scored: 65, passMark: 52 };
const likely = () => ({ expected: 47.4, low: 44, high: 50, probability: 0.1 });

describe('where the learner stands (SWR-APP-175)', () => {
  it('TC-APP-138 counts the answers left before the 20th answer', () => {
    expect(standingOf(0, likely, format)).toEqual({ kind: 'first', left: 20, answered: 0 });
    expect(standingOf(19, likely, format)).toEqual({ kind: 'first', left: 1, answered: 19 });
  });

  it('TC-APP-138 shows the likely score with its range from the 20th answer', () => {
    expect(standingOf(20, likely, format)).toEqual({
      kind: 'score',
      expected: 47,
      low: 44,
      high: 50,
      scored: 65,
      passMark: 52,
    });
  });

  it('shows no likely score when the package cannot assemble an exam, and does not estimate one', () => {
    expect(standingOf(25, undefined, format)).toEqual({ kind: 'unknown' });
  });
});

describe('the days to the test', () => {
  const now = new Date(2026, 11, 21, 12);

  it('counts the days to a booked test, and says when it is today or has passed', () => {
    expect(testDayOf('', now)).toEqual({ kind: 'none' });
    expect(testDayOf('2026-12-30', now)).toEqual({ kind: 'days', days: 9 });
    expect(testDayOf('2026-12-21', now)).toEqual({ kind: 'today' });
    expect(testDayOf('2026-12-20', now)).toEqual({ kind: 'passed' });
  });
});
