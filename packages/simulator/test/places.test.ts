import { describe, expect, it } from 'vitest';

import { Way, crossingOf, roads, wayStart, type Point } from '../src/index.ts';
import { bar, wedge } from '../src/geometry.ts';

describe('the way of someone who drives', () => {
  const corner = new Way([
    [0, 0],
    [10, 0],
    [10, 10],
  ]);

  it('goes through its ends and is soft in between', () => {
    expect(corner.at(0)).toMatchObject({ x: 0, y: 0 });
    expect(corner.at(corner.length).x).toBeCloseTo(10);
    expect(corner.at(corner.length).y).toBeCloseTo(10);
    expect(corner.at(corner.length / 2).angle).toBeCloseTo(Math.PI / 4, 1);
    expect(Math.max(...corner.bends)).toBeLessThan(1.5);
  });

  it('goes straight on before its start and after its end', () => {
    expect(corner.at(-2)).toMatchObject({ x: -2, y: 0, bend: 0 });
    expect(corner.at(corner.length + 3).y).toBeCloseTo(13);
  });

  it('finds the place that is nearest to a point', () => {
    expect(corner.near(4, 1).at).toBeCloseTo(4);
    expect(corner.near(4, 1).off).toBeCloseTo(1);
    expect(corner.near(-3, 0.5).at).toBeCloseTo(-3);
    expect(corner.near(-3, 0.5).off).toBeCloseTo(0.5);
  });
});

describe('the shapes of the paint', () => {
  it('are below zero inside and count the metres outside', () => {
    const line = bar([0, 0], [4, 0], 1);
    expect(line.distance(2, 0)).toBeCloseTo(-0.5);
    expect(line.distance(2, 1.5)).toBeCloseTo(1);
    const corners: Point[] = [
      [0, 0],
      [2, 0],
      [1, 2],
    ];
    for (const shape of [wedge(corners), wedge([...corners].reverse())]) {
      expect(shape.distance(1, 0.5)).toBeLessThan(0);
      expect(shape.distance(1, -1)).toBeCloseTo(1);
    }
  });
});

describe('the crossing', () => {
  const crossing = crossingOf({ signs: { south: 'B1', west: 'B2' }, turned: 0 });

  it('has asphalt under every way through it', () => {
    for (const from of roads) {
      for (const to of roads.filter((road) => road !== from)) {
        const way = crossing.way(from, to);
        for (let at = 0; at < way.length; at += 1) {
          const { x, y } = way.at(at);
          // Half a car and some room lie between the way and the edge.
          expect(crossing.road(x, y)).toBeLessThan(-1);
        }
        const { x, y } = way.at(0);
        expect(Math.hypot(x, y)).toBeCloseTo(Math.hypot(wayStart, crossing.lane));
      }
    }
  });

  it('has the line of the road that waits on the right side of it', () => {
    const plain = crossingOf({ signs: {}, turned: 0 });
    // Three to five triangles for the give-way sign, and one bar for the stop sign.
    expect(crossing.paint.length - plain.paint.length).toBe(6);
    const { distance } = crossing.paint.at(-1) ?? bar([9, 9], [9, 8], 1);
    expect(distance(-(crossing.line - 0.5), -crossing.lane)).toBeLessThan(0);
    expect(distance(-(crossing.line - 0.5), crossing.lane)).toBeGreaterThan(1);
  });

  it('has its signs beside the road, to the right of who drives in', () => {
    const { at } = crossing.post('south');
    expect(at[0]).toBeGreaterThan(crossing.half);
    expect(at[1]).toBeLessThan(-crossing.line);
  });
});
