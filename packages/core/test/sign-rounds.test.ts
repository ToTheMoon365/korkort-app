import { describe, expect, it } from 'vitest';

import {
  askAgain,
  easilyConfused,
  inSignOrder,
  nextDirection,
  nextSigns,
  seededRandom,
  signCounts,
  signRecords,
  signRound,
  signRoundSize,
  type RoundSign,
  type SignAnswer,
  type SignDirection,
  type SignQuestion,
} from '../src/index.ts';

const dayMs = 24 * 60 * 60 * 1000;
const start = Date.UTC(2026, 11, 23, 18);

/** Signs such as w1 to w15 in a group. */
function group(category: string, letter: string, count: number): RoundSign[] {
  return Array.from({ length: count }, (_, index) => {
    const id = `${letter}${String(index + 1)}`;
    return { id, category, name: `The sign ${id}`, similar: [] };
  });
}

/** 15 warning signs, 4 give-way signs and 12 prohibitory signs. */
const signs = [
  ...group('warning', 'w', 15),
  ...group('give-way', 'g', 4),
  ...group('prohibition', 'p', 12),
];

/** An answer about a sign: right, or the sign that the learner chose in its place. */
function answer(
  signId: string,
  direction: SignDirection,
  roundId: string,
  answeredAt: number,
  chosenId = signId,
): SignAnswer {
  return { signId, direction, chosenId, roundId, answeredAt };
}

const recordOf = (answers: SignAnswer[]) => signRecords(answers).get('w1');

describe('TC-APP-227 the state of a road sign (SWR-APP-270)', () => {
  it('goes from new to started to known, one right answer each way', () => {
    const picture = answer('w1', 'sign-to-name', 'r1', start);
    const name = answer('w1', 'name-to-sign', 'r2', start + 1);
    expect(recordOf([])).toBeUndefined();
    expect(recordOf([picture])?.state).toBe('started');
    expect(recordOf([picture, name])?.state).toBe('known');
    // The order of the events in the list does not matter, only their times.
    expect(recordOf([name, picture])?.last).toEqual(name);
  });

  it('is missed after a wrong answer, also when the sign was known', () => {
    const known = [
      answer('w1', 'sign-to-name', 'r1', start),
      answer('w1', 'name-to-sign', 'r2', start + 1),
    ];
    const missed = [...known, answer('w1', 'name-to-sign', 'r3', start + 2, 'w2')];
    expect(recordOf(missed)?.state).toBe('missed');
    // Right again the way that it was missed: the other way was right all along.
    expect(recordOf([...missed, answer('w1', 'name-to-sign', 'r4', start + 3)])?.state).toBe(
      'known',
    );
  });

  it('counts only the first answer about a sign in a round', () => {
    const round = [
      answer('w1', 'sign-to-name', 'r1', start, 'w2'),
      answer('w1', 'sign-to-name', 'r1', start + 1),
    ];
    expect(recordOf(round)?.state).toBe('missed');
    expect(recordOf([...round, answer('w1', 'sign-to-name', 'r2', start + 2)])?.state).toBe(
      'started',
    );
  });

  it('counts the signs of a group in each state', () => {
    const records = signRecords([
      answer('w1', 'sign-to-name', 'r1', start),
      answer('w2', 'sign-to-name', 'r1', start + 1, 'w3'),
      answer('w3', 'sign-to-name', 'r1', start + 2),
      answer('w3', 'name-to-sign', 'r2', start + 3),
      answer('p1', 'sign-to-name', 'r2', start + 4),
    ]);
    const warnings = signs.filter(({ category }) => category === 'warning');
    expect(signCounts(warnings, records)).toEqual({ new: 12, started: 1, known: 1, missed: 1 });
  });
});

