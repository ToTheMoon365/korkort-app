// How everyone in a scene drives. It draws nothing, so the content build and
// the tests can run it.
import { clamp, type Point } from './geometry.ts';
import type { RoadUser, RoadUserKind } from './scene.ts';
import type { Way } from './way.ts';

/** What a road user takes up on the ground, in metres from its middle, and where its axles are. */
export interface Size {
  readonly front: number;
  readonly rear: number;
  /** Half its width. */
  readonly half: number;
  readonly axles: readonly [front: number, rear: number];
}

const car: Size = { front: 2.19, rear: 2.23, half: 0.95, axles: [1.33, -1.35] };
export const sizes: Readonly<Record<RoadUserKind, Size>> = {
  car,
  taxi: car,
  bus: { front: 5.95, rear: 5.95, half: 1.3, axles: [3.15, -2.75] },
  truck: { front: 4.32, rear: 4.32, half: 1.3, axles: [2.95, -2.35] },
  bike: { front: 0.95, rear: 0.95, half: 0.36, axles: [0.54, -0.54] },
};

/** How fast one gets away, how hard it brakes and what it takes in a bend, all in m/s². */
interface Temper {
  readonly pull: number;
  readonly brake: number;
  readonly bend: number;
}

const calm: Temper = { pull: 1.7, brake: 2.4, bend: 2.9 };
const tempers: Readonly<Record<RoadUserKind, Temper>> = {
  car: calm,
  taxi: calm,
  bus: { pull: 1, brake: 1.7, bend: 1.7 },
  truck: { pull: 0.9, brake: 1.7, bend: 1.7 },
  bike: { pull: 0.9, brake: 1.8, bend: 2.2 },
};

/** Someone on their way through the scene. */
export interface Mover extends Pick<RoadUser, 'id' | 'kind'> {
  readonly way: Way;
  readonly size: Size;
  /** The highest speed, in m/s. */
  readonly top: number;
  /** How far along the way its middle is, in metres. */
  at: number;
  /** Its speed in m/s, and how much it changes, in m/s². */
  speed: number;
  pull: number;
  /** True when it has driven out of the scene. */
  gone: boolean;
}

/** Where a road user stands: its middle, the angle of its body and that of its front wheels, in radians. */
export interface Pose {
  readonly x: number;
  readonly y: number;
  readonly angle: number;
  readonly steer: number;
}

/** Where someone stands who has come `at` metres on its way, with both axles on the line. */
export function poseOf({ way, size }: Pick<Mover, 'way' | 'size'>, at: number): Pose {
  const [front, rear] = size.axles;
  const first = way.at(at + front);
  const last = way.at(at + rear);
  const angle = Math.atan2(first.y - last.y, first.x - last.x);
  const part = -rear / (front - rear);
  return {
    x: last.x + (first.x - last.x) * part,
    y: last.y + (first.y - last.y) * part,
    angle,
    steer: Math.atan2(Math.sin(first.angle - angle), Math.cos(first.angle - angle)),
  };
}

/** The four corners of the ground that someone covers, with a margin round it. */
export function cornersOf(mover: Mover, margin = 0): Point[] {
  const { x, y, angle } = poseOf(mover, mover.at);
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  const { front, rear, half } = mover.size;
  const [ahead, behind, aside] = [front + margin, rear + margin, half + margin];
  const corners: Point[] = [
    [ahead, aside],
    [ahead, -aside],
    [-behind, -aside],
    [-behind, aside],
  ];
  return corners.map(([on, off]) => [x + on * cos - off * sin, y + on * sin + off * cos]);
}

/** Whether two shapes with four corners touch: no side of either has all of the other outside it. */
function overlap(one: readonly Point[], other: readonly Point[]): boolean {
  const spread = (shape: readonly Point[], nx: number, ny: number): [number, number] => {
    const along = shape.map(([x, y]) => x * nx + y * ny);
    return [Math.min(...along), Math.max(...along)];
  };
  return [one, other].every((shape) =>
    shape.every(([x, y], index) => {
      const [nextX, nextY] = shape[(index + 1) % shape.length]!;
      const [least, most] = spread(one, nextY - y, x - nextX);
      const [otherLeast, otherMost] = spread(other, nextY - y, x - nextX);
      return most >= otherLeast && otherMost >= least;
    }),
  );
}

/** Whether two road users touch, or come nearer to each other than twice the margin. */
export function touch(one: Mover, other: Mover, margin = 0): boolean {
  const [a, b] = [poseOf(one, one.at), poseOf(other, other.at)];
  const reach = one.size.front + other.size.front + 2 * margin + 1;
  if (Math.hypot(a.x - b.x, a.y - b.y) > reach) return false;
  return overlap(cornersOf(one, margin), cornersOf(other, margin));
}

/** The stretch of someone's way that another way crosses or joins, in metres along each of the two. */
export interface Meeting {
  readonly from: number;
  readonly to: number;
  readonly otherFrom: number;
  readonly otherTo: number;
}

