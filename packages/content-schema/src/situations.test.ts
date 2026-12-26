import { ordersOf, provisionOf, type YieldRule } from '@teoriproffs/simulator';
import { describe, expect, it } from 'vitest';

import { crossings } from '../../simulator/test/crossings.ts';
import { approvedSituation, changed, passedRecords, removed, source } from './fixtures.ts';
import { formatProblem, validateContent } from './index.ts';

/** The problems of a content file, as the content build prints them. */
function problemsOf(input: unknown): string[] {
  return validateContent(input).problems.map(formatProblem);
}

/** A situation in the state approved with another scene, which cites the provisions of some rules. */
function situationWith(scene: object, rules: readonly YieldRule[]): object {
  const sources = rules.map((rule) => provisionOf[rule]);
  return {
    ...approvedSituation(),
    ...scene,
    sources,
    verifications: passedRecords(1, sources),
  };
}

describe('traffic situations', () => {
  it('TC-CMS-040 accepts a complete situation, and names each field that a copy lacks', () => {
    expect(problemsOf(approvedSituation())).toEqual([]);
    for (const field of ['knowledgePoint', 'task', 'summary', 'place', 'roadUsers']) {
      expect(problemsOf(removed(approvedSituation(), field)).at(0)).toMatch(
        new RegExp(`^situation-1: ${field}: .*\\(SWR-CMS-067\\)$`),
      );
    }
    expect(problemsOf(removed(approvedSituation(), 'order'))).toEqual([
      'situation-1: order: is required (SWR-CMS-068)',
    ]);
    // Daylight and dry weather go without saying.
    const { content } = validateContent(removed(removed(approvedSituation(), 'light'), 'weather'));
    expect(content).toMatchObject({ light: 'day', weather: 'dry' });
  });

  it('TC-CMS-040 names a road user that the app could not draw or name', () => {
    const roadUsers = (index: number, field: string, value: string): unknown =>
      changed(approvedSituation(), ['roadUsers', index, field], value);
    expect(problemsOf(roadUsers(1, 'from', 'up'))[0]).toMatch(
      /^situation-1: roadUsers\[1\]\.from: .*\(SWR-CMS-067\)$/,
    );
    expect(problemsOf(roadUsers(1, 'from', 'west'))).toContain(
      'situation-1: roadUsers: has two road users who come from the west (SWR-CMS-067)',
    );
    expect(problemsOf(roadUsers(1, 'to', 'east'))).toContain(
      'situation-1: roadUsers: has taxi leave by the east, where it came from (SWR-CMS-067)',
    );
    expect(problemsOf(roadUsers(1, 'kind', 'truck'))).toContain(
      'situation-1: roadUsers: has two of the kind truck, which the texts cannot tell apart (SWR-CMS-067)',
    );
    expect(problemsOf(roadUsers(1, 'kind', 'car'))).toContain(
      'situation-1: roadUsers: has taxi of the kind car, but only the learner has a car (SWR-CMS-067)',
    );
    expect(problemsOf(roadUsers(0, 'id', 'me'))).toContain(
      "situation-1: roadUsers: lacks you, the learner's own car (SWR-CMS-067)",
    );
    const turned = changed(
      changed(approvedSituation(), ['roadUsers', 0, 'from'], 'north'),
      ['roadUsers', 0, 'to'],
      'south',
    );
    expect(problemsOf(turned)).toContain(
      'situation-1: roadUsers: has you come from the north, but the learner comes from the south (SWR-CMS-067)',
    );
  });

  it('TC-CMS-040 requires the order to have each road user once, and the sentence in every language', () => {
    for (const order of [
      ['taxi', 'you'],
      ['taxi', 'you', 'you'],
      ['taxi', 'you', 'bus'],
    ]) {
      expect(problemsOf(changed(approvedSituation(), ['order'], order))).toEqual([
        'situation-1: order: does not have each road user once (SWR-CMS-068)',
      ]);
    }
    const verified = changed(approvedSituation(), ['state'], 'verified');
    expect(problemsOf(removed(verified, 'summary', 'so'))).toEqual([
      'situation-1: summary.so: the scene in one sentence lacks Somali (SWR-CMS-013)',
    ]);
    const draft = changed(approvedSituation(), ['state'], 'draft');
    expect(problemsOf(removed(draft, 'summary', 'so'))).toEqual([]);
  });

  it('TC-CMS-041 rejects each order that the rules do not allow, and names who has to wait for whom', () => {
    const others = ordersOf(['taxi', 'you', 'truck']).slice(1);
    expect(others).toHaveLength(5);
    for (const order of others) {
      const [first] = problemsOf(changed(approvedSituation(), ['order'], order));
      const waits = order.indexOf('truck') < order.indexOf('you') ? 'truck' : 'you';
      const goes = waits === 'truck' ? 'you' : 'taxi';
      // The first who drives too early is named, and the learner may be the first of two.
      if (order.indexOf('you') < order.indexOf('truck') || order[0] === 'truck') {
        expect(first).toBe(
          `situation-1: order: has ${waits} drive before ${goes}, but ${waits} yields to ${goes} by 3 kap. 18 § (SWR-CMS-069)`,
        );
      }
      expect(first).toMatch(/\(SWR-CMS-069\)$/);
    }
  });

  it('TC-CMS-041 rejects a scene in which the rules leave nobody to begin', () => {
    const scene = {
      roadUsers: [
        { id: 'you', kind: 'car', from: 'south', to: 'north' },
        { id: 'taxi', kind: 'taxi', from: 'east', to: 'west' },
        { id: 'bus', kind: 'bus', from: 'north', to: 'south' },
        { id: 'truck', kind: 'truck', from: 'west', to: 'east' },
      ],
      order: ['taxi', 'you', 'truck', 'bus'],
    };
    expect(problemsOf(situationWith(scene, ['rightHand']))).toEqual([
      'situation-1: roadUsers: has everyone yield to somebody, so the rules leave nobody to begin (SWR-CMS-069)',
    ]);
  });

  it('TC-CMS-042 requires the provision of each rule that makes someone wait', () => {
    const example = crossings['a main road, and the others have a stop sign'];
    const scene = { ...example, duties: undefined, right: undefined, order: example?.right[0] };
    const kept = JSON.parse(JSON.stringify(scene)) as object;
    expect(problemsOf(situationWith(kept, ['leftTurn', 'stop']))).toEqual([]);
    expect(problemsOf(situationWith(kept, ['stop']))).toEqual([
      'situation-1: sources: lacks Trafikförordningen (1998:1276) 3 kap. 24 §, which decides the order (SWR-CMS-070)',
    ]);
    expect(problemsOf(situationWith(kept, ['leftTurn']))).toEqual([
      'situation-1: sources: lacks Trafikförordningen (1998:1276) 3 kap. 19 §, which decides the order (SWR-CMS-070)',
    ]);
  });

  it('TC-CMS-043 rejects a situation in which nobody yields', () => {
    const scene = {
      roadUsers: [
        { id: 'you', kind: 'car', from: 'south', to: 'north' },
        { id: 'taxi', kind: 'taxi', from: 'north', to: 'south' },
      ],
      order: ['you', 'taxi'],
    };
    expect(problemsOf(situationWith(scene, ['rightHand']))).toEqual([
      'situation-1: roadUsers: has nobody who yields, so every order is right (SWR-CMS-075)',
    ]);
  });

  it.each(Object.entries(crossings))(
    'TC-CMS-043 plays and accepts a crossing: %s',
    (_, example) => {
      const { place, roadUsers, duties, right } = example;
      const rules = [...new Set(duties.map(({ by }) => by))];
      for (const order of right) {
        expect(problemsOf(situationWith({ place, roadUsers, order }, rules))).toEqual([]);
      }
    },
  );

  it('keeps the rule about the source of the fixture in step with the rules', () => {
    expect(provisionOf.rightHand).toEqual(source);
  });
});
