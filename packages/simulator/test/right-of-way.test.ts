import { describe, expect, it } from 'vitest';

import {
  RightOfWay,
  ordersOf,
  provisionOf,
  yieldRules,
  type Duty,
  type Reason,
} from '../src/index.ts';
import { crossings, type Example } from './crossings.ts';

const examples = Object.entries(crossings);

function example(name: keyof typeof crossings): Example {
  const found = crossings[name];
  if (found === undefined) throw new Error(`No crossing is called ${name}.`);
  return found;
}

/** Duties as texts in an order that does not depend on the rules. */
function listed(duties: readonly Duty[]): string[] {
  return duties.map(({ who, to, by }) => `${who} yields to ${to}: ${by}`).sort();
}

describe('TC-APP-286 right-of-way rules (SWR-APP-361, SYS-181, SYS-237)', () => {
  it.each(examples)('says who yields to whom: %s', (_, { duties, ...scene }) => {
    expect(listed(new RightOfWay(scene).duties)).toEqual(listed(duties));
  });

  it.each(examples)('allows the right orders and no other: %s', (_, { right, ...scene }) => {
    const task = new RightOfWay(scene);
    const ids = scene.roadUsers.map(({ id }) => id);
    const allowed = ordersOf(ids).filter((order) => task.mistakeIn(order) === undefined);
    expect(allowed.map(String).sort()).toEqual(right.map(String).sort());
    expect(right).toContainEqual(task.order);
  });

  it.each(examples)('finds the first who drives too early: %s', (_, { duties, ...scene }) => {
    const task = new RightOfWay(scene);
    for (const order of ordersOf(scene.roadUsers.map(({ id }) => id))) {
      const mistake = task.mistakeIn(order);
      if (mistake === undefined) continue;
      expect(duties).toContainEqual(mistake);
      expect(order.indexOf(mistake.who)).toBeLessThan(order.indexOf(mistake.to));
      // Everyone who drives before that one is right to do so.
      for (const early of order.slice(0, order.indexOf(mistake.who))) {
        const waits = duties.filter(({ who }) => who === early).map(({ to }) => to);
        expect(waits.every((id) => order.indexOf(id) < order.indexOf(early))).toBe(true);
      }
    }
  });

  it.each(examples)('names the two that may drive at once: %s', (_, { right, ...scene }) => {
    const both = new RightOfWay(scene).atOnce();
    if (right.length === 1) expect(both).toBeUndefined();
    // The two are those that change places between the right orders.
    else expect([...(both ?? [])].sort()).toEqual([...(right[0] ?? []).slice(0, 2)].sort());
  });

  it('gives each road user the reason for its place', () => {
    const reasons = (name: keyof typeof crossings): Record<string, Reason> => {
      const task = new RightOfWay(example(name));
      const order = task.order ?? [];
      return Object.fromEntries(order.map((id) => [id, task.reasonFor(id, order)]));
    };
    expect(reasons('no signs, a taxi and a truck')).toEqual({
      taxi: { kind: 'nobodyToTheRight' },
      you: { kind: 'rightHand', to: 'taxi' },
      truck: { kind: 'rightHand', to: 'you' },
    });
    expect(reasons('a left turn, and a bus comes towards you')).toEqual({
      // Someone comes from the right of the taxi, but turns and never crosses its way.
      taxi: { kind: 'crossesNobody' },
      bus: { kind: 'rightHand', to: 'taxi' },
      you: { kind: 'leftTurn', to: 'bus' },
    });
    expect(reasons('a main road, and the others have a stop sign')).toEqual({
      truck: { kind: 'mainRoad' },
      you: { kind: 'leftTurn', to: 'truck' },
      // Of the two that it waits for, the reason names the last.
      taxi: { kind: 'stop', to: 'you' },
    });
  });

  it('says what the learner has to go by', () => {
    const clues = (name: keyof typeof crossings) => new RightOfWay(example(name)).clues();
    expect(clues('no signs, a taxi and a truck')).toEqual({
      sign: undefined,
      turn: 'straight',
      allStraight: true,
    });
    expect(clues('a left turn, and a bus comes towards you')).toEqual({
      sign: undefined,
      turn: 'left',
      allStraight: false,
    });
    expect(clues('give way, to the left into the main road').sign).toBe('B1');
    expect(clues('a stop sign, straight over the main road').sign).toBe('B2');
    expect(clues('a main road, and the others have a stop sign').sign).toBe('B4');
  });

  it('leaves nobody to begin when four who drive straight on come at once', () => {
    const task = new RightOfWay({
      place: { signs: {}, turned: 0 },
      roadUsers: [
        { id: 'you', kind: 'car', from: 'south', to: 'north' },
        { id: 'taxi', kind: 'taxi', from: 'east', to: 'west' },
        { id: 'bus', kind: 'bus', from: 'north', to: 'south' },
        { id: 'truck', kind: 'truck', from: 'west', to: 'east' },
      ],
    });
    expect(task.duties).toHaveLength(4);
    expect(task.order).toBeUndefined();
  });

  it('cites Trafikförordningen for every rule', () => {
    expect(yieldRules.map((rule) => provisionOf[rule].section)).toEqual([
      '3 kap. 18 §',
      '3 kap. 24 §',
      '3 kap. 21 §',
      '3 kap. 19 §',
    ]);
  });
});
