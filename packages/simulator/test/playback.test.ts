import { describe, expect, it } from 'vitest';

import {
  RightOfWay,
  momentsAt,
  ordersOf,
  playMistake,
  playOrder,
  poseOf,
  showsWhy,
  wayStart,
  type Mover,
  type Playback,
  type Point,
} from '../src/index.ts';
import { cornersOf } from '../src/traffic.ts';
import { crossings } from './crossings.ts';

const examples = Object.entries(crossings);

/** How far a point is from the line between two others. */
function offLine([x, y]: Point, [ax, ay]: Point, [bx, by]: Point): number {
  const [dx, dy] = [bx - ax, by - ay];
  const part = ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy);
  const on = Math.min(Math.max(part, 0), 1);
  return Math.hypot(x - ax - dx * on, y - ay - dy * on);
}

/** The room between two road users, in metres. */
function gapBetween(one: Mover, other: Mover): number {
  const [a, b] = [cornersOf(one), cornersOf(other)];
  const from = (corners: Point[], shape: Point[]): number[] =>
    corners.flatMap((corner) =>
      shape.map((side, index) => offLine(corner, side, shape[(index + 1) % 4] ?? side)),
    );
  return Math.min(...from(a, b), ...from(b, a));
}

function moverOf({ movers }: Playback, id: string): Mover {
  const mover = movers.find((candidate) => candidate.id === id);
  if (mover === undefined) throw new Error(`Nobody has the ID ${id}.`);
  return mover;
}

describe('TC-APP-287 playback of an order (SWR-APP-362, SWR-APP-363, SWR-APP-366, SYS-184, SYS-185)', () => {
  it.each(examples)('plays every order of %s', (_, { right, ...scene }) => {
    const task = new RightOfWay(scene);
    let allowed = 0;
    for (const order of ordersOf(scene.roadUsers.map(({ id }) => id))) {
      const mistake = task.mistakeIn(order);
      if (mistake === undefined) {
        allowed += 1;
        const play = playOrder(task, order);
        expect(play.touched, `${String(order)} is right, so nobody touches`).toBe(false);
        for (const { id, at, gone } of play.movers) {
          expect(gone || at > wayStart, `${id} has left the crossing in ${String(order)}`).toBe(
            true,
          );
        }
        continue;
      }
      const play = playMistake(task, mistake);
      if (play === undefined) throw new Error(`${String(order)} shows nothing.`);
      expect(showsWhy(task, mistake)).toBe(true);
      const gap = gapBetween(moverOf(play, mistake.who), moverOf(play, mistake.to));
      expect(gap, `the room between the two in ${String(order)}`).toBeGreaterThanOrEqual(0.5);
      expect(gap, `the room between the two in ${String(order)}`).toBeLessThanOrEqual(1.2);
      expect(play.seconds).toBeGreaterThan(1);
      // The others wait at their line.
      const start = play.frames[0] ?? [];
      play.movers.forEach(({ id, at }, index) => {
        if (id !== mistake.who && id !== mistake.to) expect(at).toBe(start[index]?.at);
      });
    }
    expect(allowed).toBe(right.length);
  });

  it('lets those who may drive at once cross at the same time', () => {
    const { right, ...scene } = Object.values(crossings)[3] ?? { right: [] };
    if (!('place' in scene)) throw new Error('The crossing is missing.');
    const task = new RightOfWay(scene);
    const play = playOrder(task, right[0] ?? []);
    // The bus and the truck are in the crossing together, while the learner waits.
    const together = play.frames.some((moments) => {
      const speeds = moments.map(({ speed }) => speed);
      return speeds[0] === 0 && (speeds[1] ?? 0) > 1 && (speeds[2] ?? 0) > 1;
    });
    expect(together).toBe(true);
  });

  it('shows the turn signal until the turn is done', () => {
    const task = new RightOfWay({
      place: { signs: {}, turned: 0 },
      roadUsers: [
        { id: 'you', kind: 'car', from: 'south', to: 'west' },
        { id: 'taxi', kind: 'taxi', from: 'north', to: 'west' },
      ],
    });
    const { frames } = playOrder(task, task.order ?? []);
    expect(frames[0]?.map(({ signal }) => signal)).toEqual(['left', 'right']);
    expect(frames.at(-1)?.map(({ signal }) => signal)).toEqual(['straight', 'straight']);
  });
});

describe('TC-APP-288 pace by the clock (SWR-APP-357, SYS-272)', () => {
  const task = new RightOfWay(
    Object.values(crossings)[0] ?? { place: { signs: {}, turned: 0 }, roadUsers: [] },
  );
  const play = playOrder(task, task.order ?? []);

  /** Where everyone stands after some pictures, each a time after the one before. */
  const after = (times: readonly number[]): { x: number; y: number }[] => {
    let clock = 0;
    let moments = momentsAt(play, clock);
    for (const time of times) {
      clock += time;
      moments = momentsAt(play, clock);
    }
    return task.waiting.map((mover, index) => poseOf(mover, moments[index]?.at ?? 0));
  };

  it('brings everyone to the same place however many pictures are drawn', () => {
    const still = after([3]);
    const paces = [
      Array.from({ length: 60 }, () => 1 / 20),
      Array.from({ length: 180 }, () => 1 / 60),
      Array.from({ length: 360 }, () => 1 / 120),
      // A pause of half a second between two pictures.
      [
        ...Array.from({ length: 75 }, () => 1 / 60),
        0.5,
        ...Array.from({ length: 75 }, () => 1 / 60),
      ],
    ];
    for (const pace of paces) {
      after(pace).forEach(({ x, y }, index) => {
        const there = still[index] ?? { x: Infinity, y: Infinity };
        expect(Math.hypot(x - there.x, y - there.y)).toBeLessThan(0.05);
      });
    }
    // After three seconds the first one is well on its way.
    expect(momentsAt(play, 3)[1]?.speed).toBeGreaterThan(3);
  });

  it('stays at the start and the end outside the playback', () => {
    expect(momentsAt(play, -1)).toEqual(play.frames[0]);
    expect(momentsAt(play, play.seconds + 5)).toEqual(play.frames.at(-1));
  });
});
