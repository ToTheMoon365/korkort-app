// The words of the head of Hela vägen that the learner's name and days decide.
import type { TFunction } from 'i18next';

import type { Language } from '../i18n/languages';

import type { Reach } from './accessPeriods';

/** The longest name that still leaves the title on one line. */
const longestName = 12;

/**
 * The title of the page, such as "Elins väg till godkänt", or "Din väg till
 * godkänt" without a name that fits. Swedish gives a name that ends in s, x or
 * z no s, and has no form for a name in other letters than its own.
 */
export function wayTitle(t: TFunction, name: string, language: Language): string {
  const own = name.trim();
  if (own === '' || Array.from(own).length > longestName) return t('purchase.way');
  if (language === 'sv' && !/[A-Za-zÀ-ɏ]$/u.test(own)) return t('purchase.way');
  return t(/[sxz]$/iu.test(own) ? 'purchase.wayOfS' : 'purchase.wayOf', { name: own });
}

/** How far the learner's access lasts against the test day, in a sentence (SWR-APP-313). */
export function accessReach(t: TFunction, reach: Reach): string {
  switch (reach.kind) {
    case 'noTest':
      return t('purchase.openNoTest');
    case 'lasts':
      return reach.days === 0
        ? t('purchase.onTest')
        : t('purchase.afterTest', { count: reach.days });
    case 'ends':
      return t('purchase.beforeTest', { count: reach.days });
  }
}