describe('TC-APP-228 the repetition of a known road sign (SWR-APP-271)', () => {
  /** The answers of a learner who has w1 right both ways, and then right again after each number of days. */
  function rightAfter(days: number[]): SignAnswer[] {
    let at = start + 1;
    return [
      answer('w1', 'sign-to-name', 'first', start),
      answer('w1', 'name-to-sign', 'second', at),
      ...days.map((day, index) => {
        at += day * dayMs;
        return answer('w1', 'sign-to-name', `again-${String(index)}`, at);
      }),
    ];
  }

  it('comes back after 1, 3, 8, 20 and 50 days while the learner has it right', () => {
    const intervals = [[], [1], [1, 3], [1, 3, 8], [1, 3, 8, 20]].map(
      (days) => recordOf(rightAfter(days))?.intervalDays,
    );
    expect(intervals).toEqual([1, 3, 8, 20, 50]);
  });

  it('keeps the interval when the learner answers before the sign is due', () => {
    expect(recordOf(rightAfter([0, 0, 0]))?.intervalDays).toBe(1);
    expect(recordOf(rightAfter([1, 2, 2]))?.intervalDays).toBe(3);
  });

  it('starts again at 1 day after a mistake', () => {
    const answers = rightAfter([1, 3]);
    const at = start + 20 * dayMs;
    const missed = [...answers, answer('w1', 'sign-to-name', 'missed', at, 'w2')];
    expect(recordOf(missed)?.intervalDays).toBe(0);
    expect(recordOf([...missed, answer('w1', 'sign-to-name', 'right', at + 1)])?.intervalDays).toBe(
      1,
    );
  });
});

describe('TC-APP-229 how a road sign is asked next (SWR-APP-273)', () => {
  it('shows the picture until the name is right, and then the name', () => {
    const direction = (answers: SignAnswer[]) => nextDirection(recordOf(answers));
    const nameRight = answer('w1', 'sign-to-name', 'r2', start + 1);
    expect(direction([])).toBe('sign-to-name');
    expect(direction([answer('w1', 'sign-to-name', 'r1', start, 'w2')])).toBe('sign-to-name');
    expect(direction([nameRight])).toBe('name-to-sign');
    expect(direction([nameRight, answer('w1', 'name-to-sign', 'r3', start + 2, 'w2')])).toBe(
      'name-to-sign',
    );
  });

  it('asks a known sign the way that it was asked longest ago', () => {
    const answers = [
      answer('w1', 'sign-to-name', 'r1', start),
      answer('w1', 'name-to-sign', 'r2', start + 1),
    ];
    expect(nextDirection(recordOf(answers))).toBe('sign-to-name');
    answers.push(answer('w1', 'sign-to-name', 'r3', start + 2));
    expect(nextDirection(recordOf(answers))).toBe('name-to-sign');
  });
});

describe('TC-APP-229 the signs of a round (SWR-APP-272)', () => {
  /** The IDs of the next round's signs. */
  const next = (answers: SignAnswer[], now: number, scope = signs): string[] =>
    nextSigns(scope, signRecords(answers), now).map(({ id }) => id);
  /** Both ways right at a time. */
  const known = (id: string, at: number): SignAnswer[] => [
    answer(id, 'sign-to-name', `${id}-1`, at),
    answer(id, 'name-to-sign', `${id}-2`, at + 1),
  ];
  const ids = (letter: string, from: number, to: number): string[] =>
    Array.from({ length: to - from + 1 }, (_, index) => `${letter}${String(from + index)}`);

  it('begins with the first ten signs of the first group', () => {
    expect(next([], start)).toEqual(ids('w', 1, 10));
  });

  it('takes the missed signs first, and the one missed longest ago before the others', () => {
    const answers = [
      answer('p3', 'sign-to-name', 'r1', start + 5, 'p4'),
      answer('w7', 'sign-to-name', 'r1', start + 1, 'w8'),
      ...known('g2', start - 9 * dayMs),
    ];
    expect(next(answers, start + dayMs / 2).slice(0, 3)).toEqual(['w7', 'p3', 'g2']);
  });

  it('TC-APP-249 asks about other signs than those the learner just had right, and about the missed ones after those', () => {
    // A round of the first ten, two of them missed.
    const answers = ids('w', 1, 10).map((id, index) =>
      answer(id, 'sign-to-name', 'r1', start + index * 5000, index < 2 ? 'w15' : undefined),
    );
    const after = start + 60_000;
    const others = [...ids('w', 11, 15), ...ids('g', 1, 4), ...ids('p', 1, 11)];
    expect(next(answers, after)).toEqual(['w1', 'w2', ...others.slice(0, 8)]);
    for (const seed of [1, 2, 3, 4, 5]) {
      const round = signRound(
        { scope: signs, pool: signs, answers, now: after },
        seededRandom(seed),
      ).map(({ signId }) => signId);
      expect(round.slice(0, 8).sort()).toEqual(others.slice(0, 8).sort());
      expect(round.slice(8).sort()).toEqual(['w1', 'w2']);
    }
    // After a pause, the signs that are known one way come back too.
    expect(next(answers, after + 2 * 60 * 60_000)).toContain('w3');
    // A group with no other signs asks about the same ones, those asked longest ago first.
    expect(next(answers, after, signs.slice(0, 10))).toEqual(ids('w', 1, 10));
  });

  it('takes at most three known signs that are due while others are left', () => {
    const answers = ids('w', 1, 6).flatMap((id, index) => known(id, start - (9 - index) * dayMs));
    const round = next(answers, start);
    expect(round.slice(0, 3)).toEqual(['w1', 'w2', 'w3']);
    expect(round.slice(3)).toEqual(ids('w', 7, 13));
    // Known yesterday evening, so not due until this evening.
    expect(next(known('w1', start - dayMs / 2), start)).not.toContain('w1');
  });

  it('shares the rest between the signs that are known one way and the new ones', () => {
    const answers = ids('w', 1, 10).map((id, index) =>
      answer(id, 'sign-to-name', 'r1', start + index),
    );
    expect(next(answers, start + dayMs)).toEqual([...ids('w', 1, 5), ...ids('w', 11, 15)]);
    // No new sign is left in the group, so those that are known one way fill the round.
    const warnings = signs.slice(0, 10);
    expect(next(answers, start + dayMs, warnings)).toEqual(ids('w', 1, 10));
  });

  it('asks for every sign of a small group, and keeps going when all are known', () => {
    const giveWay = signs.filter(({ category }) => category === 'give-way');
    expect(next([], start, giveWay)).toEqual(ids('g', 1, 4));
    const answers = giveWay.flatMap(({ id }, index) => known(id, start + index * 10));
    expect(next(answers, start + 100, giveWay)).toEqual(ids('g', 1, 4));
    const all = signs.flatMap(({ id }, index) => known(id, start + index * 10));
    expect(next(all, start + 1000)).toEqual(ids('w', 1, 10));
  });
});

