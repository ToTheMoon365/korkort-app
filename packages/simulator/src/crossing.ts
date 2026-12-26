import { bar, smooth, wedge, type Point, type Shape } from './geometry.ts';
import { outwards, roads, turnOf, type Place, type Road, type Signs } from './scene.ts';
import { Way, curve } from './way.ts';

/** Half the width of a road, how round the corners of the crossing are, and the middle of a lane, in metres. */
const half = 3.3;
const corner = 6.5;
const lane = 1.65;
/** How far from the middle one stops at the crossing. */
const line = half + 1.9;
/** How far out each way starts and ends. */
export const wayStart = 70;

/** A crossing of two roads, worked out from its signs: the asphalt, the paint, the pavements and the ways through it. */
export interface Crossing {
  readonly signs: Signs;
  readonly turned: number;
  /** Half the width of a road, in metres. */
  readonly half: number;
  /** How far from the middle of a road one drives. */
  readonly lane: number;
  /** How far from the middle of the crossing one stops. */
  readonly line: number;
  /** How far a point is from the edge of the asphalt, below zero on it. */
  readonly road: (x: number, y: number) => number;
  /** The lines on the asphalt. */
  readonly paint: readonly Shape[];
  /** How worn the asphalt is by wheels, from 0 to 1. */
  readonly worn: (x: number, y: number) => number;
  /** Above zero on the pavement, for a point that is `distance` from the edge of the asphalt. */
  readonly pavement: (distance: number) => number;
  /** The way of someone who comes in on one road and leaves by another. */
  readonly way: (from: Road, to: Road) => Way;
  /** Where the sign of a road stands, and the angle that it faces. */
  readonly post: (road: Road) => { readonly at: Point; readonly angle: number };
}

/** A point on a road: `out` metres from the middle, and `aside` metres to the right of who drives in. */
function on(road: Road, out: number, aside: number): Point {
  const [cos, sin] = [Math.cos(outwards[road]), Math.sin(outwards[road])];
  return [cos * out - sin * aside, sin * out + cos * aside];
}

/** The paint of a crossing: the dashes in the middle of the roads, and the line of each road that waits. */
function paintOf(signs: Signs): Shape[] {
  const paint: Shape[] = [];
  for (let out = half + corner + 0.6; out < 58; out += 4) {
    for (const road of roads) paint.push(bar(on(road, out, 0), on(road, out + 1, 0), 0.12));
  }
  for (const road of roads) {
    if (signs[road] === 'B2') {
      paint.push(bar(on(road, line - 0.5, 0.1), on(road, line - 0.5, half - 0.1), 0.4));
    }
    if (signs[road] !== 'B1') continue;
    // The triangles of a road that gives way point at who comes.
    const count = Math.round((half - 0.2) / 0.62);
    const width = (half - 0.2) / count;
    for (let index = 0; index < count; index += 1) {
      const from = (part: number): number => 0.1 + (index + part) * width;
      paint.push(
        wedge([
          on(road, line - 0.9, from(0.14)),
          on(road, line - 0.9, from(0.86)),
          on(road, line - 0.28, from(0.5)),
        ]),
      );
    }
  }
  return paint;
}

/** The way through the crossing: straight on, or in a soft bend from one lane to the other. */
function wayThrough(from: Road, to: Road): Way {
  const start = (out: number): Point => on(from, out, lane);
  const end = (out: number): Point => on(to, out, -lane);
  const turn = turnOf({ from, to });
  if (turn === 'straight') return new Way([start(wayStart), end(wayStart)]);
  const bend = turn === 'right' ? half + corner : 5.6;
  const inwards: Point = [-Math.cos(outwards[from]), -Math.sin(outwards[from])];
  const away: Point = [Math.cos(outwards[to]), Math.sin(outwards[to])];
  return new Way([start(wayStart), ...curve(start(bend), inwards, end(bend), away), end(wayStart)]);
}

/** Works out a crossing from its description. */
export function crossingOf({ signs, turned }: Place): Crossing {
  const near = (value: number, middle: number): number =>
    Math.exp(-(((value - middle) / 0.3) ** 2));
  /** The two tracks of wheels in each of the two lanes. */
  const rut = (aside: number): number =>
    Math.max(
      ...[-lane, lane].flatMap((middle) => [
        near(aside, middle - 0.78),
        near(aside, middle + 0.78),
      ]),
    );
  return {
    signs,
    turned,
    half,
    lane,
    line,
    road: (x, y) => {
      const [east, north] = [Math.abs(x) - half, Math.abs(y) - half];
      return east < corner && north < corner
        ? corner - Math.hypot(east - corner, north - corner)
        : Math.min(east, north);
    },
    paint: paintOf(signs),
    worn: (x, y) =>
      Math.max(
        rut(x) * smooth(half + 0.6, half - 0.4, Math.abs(x)),
        rut(y) * smooth(half + 0.6, half - 0.4, Math.abs(y)),
      ),
    pavement: (distance) => 2.55 - distance,
    way: wayThrough,
    post: (road) => ({ at: on(road, half + 4.9, half + 1.25), angle: outwards[road] + Math.PI }),
  };
}
