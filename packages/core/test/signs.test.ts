import { describe, expect, it } from 'vitest';

import { freeSignCategory, type PracticeSign } from '../src/index.ts';

/** Signs in three categories: 5 warning signs, 2 prohibitory signs and 1 mandatory sign. */
const signs: PracticeSign[] = [
  ...['a1', 'a2', 'a3', 'a4', 'a5'].map((id) => ({ id, category: 'warning' })),
  ...['c1', 'c2'].map((id) => ({ id, category: 'prohibitory' })),
  { id: 'd1', category: 'mandatory' },
];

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