describe('TC-APP-230 the choices of a question about a road sign (SWR-APP-274)', () => {
  /** w1 looks like w2, and p1 says that it looks like w1. g1 has the same name as w3. */
  const alike = signs.map((sign) => {
    if (sign.id === 'w1') return { ...sign, similar: ['w2'] };
    if (sign.id === 'p1') return { ...sign, similar: ['w1'] };
    if (sign.id === 'g1') return { ...sign, name: 'The sign w3' };
    return sign;
  });
  const choicesOf = (id: string, answers: SignAnswer[], seed: number): string[] => {
    const scope = alike.filter((sign) => sign.id === id);
    const [question] = signRound(
      { scope, pool: alike, answers, now: start + dayMs },
      seededRandom(seed),
    );
    return [...(question?.choiceIds ?? [])];
  };
  const seeds = Array.from({ length: 200 }, (_, index) => index + 1);

  it('has the right sign and three others with names of their own', () => {
    const faults: string[] = [];
    for (const seed of seeds) {
      for (const { id } of alike) {
        const choices = choicesOf(id, [], seed);
        const names = choices.map((choice) => alike.find((sign) => sign.id === choice)?.name);
        if (choices.length !== 4 || !choices.includes(id)) faults.push(`${id}: ${choices.join()}`);
        if (new Set(names).size !== 4) faults.push(`${id}: ${names.join()}`);
      }
    }
    expect(faults).toEqual([]);
  });

  it('sets the sign against those that look like it, and fills with its group', () => {
    for (const seed of seeds) {
      const choices = choicesOf('w1', [], seed);
      expect(choices).toEqual(expect.arrayContaining(['w1', 'w2', 'p1']));
      expect(choices.filter((id) => id.startsWith('w'))).toHaveLength(3);
    }
  });

  it('puts what the learner has mixed up first, whichever of the two was asked', () => {
    const answers = [
      answer('w1', 'sign-to-name', 'r1', start, 'w9'),
      answer('g2', 'name-to-sign', 'r1', start + 1, 'w1'),
      answer('w1', 'sign-to-name', 'r1', start + 2, 'p7'),
    ];
    for (const seed of seeds) {
      expect(choicesOf('w1', answers, seed).sort()).toEqual(['g2', 'p7', 'w1', 'w9']);
      expect(choicesOf('w9', answers, seed)).toContain('w1');
    }
    const [first] = alike;
    if (first === undefined) throw new Error('No signs.');
    expect(easilyConfused(first, alike, answers)).toEqual({
      mixedUp: ['p7', 'g2', 'w9'],
      similar: ['w2', 'p1'],
    });
  });

  it('puts the right sign at every place', () => {
    const places = new Set(seeds.map((seed) => choicesOf('w5', [], seed).indexOf('w5')));
    expect([...places].sort()).toEqual([0, 1, 2, 3]);
  });

  it('needs four signs with different names', () => {
    const few = signs.slice(0, 3);
    expect(() =>
      signRound({ scope: few, pool: few, answers: [], now: start }, seededRandom(1)),
    ).toThrow('at least 4 signs');
  });
});

