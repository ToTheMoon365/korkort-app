import { describe, expect, it } from 'vitest';

import { freeSignCategory, seededRandom, signPractice, type PracticeSign } from '../src/index.ts';

/** Signs in three categories: 5 warning signs, 2 prohibitory signs and 1 mandatory sign. */
const signs: PracticeSign[] = [
  ...['a1', 'a2', 'a3', 'a4', 'a5'].map((id) => ({ id, category: 'warning' })),
  ...['c1', 'c2'].map((id) => ({ id, category: 'prohibitory' })),
  { id: 'd1', category: 'mandatory' },
];
const categoryOf = new Map(signs.map(({ id, category }) => [id, category]));
const seeds = Array.from({ length: 1000 }, (_, index) => index + 1);

describe('road sign practice (SWR-APP-044, SWR-APP-045)', () => {
  it('asks for every sign once, each with four different choices of which one is right', () => {
    const faults: string[] = [];
    for (const seed of seeds) {
      const items = signPractice(signs, seededRandom(seed));
      const asked = items.map(({ signId }) => signId);
      if ([...asked].sort().join() !== signs.map(({ id }) => id).join())
        faults.push(`${String(seed)}: asks ${asked.join()}`);
      for (const { signId, choiceIds } of items) {
        if (choiceIds.length !== 4) faults.push(`${String(seed)}: ${String(choiceIds.length)}`);
        if (new Set(choiceIds).size !== choiceIds.length) faults.push(`${String(seed)}: twice`);
        if (choiceIds.filter((id) => id === signId).length !== 1)
          faults.push(`${String(seed)}: ${signId} is not a choice once`);
        if (choiceIds.some((id) => !categoryOf.has(id)))
          faults.push(`${String(seed)}: a choice outside the package`);
      }
    }
    expect(faults).toEqual([]);
  });

  it('takes the wrong choices from the same category while it has enough signs', () => {
    const wrongCategories = (signId: string, seed: number): (string | undefined)[] => {
      const item = signPractice(signs, seededRandom(seed)).find((one) => one.signId === signId);
      return (item?.choiceIds ?? [])
        .filter((id) => id !== signId)
        .map((id) => categoryOf.get(id))
        .sort();
    };
    for (const seed of seeds.slice(0, 100)) {
      // Four other warning signs: the three wrong choices are warning signs.
      expect(wrongCategories('a1', seed)).toEqual(['warning', 'warning', 'warning']);
      // One other prohibitory sign: it is a choice, and two come from elsewhere.
      expect(wrongCategories('c1', seed).filter((one) => one === 'prohibitory')).toHaveLength(1);
      // No other mandatory sign: all three come from the other categories.
      expect(wrongCategories('d1', seed)).not.toContain('mandatory');
    }
  });

  it('puts the right choice at every position and varies the wrong ones', () => {
    const positions = [0, 0, 0, 0];
    const wrongSets = new Set<string>();
    for (const seed of seeds) {
      const item = signPractice(signs, seededRandom(seed)).find(({ signId }) => signId === 'a1');
      const position = item?.choiceIds.indexOf('a1') ?? -1;
      positions[position] = (positions[position] ?? 0) + 1;
      wrongSets.add(
        (item?.choiceIds ?? [])
          .filter((id) => id !== 'a1')
          .sort()
          .join(),
      );
    }
    // Each of the 4 positions about a quarter of the time.
    for (const count of positions) expect(count).toBeGreaterThan(200);
    // All 4 ways to take 3 of the 4 other warning signs.
    expect(wrongSets.size).toBe(4);
  });

  it('gives the same session for the same seed, and another order for another seed', () => {
    const session = signPractice(signs, seededRandom(7));
    expect(signPractice(signs, seededRandom(7))).toEqual(session);
    expect(signPractice(signs, seededRandom(8)).map(({ signId }) => signId)).not.toEqual(
      session.map(({ signId }) => signId),
    );
  });

  it('refuses a package with fewer than four signs, or with a sign twice', () => {
    expect(() => signPractice(signs.slice(0, 3), seededRandom(1))).toThrow(
      'Road sign practice needs at least 4 signs, but the package has 3.',
    );
    expect(() =>
      signPractice([...signs, { id: 'a1', category: 'warning' }], seededRandom(1)),
    ).toThrow('Road sign practice needs signs with different IDs.');
  });
});

describe('the free road signs (SWR-APP-267)', () => {
  const categories = [{ id: 'warning' }, { id: 'prohibitory' }, { id: 'mandatory' }];

  it('TC-APP-225 are the first category of the package', () => {
    expect(freeSignCategory(categories, signs)).toBe('warning');
  });

  it('TC-APP-225 are the first category that has signs, so that the taste is never empty', () => {
    const later = signs.filter(({ category }) => category !== 'warning');
    expect(freeSignCategory(categories, later)).toBe('prohibitory');
  });

  it('TC-APP-225 are none in a package without signs', () => {
    expect(freeSignCategory(categories, [])).toBeUndefined();
    expect(freeSignCategory([], signs)).toBeUndefined();
  });
});
