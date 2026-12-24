import { describe, expect, it } from '@jest/globals';

import { answersTowards, standingOf, testDayOf } from './home';

const format = { scored: 65, passMark: 52 };
const likely = () => ({
  expected: 47.4,
  low: 44,
  high: 50,
  probability: 0.1,
  areas: [
    { testArea: 'vehicle', expectedShare: 0.8 },
    { testArea: 'rules', expectedShare: 0.62 },
    { testArea: 'safety', expectedShare: 0.62 },
  ],
});

describe('where the learner stands (SWR-APP-175)', () => {
  it('TC-APP-245 counts every answer, and each question once in the free version, whose few questions give no score', () => {
    const counted = { answers: 31, answered: 12 };
    expect(answersTowards(counted, false)).toBe(31);
    expect(answersTowards(counted, true)).toBe(12);
  });

  it('TC-APP-138 counts the answers left before the 20th answer', () => {
    expect(standingOf(0, likely, format)).toEqual({ kind: 'first', left: 20, answers: 0 });
    expect(standingOf(19, likely, format)).toEqual({ kind: 'first', left: 1, answers: 19 });
  });

  it('TC-APP-138 shows the likely score with its range from the 20th answer', () => {
    expect(standingOf(20, likely, format)).toEqual({
      kind: 'score',
      expected: 47,
      low: 44,
      high: 50,
      scored: 65,
      passMark: 52,
      weakest: 'rules',
    });
  });

  it('names the test area where the learner is weakest, for the door of Övning (D-163)', () => {
    const standing = standingOf(20, likely, format);
    expect(standing.kind === 'score' ? standing.weakest : undefined).toBe('rules');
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
