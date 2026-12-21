import { describe, expect, it } from 'vitest';

import { freeMoments, momentState, type MomentState } from '../src/index.ts';

/** A check of `size` questions with `right` answers right. */
function check(size: number, right: number): { correct: boolean }[] {
  return Array.from({ length: size }, (_, index) => ({ correct: index < right }));
}

describe('the state of a moment (SWR-APP-163)', () => {
  it('TC-APP-128 follows the share of right answers in checks of three, four and five questions', () => {
    const states = (size: number): MomentState[] =>
      Array.from({ length: size + 1 }, (_, right) => momentState(check(size, right)));

    expect(states(3)).toEqual([
      'not understood',
      'not understood',
      'partly understood',
      'understood',
    ]);
    expect(states(4)).toEqual([
      'not understood',
      'not understood',
      'partly understood',
      'partly understood',
      'understood',
    ]);
    expect(states(5)).toEqual([
      'not understood',
      'not understood',
      'not understood',
      'partly understood',
      'partly understood',
      'understood',
    ]);
  });

  it('TC-APP-128 is not done before the first check', () => {
    expect(momentState(undefined)).toBe('not done');
    expect(momentState([])).toBe('not done');
  });
});

describe('the free moments (SWR-APP-183)', () => {
  it('TC-APP-142 are the first three moments of the plan, wherever they stand in the book', () => {
    const moments = [
      { id: 'rules', plan: 4 },
      { id: 'signs', plan: 2 },
      { id: 'controls', plan: 1 },
      { id: 'lanes', plan: 5 },
      { id: 'speed', plan: 3 },
    ];
    expect([...freeMoments(moments)].sort()).toEqual(['controls', 'signs', 'speed']);
    expect([...freeMoments(moments.slice(0, 2))].sort()).toEqual(['rules', 'signs']);
    expect(freeMoments([]).size).toBe(0);
  });
});