/** The first stretch of someone's way, in the 18 metres ahead, that the way of another crosses or joins. */
export function meetingOf(one: Mover, other: Mover): Meeting | undefined {
  const room = one.size.half + other.size.half + 0.25;
  let from: number | undefined;
  let [to, otherFrom, otherTo] = [0, Infinity, -Infinity];
  for (
    let at = one.at;
    at < one.way.length && (from !== undefined || at < one.at + 18);
    at += 0.5
  ) {
    const { x, y } = one.way.at(at);
    const { at: there, off } = other.way.near(x, y);
    if (off < room && there > 0.3 && there < other.way.length - 0.3) {
      from ??= at;
      if (at - from > 9) break;
      to = at;
      otherFrom = Math.min(otherFrom, there);
      otherTo = Math.max(otherTo, there);
    } else if (from !== undefined && at - to > 3) break;
  }
  return from === undefined ? undefined : { from, to, otherFrom, otherTo };
}

/** Everyone in a scene, driving. A driver keeps to its way, slows down for bends and follows those ahead of it. */
export class Traffic {
  readonly movers: readonly Mover[];
  /** Seconds since the start. */
  time = 0;
  private readonly fastest: ReadonlyMap<Mover, readonly number[]>;
  private readonly waits: (mover: Mover, traffic: Traffic) => boolean;

  /** `waits` says who stands still for now, such as those whose turn has not come. */
  constructor(movers: readonly Mover[], waits: (mover: Mover, traffic: Traffic) => boolean) {
    this.movers = movers;
    this.waits = waits;
    this.fastest = new Map(movers.map((mover) => [mover, fastestAlong(mover)]));
  }

  /** Moves everyone on by a short time, in seconds. */
  step(time: number): void {
    this.time += time;
    const poses = new Map(this.movers.map((mover) => [mover, poseOf(mover, mover.at)]));
    const driving = this.movers.filter((mover) => !mover.gone && !this.waits(mover, this));
    const pulls = driving.map((mover) => this.pullOf(mover, poses, time));
    driving.forEach((mover, index) => {
      const before = mover.speed;
      mover.speed = Math.max(0, before + pulls[index]! * time);
      mover.at += ((before + mover.speed) / 2) * time;
      // The body leans with the pull, which follows the pedal a little late.
      mover.pull += ((mover.speed - before) / time - mover.pull) * Math.min(1, time * 9);
      mover.gone = mover.at > mover.way.length - mover.size.front;
    });
  }

  /** How much someone pulls away or brakes: towards the speed that the way allows, and behind those ahead. */
  private pullOf(mover: Mover, poses: ReadonlyMap<Mover, Pose>, time: number): number {
    const { way, size, speed, at } = mover;
    const { pull: most, brake } = tempers[mover.kind];
    const allowed = this.fastest.get(mover)!;
    const nose = Math.round((at + size.axles[0]) / way.step);
    const wanted = Math.max(0.3, allowed[clamp(nose, 0, allowed.length - 1)]!);
    let pull =
      speed > wanted
        ? Math.max(-brake, (wanted - speed) * 2.2)
        : most * (1 - (speed / wanted) ** 4);
    const me = poses.get(mover)!;
    for (const other of this.movers) {
      if (other === mover || other.gone) continue;
      const pose = poses.get(other)!;
      if (Math.hypot(pose.x - me.x, pose.y - me.y) > 40) continue;
      const tail = way.near(
        pose.x - Math.cos(pose.angle) * other.size.rear,
        pose.y - Math.sin(pose.angle) * other.size.rear,
      );
      const sameWay = Math.cos(way.at(tail.at).angle - pose.angle) >= 0.35;
      if (!sameWay || tail.at < at || tail.off >= (size.half + other.size.half) * 0.92) continue;
      // The model of a driver who follows another (IDM): room enough to brake for who is ahead.
      const gap = tail.at - at - size.front - 1.6;
      const room =
        0.35 + speed * 0.25 + (speed * (speed - other.speed)) / (2 * Math.sqrt(most * brake));
      const follow =
        most *
        (1 - (speed / Math.max(wanted, 1)) ** 4 - (Math.max(room, 0) / Math.max(gap, 0.02)) ** 2);
      pull = Math.min(pull, follow);
      if (gap < 0.08 && other.speed < 0.1) pull = Math.min(pull, -speed / time);
    }
    return clamp(pull, -7.5, most);
  }
}

/** The highest speed at each point of someone's way: its own, and what the bends ahead allow. */
function fastestAlong({ kind, way, top }: Mover): readonly number[] {
  const { brake, bend } = tempers[kind];
  const speeds = way.bends.map((now) =>
    Math.min(top, Math.sqrt(bend / Math.max(Math.abs(now), 1e-4))),
  );
  for (let index = speeds.length - 2; index >= 0; index -= 1) {
    const next = speeds[index + 1]!;
    speeds[index] = Math.min(speeds[index]!, Math.sqrt(next * next + 2 * brake * 0.62 * way.step));
  }
  return speeds;
}
