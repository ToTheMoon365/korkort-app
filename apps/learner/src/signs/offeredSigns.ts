import { freeSignCategory } from '@teoriproffs/core';

import type { Offer } from '../access/offer';

/** A sign category of the package, as its release names it. */
interface Category {
  id: string;
}

/**
 * The road signs that the learner may study: all the package's signs, or in
 * the free version only those of its first category, such as the warning
 * signs (SWR-APP-267).
 */
export function offeredSigns<Sign extends { id: string; category: string }>(
  signs: readonly Sign[],
  categories: readonly Category[],
  offer: Offer,
): Sign[] {
  if (offer === 'everything') return [...signs];
  if (offer === 'nothing') return [];
  const free = freeSignCategory(categories, signs);
  return signs.filter((sign) => sign.category === free);
}
