import { describe, expect, it } from '@jest/globals';
import { signCounts, signRecords, type SignAnswer, type SignDirection } from '@teoriproffs/core';
import type { StoredRoadSign } from '@teoriproffs/local-store';

import { roundEndOf } from './roundEnd';
import {
  canPractise,
  findSigns,
  lookAlikes,
  signCardOf,
  type SignFacts,
  type SignGroup,
} from './signFacts';

const now = Date.UTC(2026, 11, 23, 18);
const hour = 60 * 60_000;

function sign(
  id: string,
  category: string,
  name: string,
  more: Partial<StoredRoadSign> = {},
): StoredRoadSign {
  return {
    kind: 'road-sign',
    package: 'test',
    id,
    version: 1,
    publishedAt: '2026-12-23',
    code: id.toUpperCase(),
    category,
    name: { sv: name },
    meaning: { sv: `${name} betyder något.` },
    image: `${id}.svg`,
    similar: [],
    sources: [{ name: 'Vägmärkesförordningen', number: '2007:90', section: '2 kap. 5 §' }],
    ...more,
  };
}

/** Six warning signs and four prohibitory signs. */
const signs = [
  ...[1, 2, 3, 4, 5, 6].map((n) => sign(`a${String(n)}`, 'warning', `Varning ${String(n)}`)),
  ...[1, 2, 3, 4].map((n) => sign(`c${String(n)}`, 'prohibition', `Förbud ${String(n)}`)),
];

type Answered = readonly [signId: string, direction: SignDirection, chosenId?: string];

/** Answers in rounds of their own, right or as another sign, an hour apart. */
function answers(...given: readonly Answered[]): SignAnswer[] {
  return given.map(([signId, direction, chosenId = signId], place) => ({
    signId,
    direction,
    chosenId,
    roundId: `round-${String(place)}`,
    answeredAt: now - (given.length - place) * hour,
  }));
}

function factsOf(given: readonly SignAnswer[], open = signs): SignFacts {
  const records = signRecords(given);
  const groups = ['warning', 'prohibition'].map((id): SignGroup => {
    const inGroup = signs.filter(({ category }) => category === id);
    const [face] = inGroup;
    if (face === undefined) throw new Error(`No signs in ${id}.`);
    return {
      category: { id, name: { sv: id }, about: { sv: id }, sign: face.id },
      signs: inGroup,
      face,
      open: open.some(({ category }) => category === id),
      counts: signCounts(inGroup, records),
    };
  });
  return { all: signs, open, groups, answers: given, records };
}

/** A right answer each way, after which the learner knows the sign. */
const both = (id: string): Answered[] => [
  [id, 'sign-to-name'],
  [id, 'name-to-sign'],
];

describe('the card on top of the road signs (SWR-APP-277)', () => {
  it('begins with the first group and its first signs', () => {
    expect(signCardOf(factsOf([]), now)).toMatchObject({
      kind: 'first',
      group: { category: { id: 'warning' } },
      known: 0,
      total: 10,
      more: 5,
    });
    expect(signCardOf(factsOf([]), now).next.map(({ id }) => id)).toEqual([
      'a1',
      'a2',
      'a3',
      'a4',
      'a5',
    ]);
  });

  it('puts the signs to practise again first, with their number', () => {
    const card = signCardOf(
      factsOf(answers(['a1', 'sign-to-name'], ['c2', 'sign-to-name', 'c1'])),
      now,
    );
    expect(card).toMatchObject({ kind: 'again', missed: 1, known: 0 });
    expect(card.next[0]?.id).toBe('c2');
  });

  it('names the group of most of the coming signs on the way', () => {
    const known = ['a1', 'a2', 'a3', 'a4', 'a5'].flatMap(both);
    expect(signCardOf(factsOf(answers(...known)), now)).toMatchObject({
      kind: 'next',
      group: { category: { id: 'prohibition' } },
      known: 5,
    });
  });

  it('is done when the learner knows every sign, and still shows what comes next', () => {
    const card = signCardOf(factsOf(answers(...signs.flatMap(({ id }) => both(id)))), now);
    expect(card).toMatchObject({ kind: 'done', known: 10, total: 10 });
    expect(card.next).toHaveLength(5);
  });

  it('counts only the signs that the learner may study', () => {
    const free = signs.filter(({ category }) => category === 'warning');
    expect(signCardOf(factsOf([], free), now)).toMatchObject({ total: 6, more: 1 });
  });
});

