// Who drives before whom where two roads cross, worked out from the signs and
// the ways alone, by the rules of Trafikförordningen.
import { crossingOf, wayStart, type Crossing } from './crossing.ts';
import {
  learner,
  quarters,
  turnOf,
  type PrioritySign,
  type RoadUser,
  type Scene,
  type Turn,
} from './scene.ts';
import { meetingOf, sizes, speedsAlong, type Mover } from './traffic.ts';

/** The rules by which one yields in a crossing. */
export const yieldRules = ['rightHand', 'leftTurn', 'giveWay', 'stop'] as const;
export type YieldRule = (typeof yieldRules)[number];

/** A provision as the content cites it. */
export interface CitedProvision {
  readonly name: string;
  readonly number: string;
  readonly section: string;
}

const trafikforordningen = (section: string): CitedProvision => ({
  name: 'Trafikförordningen',
  number: '1998:1276',
  section,
});

/** Where each rule stands. */
export const provisionOf: Readonly<Record<YieldRule, CitedProvision>> = {
  rightHand: trafikforordningen('3 kap. 18 §'),
  leftTurn: trafikforordningen('3 kap. 24 §'),
  giveWay: trafikforordningen('3 kap. 21 §'),
  stop: trafikforordningen('3 kap. 19 §'),
};

/** One road user has to let another one drive first. */
export interface Duty {
  /** The ID of who yields. */
  readonly who: string;
  /** The ID of who drives first. */
  readonly to: string;
  readonly by: YieldRule;
}

/** Why someone has its place in the order: whom it yields to, or why it yields to nobody. */
export type Reason =
  | { readonly kind: YieldRule; readonly to: string }
  | { readonly kind: 'mainRoad' | 'crossesNobody' | 'nobodyToTheRight' };

/** What the learner has to go by before the answer. */
export interface Clues {
  readonly sign: PrioritySign | undefined;
  readonly turn: Turn;
  /** True when everyone drives straight on. */
  readonly allStraight: boolean;
}

/** Someone who waits at the line of the crossing. */
export interface Waiting extends Mover {
  readonly user: RoadUser;
}

/** The sign makes its road wait for a road that has no such sign. */
const waitingSigns: Readonly<Record<PrioritySign, YieldRule | undefined>> = {
  B1: 'giveWay',
  B2: 'stop',
  B4: undefined,
};

/** A situation that asks who drives first: everyone at the crossing, and what the rules say of them. */
export class RightOfWay {
  readonly crossing: Crossing;
  readonly waiting: readonly Waiting[];
  readonly duties: readonly Duty[];
  /** An order that the rules allow, or undefined when they leave nobody to begin. */
  readonly order: readonly string[] | undefined;

  constructor({ place, roadUsers }: Pick<Scene, 'place' | 'roadUsers'>) {
    this.crossing = crossingOf(place);
    this.waiting = roadUsers.map((user) => atTheLine(this.crossing, user));
    this.duties = this.waiting.flatMap((one) =>
      this.waiting.flatMap((other): Duty[] => {
        const by = one === other ? undefined : this.ruleFor(one.user, other.user);
        // Nobody yields to someone whose way is another one than theirs.
        return by === undefined || meetingOf(one, other) === undefined
          ? []
          : [{ who: one.id, to: other.id, by }];
      }),
    );
    this.order = this.solve();
  }

  /** The first in an order that drives before somebody it yields to, or undefined when the rules allow the order. */
  mistakeIn(order: readonly string[]): Duty | undefined {
    const right = this.order ?? order;
    for (const id of order) {
      const broken = this.duties
        .filter(({ who, to }) => who === id && order.indexOf(to) > order.indexOf(id))
        .sort((a, b) => right.indexOf(a.to) - right.indexOf(b.to));
      if (broken[0] !== undefined) return broken[0];
    }
    return undefined;
  }

  /** Two that may drive at the same time, because neither has to wait for the other. */
  atOnce(): readonly [string, string] | undefined {
    const waits = (one: string, other: string): boolean =>
      this.duties.some(({ who, to }) => who === one && (to === other || waits(to, other)));
    const ids = this.order ?? [];
    for (const [index, one] of ids.entries()) {
      const other = ids.slice(index + 1).find((id) => !waits(one, id) && !waits(id, one));
      if (other !== undefined) return [one, other];
    }
    return undefined;
  }

  /** Why someone has its place in an order that the rules allow. */
  reasonFor(id: string, order: readonly string[]): Reason {
    // Who has several to wait for waits longest for the last of them.
    const [last] = this.duties
      .filter(({ who }) => who === id)
      .sort((a, b) => order.indexOf(b.to) - order.indexOf(a.to));
    if (last !== undefined) return { kind: last.by, to: last.to };
    const from = this.waiting.find((mover) => mover.id === id)?.user.from;
    if (from === undefined) throw new Error(`Nobody in the scene has the ID ${id}.`);
    if (this.crossing.signs[from] === 'B4') return { kind: 'mainRoad' };
    const beside = this.waiting.some(({ user }) => quarters(from, user.from) === 1);
    return { kind: beside ? 'crossesNobody' : 'nobodyToTheRight' };
  }

  /** What the learner has to go by: the sign on the own road, and where the ways go. */
  clues(): Clues {
    const you = this.waiting.find(({ id }) => id === learner);
    if (you === undefined) throw new Error('The scene has no car of the learner.');
    return {
      sign: this.crossing.signs[you.user.from],
      turn: turnOf(you.user),
      allStraight: this.waiting.every(({ user }) => turnOf(user) === 'straight'),
    };
  }

  /** The rule by which one yields to the other where their ways cross, or undefined when one drives first. */
  private ruleFor(one: RoadUser, other: RoadUser): YieldRule | undefined {
    const ruleOf = ({ from }: RoadUser): YieldRule | undefined => {
      const sign = this.crossing.signs[from];
      return sign === undefined ? undefined : waitingSigns[sign];
    };
    const [own, theirs] = [ruleOf(one), ruleOf(other)];
    if (own !== undefined && theirs === undefined) return own;
    if (theirs !== undefined && own === undefined) return undefined;
    const from = quarters(one.from, other.from);
    if (from === 1) return 'rightHand';
    return from === 2 && turnOf(one) === 'left' && turnOf(other) !== 'left'
      ? 'leftTurn'
      : undefined;
  }

  private solve(): readonly string[] | undefined {
    const left = this.waiting.map(({ id }) => id);
    const order: string[] = [];
    while (left.length > 0) {
      const next = left.findIndex(
        (id) => !this.duties.some(({ who, to }) => who === id && left.includes(to)),
      );
      if (next < 0) return undefined;
      order.push(...left.splice(next, 1));
    }
    return order;
  }
}

/** Someone who stands at the line of the crossing, ready to drive. */
function atTheLine(crossing: Crossing, user: RoadUser): Waiting {
  const size = sizes[user.kind];
  const way = crossing.way(user.from, user.to);
  return {
    id: user.id,
    kind: user.kind,
    user,
    size,
    way,
    // In m/s: 18 km/h for a cyclist, and 31 for the others.
    allowed: speedsAlong(way, user.kind, user.kind === 'bike' ? 5 : 8.5),
    at: wayStart - crossing.line - size.front,
    speed: 0,
    pull: 0,
    gone: false,
  };
}

/** Every order in which some road users can drive. */
export function ordersOf(ids: readonly string[]): string[][] {
  if (ids.length < 2) return [[...ids]];
  return ids.flatMap((first) =>
    ordersOf(ids.filter((id) => id !== first)).map((rest) => [first, ...rest]),
  );
}
