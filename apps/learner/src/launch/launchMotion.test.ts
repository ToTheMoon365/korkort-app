// The timeline of the launch screen (S29, SWR-APP-150).
import { describe, expect, it } from '@jest/globals';

import { logoLetters } from '../design/logo';

import {
  brushAt,
  coverAt,
  launchTimes,
  letterTime,
  linesAheadAt,
  paintedAt,
  rightEdgeAt,
  roadAt,
  sizeAt,
  taglineAt,
  wingAt,
  type LetterStroke,
} from './launchMotion';

const last = logoLetters.length - 1;

/** Everything that the screen shows at a time. */
const pictureAt = (time: number) => ({
  wing: wingAt(time),
  road: roadAt(time),
  rightEdge: rightEdgeAt(time),
  lines: linesAheadAt(time),
  letters: logoLetters.map((_, index) => paintedAt(time, index)),
  size: sizeAt(time),
  tagline: taglineAt(time),
  cover: coverAt(time),
});

const finished = {
  wing: 1,
  road: 1,
  rightEdge: 1,
  lines: 0,
  letters: logoLetters.map(() => 1),
  size: 1,
  tagline: 1,
  cover: 1,
};

describe('the timeline of the launch screen', () => {
  it('TC-APP-116 shows only the colour first', () => {
    expect(pictureAt(0)).toMatchObject({
      wing: 0,
      road: 0,
      rightEdge: 0,
      letters: logoLetters.map(() => 0),
      tagline: 0,
      cover: 1,
    });
  });

  it('TC-APP-116 holds the finished logo still for 2 s, then fades within 5 s', () => {
    const { still, fade } = launchTimes;
    for (const time of [still, (still + fade.from) / 2, fade.from]) {
      expect(pictureAt(time)).toEqual(finished);
    }
    expect(fade.from - still).toBe(2000);
    expect(coverAt(fade.to)).toBe(0);
    expect(fade.to).toBeLessThanOrEqual(5000);
  });

  it('TC-APP-116 draws the check in one sweep, down the wing and on up the road', () => {
    const { wing, road } = launchTimes;
    // The road starts just before the wing is done, so the pen never stops at the turn.
    expect(road.from).toBeLessThan(wing.to);
    expect(wingAt(road.from)).toBeGreaterThan(0.9);
    // The part that is drawn only grows.
    const drawn = Array.from({ length: 60 }, (_, step) => roadAt(road.from + step * 16));
    expect(drawn).toEqual([...drawn].sort((a, b) => a - b));
  });

  it('TC-APP-116 lets the lines stream slowly enough to follow, and slower until they rest', () => {
    const { lane } = launchTimes;
    // How far the lines come in each frame of 60 a second. Half a line's place or more would
    // look as if the lines stood still or ran away from the viewer.
    const steps = Array.from({ length: Math.floor((lane.to - lane.from) / 16.7) }, (_, frame) => {
      const time = lane.from + frame * 16.7;
      return linesAheadAt(time) - linesAheadAt(time + 16.7);
    });
    expect(Math.max(...steps)).toBeLessThan(0.35);
    expect(steps).toEqual([...steps].sort((a, b) => b - a));
    expect(linesAheadAt(lane.to)).toBe(0);
  });

  it('TC-APP-116 paints the name letter by letter while the road comes to rest', () => {
    const times = logoLetters.map((_, index) => letterTime(index));
    const starts = times.map(({ from }) => from);
    // Each letter starts after the one before it, but before that one is done.
    expect(starts).toEqual([...new Set(starts)].sort((a, b) => a - b));
    for (const [index, { from }] of times.entries()) {
      if (index > 0) expect(from).toBeLessThan(times[index - 1]?.to ?? 0);
    }
    expect(letterTime(0).from).toBeLessThan(launchTimes.road.to);
    // The brush is done as the lines come to rest, so nothing waits for the name.
    expect(Math.abs(letterTime(last).to - launchTimes.lane.to)).toBeLessThanOrEqual(50);
    expect(letterTime(last).to).toBeLessThanOrEqual(launchTimes.still);
  });

  it('TC-APP-116 paints the strokes of a letter one after the other, with the wet tip ahead', () => {
    const [first, second] = [73, 92];
    const all = first + second;
    const way = (before: number, length: number): LetterStroke => ({
      index: 0,
      before,
      length,
      all,
      width: 20,
    });
    const { from, to } = letterTime(0);
    const middle = (from + to) / 2;
    expect(brushAt(from, way(0, first), true)).toBe(0);
    // Half of the way is painted: the whole first stroke and the start of the second.
    expect(brushAt(middle, way(0, first), false)).toBe(first);
    expect(brushAt(middle, way(first, second), false)).toBeCloseTo(all / 2 - first, 5);
    expect(brushAt(middle, way(first, second), true)).toBeGreaterThan(
      brushAt(middle, way(first, second), false),
    );
    // The ink has caught up with the wet tip at the end.
    expect(brushAt(to, way(first, second), false)).toBe(second);
    expect(brushAt(to, way(first, second), true)).toBe(second);
  });
});
