// Where the curve of Din utveckling and its words stand (C59, SWR-APP-288).
import { describe, expect, it } from '@jest/globals';

import { curveOf, type CurveInput } from './curve';

/** The chart of the design, 321 by 132 dp, with evenly spread scores against 52 of 65. */
function chart(scores: number[], exams: [number, number][] = [], more: Partial<CurveInput> = {}) {
  return curveOf({
    points: scores.map((score, index) => ({
      place: index / Math.max(1, scores.length - 1),
      score,
    })),
    exams: exams.map(([place, score]) => ({ place, score })),
    passMark: 52,
    scored: 65,
    width: 321,
    height: 132,
    fit: 1,
    mirrored: false,
    ...more,
  });
}

const elin = [29, 31, 30, 34, 37, 38, 41, 40, 43, 46];

describe('the curve of Din utveckling', () => {
  it('stands where the design draws it, with the score under the dot near the pass mark', () => {
    const curve = chart(elin, [
      [4 / 18, 31],
      [9 / 18, 38],
      [13 / 18, 44],
    ]);
    // 23 points at the foot and 64 at the top: 6 under the lowest score, and 1 under the most.
    expect(curve.pass).toBeCloseTo(132 - ((52 - 23) / 41) * 132);
    expect(curve.first).toEqual([7, expect.closeTo(132 - (6 / 41) * 132)]);
    expect(curve.last).toEqual([312, expect.closeTo(132 - (23 / 41) * 132)]);
    expect(curve.exams).toHaveLength(3);
    expect(curve.lastScore.over).toBe(false);
    expect(curve.passAtFoot).toBe(false);
  });

  it('goes through every score, and never past them', () => {
    const { line } = chart([40, 50, 50, 45]);
    const numbers = [...(line ?? '').matchAll(/-?\d+(?:\.\d+)?/gu)].map(([value]) => Number(value));
    const ys = numbers.filter((_, index) => index % 2 === 1);
    const highest = 132 - ((50 - 34) / 30) * 132;
    const lowest = 132 - ((40 - 34) / 30) * 132;
    expect(Math.min(...ys)).toBeCloseTo(highest, 1);
    expect(Math.max(...ys)).toBeCloseTo(lowest, 1);
  });

  it('has one dot and no line on the first day', () => {
    const curve = chart([31]);
    expect(curve.line).toBeUndefined();
    expect(curve.area).toBeUndefined();
    expect(curve.last).toEqual(curve.first);
  });

  it('writes the score over the dot far under the pass mark and over it, and under it at the top', () => {
    expect(chart([20, 24]).lastScore.over).toBe(true);
    expect(chart([44, 56]).lastScore.over).toBe(true);
    expect(chart([44, 63]).lastScore.over).toBe(false);
  });

  it('writes the score on the other side of the dot when an exam lies there', () => {
    // An exam just over the last score, where the words would stand.
    expect(chart([20, 24], [[0.99, 30]]).lastScore.over).toBe(false);
    expect(chart(elin, [[0.98, 41]]).lastScore.over).toBe(true);
  });

  it('keeps the scores clear of a line that rises or falls fast', () => {
    // A fall into the last dot comes from above it, so the score stands under it.
    const falling = [28, 45, 44, 45, 44, 45, 44, 45, 46, 34];
    expect(chart(falling).lastScore.over).toBe(false);
    // With an exam there, or no room at the foot, it stands over the dot, higher up than the line runs.
    for (const curve of [chart(falling, [[0.98, 30]]), chart([44, 45, 44, 45, 44, 28])]) {
      const [, dot] = curve.last;
      expect(curve.lastScore.over).toBe(true);
      expect(curve.lastScore.at).toBeLessThan(dot - 12);
    }
    // A rise from the first dot runs through the place over it, so the score stands higher.
    const rise = chart([20, 45, 46, 45, 46, 45, 46, 45, 46, 45]);
    expect(rise.firstScore.over).toBe(true);
    expect(rise.firstScore.at).toBeLessThan(rise.first[1] - 15);
    // A calm line leaves them where the design has them.
    const calm = chart(elin);
    expect(calm.firstScore).toEqual({ over: true, at: calm.first[1] - 8 });
    expect(calm.lastScore).toEqual({ over: false, at: calm.last[1] + 10 });
  });

  it('writes the first score under its dot when the curve begins at the top', () => {
    expect(chart([63, 60, 58]).firstScore.over).toBe(false);
  });

  it('moves the words of the green field to its foot when the curve begins at its top', () => {
    expect(chart([61, 60, 62]).passAtFoot).toBe(true);
    expect(chart([54, 55, 58]).passAtFoot).toBe(false);
  });

  it('runs from right to left in Arabic, with the same heights', () => {
    const one = chart([40, 50]);
    const other = chart([40, 50], [], { mirrored: true });
    expect(one.line?.startsWith('M7 ')).toBe(true);
    expect(other.line?.startsWith('M314 ')).toBe(true);
    expect(other.last).toEqual(one.last);
  });

  it('keeps every score inside the chart in a package with a short exam', () => {
    const curve = chart([1, 4, 10], [], { passMark: 8, scored: 10 });
    expect(curve.first[1]).toBeLessThan(132);
    expect(curve.last[1]).toBeGreaterThan(-3);
  });
});