describe('TC-APP-230 a missed sign in its round (SWR-APP-275)', () => {
  const question = (signId: string): SignQuestion => ({
    signId,
    direction: 'sign-to-name',
    choiceIds: [signId, 'p1', 'p2', 'p3'],
  });

  it('comes back after three other signs, or last when fewer are left', () => {
    const left = ['w2', 'w3', 'w4', 'w5'].map(question);
    const order = (rest: SignQuestion[]): string[] =>
      askAgain(rest, question('w1'), seededRandom(1)).map(({ signId }) => signId);
    expect(order(left)).toEqual(['w2', 'w3', 'w4', 'w1', 'w5']);
    expect(order(left.slice(0, 2))).toEqual(['w2', 'w3', 'w1']);
    expect(order([])).toEqual(['w1']);
  });

  it('has the same choices, and not always in the same order', () => {
    const orders = new Set<string>();
    for (let seed = 1; seed <= 50; seed += 1) {
      const [again] = askAgain([], question('w1'), seededRandom(seed));
      expect([...(again?.choiceIds ?? [])].sort()).toEqual(['p1', 'p2', 'p3', 'w1']);
      orders.add(again?.choiceIds.join() ?? '');
    }
    expect(orders.size).toBeGreaterThan(10);
  });
});

describe('TC-APP-229 a learner who practises road signs every day', () => {
  /** Plays rounds with a learner who answers wrong as `misses` says, and returns what the learner has done. */
  function practise(days: number, rounds: number, misses: (random: () => number) => boolean) {
    const random = seededRandom(7);
    const answers: SignAnswer[] = [];
    for (let day = 0; day < days; day += 1) {
      for (let round = 0; round < rounds; round += 1) {
        const roundId = `${String(day)}-${String(round)}`;
        let at = start + day * dayMs + round * 600_000;
        let left = signRound({ scope: signs, pool: signs, answers, now: at }, random);
        expect(new Set(left.map(({ signId }) => signId)).size).toBe(signRoundSize);
        for (let [asked] = left; asked !== undefined; [asked] = left) {
          const { signId, direction, choiceIds } = asked;
          const wrong = misses(random) ? choiceIds.find((id) => id !== signId) : undefined;
          answers.push(answer(signId, direction, roundId, at, wrong));
          left = left.slice(1);
          if (wrong !== undefined) left = askAgain(left, asked, random);
          at += 5000;
        }
      }
    }
    return signCounts(signs, signRecords(answers));
  }

  it('knows all 31 signs after seven rounds without a mistake', () => {
    expect(practise(1, 7, () => false)).toEqual({ new: 0, started: 0, known: 31, missed: 0 });
  });

  it('comes to know nearly every sign with a mistake in every fourth answer', () => {
    const counts = practise(14, 3, (random) => random() < 0.25);
    expect(counts.new + counts.started).toBeLessThanOrEqual(2);
    expect(counts.known).toBeGreaterThanOrEqual(24);
  });
});

describe('the order of the road signs', () => {
  it('follows the groups, then the codes as people count, with the typical letters first', () => {
    const coded = ['V1', 'P2', 'SIG10', 'SIG9', 'A10', 'A2', 'F31a', 'F31', 'P10'].map((code) => ({
      id: code.toLowerCase(),
      code,
      category: code.startsWith('A') ? 'warning' : code.startsWith('F') ? 'direction' : 'signals',
    }));
    const categories = [
      { id: 'warning' },
      { id: 'direction', sign: 'f31' },
      { id: 'signals', sign: 'sig9' },
    ];
    expect(
      inSignOrder(coded, categories)
        .map(({ code }) => code)
        .join(' '),
    ).toBe('A2 A10 F31 F31a SIG9 SIG10 P2 P10 V1');
  });
});
