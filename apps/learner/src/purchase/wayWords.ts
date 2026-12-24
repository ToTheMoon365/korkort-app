// The words of Hela vägen that the learner's name and days decide.
import type { TFunction } from 'i18next';

import type { LockedFunction } from '../access/locks';
import { writtenDate } from '../dates';
import type { Language } from '../i18n/languages';

import type { Reach } from './accessPeriods';

/** The longest name that still leaves the title on one line. */
const longestName = 12;

/** The learner's name, or undefined when they have given none, or one that is too long for a title. */
function nameInTitle(name: string): string | undefined {
  const own = name.trim();
  return own === '' || Array.from(own).length > longestName ? undefined : own;
}

/**
 * The title of the page, such as "Elins väg till godkänt", or "Din väg till
 * godkänt" without a name that fits. Swedish gives a name that ends in s, x or
 * z no s, and has no form for a name in other letters than its own.
 */
export function wayTitle(t: TFunction, name: string, language: Language): string {
  const own = nameInTitle(name);
  if (own === undefined) return t('purchase.way');
  if (language === 'sv' && !/[A-Za-zÀ-ɏ]$/u.test(own)) return t('purchase.way');
  return t(/[sxz]$/iu.test(own) ? 'purchase.wayOfS' : 'purchase.wayOf', { name: own });
}

/** The title once a purchase has opened the road, or added time to it (S49, SWR-APP-312), with a name that fits. */
export function openedTitle(t: TFunction, name: string, more: boolean): string {
  const own = nameInTitle(name);
  if (own === undefined) return t(more ? 'purchase.more.done' : 'purchase.opened.title');
  return t(more ? 'purchase.more.doneOf' : 'purchase.opened.titleOf', { name: own });
}

/** The word of the button that goes on with what the lock stopped, such as "Fortsätt öva" (SWR-APP-312). */
export function goOnWord(t: TFunction, target: LockedFunction | undefined): string {
  switch (target?.pathname) {
    case '/practice':
      return t('purchase.goOn.practice');
    case '/exam':
      return t('purchase.goOn.exam');
    case '/book':
    case '/book/lesson':
    case '/book/check':
      return t('purchase.goOn.book');
    case '/signs':
    case '/signs/practice':
    case '/signs/group':
      return t('purchase.goOn.signs');
    case '/coach':
      return t('purchase.goOn.coach');
    case '/progress':
      return t('purchase.goOn.progress');
    case undefined:
      return t('purchase.goOn.home');
  }
}

/** The last day of an access, such as 30 september 2027, which no line breaks in the middle of. */
export function lastDayWords(day: string, language: Language): string {
  return writtenDate(day, language).replaceAll(' ', '\u00a0');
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
