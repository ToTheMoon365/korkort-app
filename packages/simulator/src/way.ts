import { clamp, mix, type Point } from './geometry.ts';

/** A place on a way: where it is, which way it goes there in radians, and how much it bends, in 1/m. */
export interface Place {
  readonly x: number;
  readonly y: number;
  readonly angle: number;
  readonly bend: number;
}

/** Where a way passes a point. */
export interface Passing {
  /** How far along the way, in metres. */
  readonly at: number;
  /** How far from the way the point is, in metres. */
  readonly off: number;
}

/** The least turn from one angle to another, between minus pi and pi. */
export function turnTo(from: number, to: number): number {
  return Math.atan2(Math.sin(to - from), Math.cos(to - from));
}

/**
 * The way of someone who drives: a soft line through points, by its length.
 * Before its start and after its end it goes straight on.
 */
export class Way {
  /** How long the way is, in metres. */
  readonly length: number;
  /** How far it is between two of its points, in metres. */
  readonly step: number;
  /** How much the way bends at each of its points, in 1/m. */
  readonly bends: readonly number[];
  private readonly points: readonly Point[];
  private readonly angles: readonly number[];

  constructor(through: readonly Point[], step = 0.25) {
    const corners = through.filter(
      ([x, y], index) =>
        index === 0 || Math.hypot(x - through[index - 1]![0], y - through[index - 1]![1]) > 1e-6,
    );
    const far = [0];
    for (let index = 1; index < corners.length; index += 1) {
      const [[x0, y0], [x1, y1]] = [corners[index - 1]!, corners[index]!];
      far.push(far[index - 1]! + Math.hypot(x1 - x0, y1 - y0));
    }
    this.length = far.at(-1)!;
    const last = Math.max(2, Math.round(this.length / step));
    this.step = this.length / last;

    let points: Point[] = [];
    let corner = 0;
    for (let index = 0; index <= last; index += 1) {
      const at = index * this.step;
      while (corner < corners.length - 2 && far[corner + 1]! < at) corner += 1;
      const part = clamp((at - far[corner]!) / (far[corner + 1]! - far[corner]!), 0, 1);
      const [[x0, y0], [x1, y1]] = [corners[corner]!, corners[corner + 1]!];
      points.push([mix(x0, x1, part), mix(y0, y1, part)]);
    }
    // Each point moves towards its neighbours, so that the way has no corners.
    for (let round = 0; round < 14; round += 1) {
      const before = points;
      points = before.map((point, index) => {
        if (index === 0 || index === last) return point;
        const [[x0, y0], [x1, y1]] = [before[index - 1]!, before[index + 1]!];
        return [point[0] / 2 + (x0 + x1) / 4, point[1] / 2 + (y0 + y1) / 4];
      });
    }
    this.points = points;

    let angle = 0;
    this.angles = points.map((_, index) => {
      const [x0, y0] = points[Math.max(0, index - 1)]!;
      const [x1, y1] = points[Math.min(last, index + 1)]!;
      const now = Math.atan2(y1 - y0, x1 - x0);
      // The angle goes on past pi, so that the difference between two points is the turn.
      angle = index === 0 ? now : angle + turnTo(angle, now);
      return angle;
    });
    this.bends = this.angles.map((_, index) => {
      const [from, to] = [Math.max(0, index - 3), Math.min(last, index + 3)];
      return (this.angles[to]! - this.angles[from]!) / ((to - from) * this.step);
    });
  }

  /** The place that lies `metres` along the way. */
  at(metres: number): Place {
    const last = this.points.length - 1;
    if (metres < 0 || metres > this.length) {
      const end = metres < 0 ? 0 : last;
      const [x, y] = this.points[end]!;
      const angle = this.angles[end]!;
      const on = metres - end * this.step;
      return { x: x + Math.cos(angle) * on, y: y + Math.sin(angle) * on, angle, bend: 0 };
    }
    const index = clamp(Math.floor(metres / this.step), 0, last - 1);
    const part = metres / this.step - index;
    const [[x0, y0], [x1, y1]] = [this.points[index]!, this.points[index + 1]!];
    return {
      x: mix(x0, x1, part),
      y: mix(y0, y1, part),
      angle: mix(this.angles[index]!, this.angles[index + 1]!, part),
      bend: mix(this.bends[index]!, this.bends[index + 1]!, part),
    };
  }

  /** Where the way passes nearest to a point. */
  near(x: number, y: number): Passing {
    let nearest = 0;
    let least = Infinity;
    const look = (from: number, to: number, by: number): void => {
      for (let index = from; index < to; index += by) {
        const point = this.points[index]!;
        const square = (point[0] - x) ** 2 + (point[1] - y) ** 2;
        if (square < least) {
          least = square;
          nearest = index;
        }
      }
    };
    // The nearest of every eighth point, and then of those round it.
    const count = this.points.length;
    look(0, count, 8);
    look(Math.max(0, nearest - 7), Math.min(count, nearest + 8), 1);

    let passing = { at: nearest * this.step, off: Math.sqrt(least) };
    for (const end of [0, count - 1]) {
      const [px, py] = this.points[end]!;
      const [cos, sin] = [Math.cos(this.angles[end]!), Math.sin(this.angles[end]!)];
      const on = (x - px) * cos + (y - py) * sin;
      const off = Math.abs((y - py) * cos - (x - px) * sin);
      const outside = end === 0 ? on < 0 : on > 0;
      if (outside && off < passing.off) passing = { at: end * this.step + on, off };
    }
    return passing;
  }
}

/** The points of a soft curve from a point with its direction to another. */
export function curve(
  from: Point,
  outwards: Point,
  to: Point,
  onwards: Point,
  pieces = 30,
): Point[] {
  const pull = Math.hypot(to[0] - from[0], to[1] - from[1]) * 1.12;
  return Array.from({ length: pieces + 1 }, (_, index): Point => {
    const t = index / pieces;
    const [t2, t3] = [t * t, t * t * t];
    const on = (axis: 0 | 1): number =>
      (2 * t3 - 3 * t2 + 1) * from[axis] +
      (t3 - 2 * t2 + t) * outwards[axis] * pull +
      (3 * t2 - 2 * t3) * to[axis] +
      (t3 - t2) * onwards[axis] * pull;
    return [on(0), on(1)];
  });
}
