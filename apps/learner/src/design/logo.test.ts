// The logo of Teoriproffs (D-198), as the launch screen draws it (SWR-APP-150).
import { describe, expect, it } from '@jest/globals';

import {
  checkUpTo,
  laneUpTo,
  logoBox,
  logoLetters,
  markFoot,
  rightEdgeUpTo,
  roadUpTo,
} from './logo';

type Point = readonly [x: number, y: number];

/** The points that a path passes through, with the points along its curves. */
function pointsOf(path: string): Point[] {
  const points: Point[] = [];
  let x = 0;
  let y = 0;
  for (const [, command = '', rest = ''] of path.matchAll(/([MLHVCQZ])([^MLHVCQZ]*)/g)) {
    const values = rest.split(' ').filter(Boolean).map(Number);
    const at = (index: number) => values[index] ?? Number.NaN;
    if (command === 'C') {
      const [x0, y0] = [x, y];
      for (let step = 1; step <= 40; step += 1) {
        const t = step / 40;
        const u = 1 - t;
        const along = (from: number, index: number) =>
          u ** 3 * from +
          3 * u * u * t * at(index) +
          3 * u * t * t * at(index + 2) +
          t ** 3 * at(index + 4);
        points.push([along(x0, 0), along(y0, 1)]);
      }
      [x, y] = [at(4), at(5)];
      continue;
    }
    if (command === 'Z') continue;
    if (command === 'H') x = at(0);
    else if (command === 'V') y = at(0);
    else [x, y] = [at(values.length - 2), at(values.length - 1)];
    points.push([x, y]);
  }
  return points;
}

/** The sides of the box round the paths. */
function boxOf(paths: string[]) {
  const points = paths.flatMap(pointsOf);
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  return {
    left: Math.min(...xs),
    right: Math.max(...xs),
    top: Math.min(...ys),
    bottom: Math.max(...ys),
  };
}

describe('the logo', () => {
  const mark = boxOf([checkUpTo(1, 1), roadUpTo(1), rightEdgeUpTo(1)]);
  const name = boxOf(logoLetters.map(({ outline }) => outline));

  it('TC-APP-116 has the mark and the name on one middle line, in a box without air', () => {
    expect((mark.left + mark.right) / 2).toBeCloseTo(logoBox.width / 2, 1);
    expect((name.left + name.right) / 2).toBeCloseTo(logoBox.width / 2, 1);
    expect(name.right - name.left).toBeCloseTo(logoBox.width, 1);
    expect(mark.top).toBeCloseTo(0, 1);
    expect(mark.bottom).toBeLessThan(name.top);
    expect(name.bottom).toBeCloseTo(logoBox.height, 1);
  });

  it('TC-APP-116 spells the name, the first word in navy and the second in green', () => {
    const word = (of: string) =>
      logoLetters.flatMap(({ letter, word: its }) => (its === of ? [letter] : [])).join('');
    expect(word('teori') + word('proffs')).toBe('Teoriproffs');
    expect(word('teori')).toBe('Teori');
  });

  it('TC-APP-116 draws nothing of the mark at the start, and grows it from the foot of the road', () => {
    expect(checkUpTo(0, 0)).toBe('M0 0');
    expect(roadUpTo(0)).toBe('M0 0');
    const tops = [0.1, 0.4, 0.8, 1].map((t) => boxOf([roadUpTo(t)]).top);
    expect(tops).toEqual([...tops].sort((a, b) => b - a));
    for (const t of [0.1, 0.4, 0.8, 1]) expect(boxOf([roadUpTo(t)]).bottom).toBe(markFoot);
  });

  it('TC-APP-116 keeps the lines on the drawn road, and lets each take the place of the next', () => {
    const lines = (t: number, ahead: number) => laneUpTo(t, ahead).split('M').slice(2);
    // Seven lines lie on the whole road, and none on a road that has not begun.
    expect(lines(1, 0)).toHaveLength(7);
    expect(lines(0, 0)).toHaveLength(0);
    // One whole number ahead, every line lies where another line comes to rest.
    expect(lines(1, 3)).toEqual(lines(1, 0));
    expect(lines(1, 0.5)).not.toEqual(lines(1, 0));
    for (const [t, ahead] of [
      [0.3, 5.2],
      [0.6, 2.7],
      [1, 0.4],
      [1, 0],
    ] as const) {
      const road = boxOf([roadUpTo(t)]);
      const lane = boxOf(lines(t, ahead).map((line) => `M${line}`));
      expect(lane.top).toBeGreaterThanOrEqual(road.top);
      expect(lane.bottom).toBeLessThanOrEqual(markFoot);
    }
  });
});
