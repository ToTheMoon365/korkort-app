import { describe, expect, it } from '@jest/globals';

import { pointOn } from '../home/road';

import {
  fieldOver,
  placeAt,
  roadEnd,
  stretchOf,
  stretchPath,
  turnOn,
  wayCurve,
  wayMeasures,
} from './wayRoad';

/** The head as the design draws it, 393 dp wide and 350 dp tall. */
const curve = wayCurve(393, 350, 1);
const flag = 393 - wayMeasures.flagFromEnd;

describe("the learner's road (C60, SWR-APP-304)", () => {
  it('goes along the foot of the head and rises to the end side', () => {
    expect(curve).toEqual([
      [-24, 305],
      [146, 310],
      [258, 247],
      [417, 235],
    ]);
    const [x, y] = pointOn(curve, placeAt(curve, 200));
    expect(x).toBeCloseTo(200, 3);
    expect(y).toBeGreaterThan(260);
    expect(turnOn(curve, placeAt(curve, 200))).toBeLessThan(0);
  });

  it('takes a stretch of the road that begins and ends on it', () => {
    const [from, , , to] = stretchOf(curve, 0.2, 0.7);
    for (const k of [0, 1] as const) {
      expect(from[k]).toBeCloseTo(pointOn(curve, 0.2)[k], 6);
      expect(to[k]).toBeCloseTo(pointOn(curve, 0.7)[k], 6);
    }
    expect(stretchPath(curve, 0, 1)).toBe('M-24 305C146 310 258 247 417 235');
  });

  it('fills the head down to the road from side to side', () => {
    expect(fieldOver(curve, 393)).toMatch(/^M0 0H393V[\d.]+C.* 0 [\d.]+Z$/u);
  });

  it('ends before the flag when the access does, and never on the barrier or at the flag', () => {
    const endX = (share: number) => pointOn(curve, roadEnd(curve, share, 58, flag))[0];
    expect(roadEnd(curve, 1, 58, flag)).toBe(1);
    // A month of the 47 days to Elin's test.
    expect(endX(31 / 47)).toBeCloseTo(232, 0);
    expect(endX(0.01)).toBeGreaterThan(wayMeasures.barrier + 40);
    expect(endX(0.99)).toBeLessThan(flag - 40);
  });
});
