// What holds now in the rows of the settings (S24, SWR-APP-316), in words.
import type { TFunction } from 'i18next';

import { dayAndMonth, daysBetween, localDay, shortDayAndMonth } from '../dates';
import { testDayOf } from '../home/home';
import type { Language } from '../i18n/languages';
import { lastDays } from '../purchase/accessPeriods';
import { lastDayWords } from '../purchase/wayWords';

/** The most letters that the line of a row has room for on a phone. */
const longestLine = 36;

/**
 * How long Hela vägen lasts (SWR-APP-107), or, in the free version, that its
 * purchase waits or where the learner sees what it opens.
 */
export function wayLine(
  t: TFunction,
  language: Language,
  { lastDay, waits, today }: { lastDay: string | undefined; waits: boolean; today: string },
): string {
  if (lastDay === undefined) return t(waits ? 'settings.way.waits' : 'settings.way.opens');
  const left = daysBetween(today, lastDay);
  if (left <= 0) return t('settings.way.today');
  if (left > lastDays) return t('settings.way.until', { date: lastDayWords(lastDay, language) });
  const line = t('settings.way.left', { count: left, date: dayAndMonth(lastDay, language) });
  // A long month, such as december, stands in its short form.
  return line.length <= longestLine
    ? line
    : t('settings.way.left', { count: left, date: shortDayAndMonth(lastDay, language) });
}

/** The planned test day against today, such as "5 februari, om 42 dagar" (SWR-APP-049). */
export function testLine(t: TFunction, language: Language, test: string, today: string): string {
  const day = testDayOf(test, localDay(today));
  if (day.kind === 'none') return t('settings.test.none');
  const date = dayAndMonth(test, language);
  switch (day.kind) {
    case 'days':
      return t('settings.test.in', { count: day.days, day: date });
    case 'today':
      return t('settings.test.today', { day: date });
    case 'passed':
      return t('settings.test.passed', { day: date });
  }
}