describe('the signs that a learner easily takes a sign for (SWR-APP-282)', () => {
  it('has those that the learner mixed up first, and then those that look like it', () => {
    const [first, ...others] = signs;
    if (first === undefined) throw new Error('No signs.');
    const alike = { ...first, similar: ['a2', 'c3'] };
    const all = [alike, ...others];
    const given = answers(['c4', 'sign-to-name', 'a1'], ['a1', 'sign-to-name', 'c3']);
    const ids = (open: readonly StoredRoadSign[]) =>
      lookAlikes(alike, { open, answers: given }).map(({ id }) => id);
    expect(ids(all)).toEqual(['c3', 'c4', 'a2']);
    // In the free version, only the signs that the learner may study.
    expect(ids(all.filter(({ category }) => category === 'warning'))).toEqual(['a2']);
  });
});

describe('the search of the road signs (SWR-APP-279)', () => {
  const library = [
    sign('b8', 'warning', 'Cykelöverfart'),
    sign('c5', 'prohibition', 'Förbud mot trafik med motorcykel'),
    sign('c10', 'prohibition', 'Förbud mot trafik med cykel'),
    sign('d4', 'mandatory', 'Påbjuden cykelbana'),
    sign('a19', 'warning', 'Varning för djur', { meaning: { sv: 'Akta dig för älg.' } }),
    sign('x9', 'other', 'Gång\u00adbana', { name: { sv: 'Gång\u00adbana', en: 'Pavement' } }),
  ];
  const codes = (text: string, language: 'sv' | 'en' = 'sv') =>
    findSigns(library, text, language).map(({ code }) => code);

  it('finds a sign by the beginning of its code, in small letters too', () => {
    expect(codes('c1')).toEqual(['C10']);
    expect(codes('C')).toEqual(['C5', 'C10', 'B8', 'D4']);
  });

  it('finds a word of the name, and a word that begins with it before one that holds it', () => {
    expect(codes('cykel')).toEqual(['B8', 'C10', 'D4', 'C5']);
    expect(codes('  Trafik  MED cykel ')).toEqual(['C10']);
  });

  it('finds a word of the meaning, a hyphenated name and a translation', () => {
    expect(codes('älg')).toEqual(['A19']);
    expect(codes('gångbana')).toEqual(['X9']);
    expect(codes('pavement')).toEqual([]);
    expect(codes('pavement', 'en')).toEqual(['X9']);
    expect(codes('gångbana', 'en')).toEqual(['X9']);
  });

  it('finds nothing for an empty field or an unknown word', () => {
    expect(codes('  ')).toEqual([]);
    expect(codes('enhörning')).toEqual([]);
  });
});

describe('enough signs for a round (SWR-APP-274)', () => {
  it('needs four different names', () => {
    expect(canPractise(signs.slice(0, 4))).toBe(true);
    expect(canPractise(signs.slice(0, 3))).toBe(false);
    expect(canPractise([...signs.slice(0, 3), sign('a9', 'warning', 'Varning 1')])).toBe(false);
  });
});

describe('the end of a round (SWR-APP-283)', () => {
  const inRound = (
    place: number,
    signId: string,
    direction: SignDirection,
    chosenId = signId,
  ): SignAnswer => ({ signId, direction, chosenId, roundId: 'now', answeredAt: now + place });

  it('has the first tries, the signs by their new states, and what the round gave', () => {
    const before = answers(['a1', 'sign-to-name'], ['a2', 'sign-to-name']);
    const facts = factsOf([
      ...before,
      inRound(1, 'a1', 'name-to-sign'),
      inRound(2, 'a2', 'name-to-sign', 'a3'),
      inRound(3, 'a3', 'sign-to-name'),
      // The missed sign comes back and is right, which leaves its state as it is.
      inRound(4, 'a2', 'name-to-sign'),
    ]);
    const end = roundEndOf(facts, 'now');
    expect(end.signs.map((each) => [each.sign.id, each.state])).toEqual([
      ['a2', 'missed'],
      ['a3', 'started'],
      ['a1', 'known'],
    ]);
    expect(end).toMatchObject({ right: 2, known: 1, total: 10, gained: 1, started: 1 });
    expect(end.counts).toEqual({ new: 0, started: 1, known: 1, missed: 1 });
  });

  it('counts a known sign that the learner missed as lost', () => {
    const facts = factsOf([...answers(...both('a1')), inRound(1, 'a1', 'sign-to-name', 'a2')]);
    expect(roundEndOf(facts, 'now')).toMatchObject({ right: 0, known: 0, gained: -1, started: 0 });
  });
});
