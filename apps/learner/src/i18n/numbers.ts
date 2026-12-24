import type { FormatterModule } from 'i18next';

import { defaultLanguage, isLanguage, type Language } from './languages';

/**
 * The locale in which each interface language writes a number. Arabic keeps
 * the digits that the rest of its texts have.
 */
const numberLocales = {
  sv: 'sv-SE',
  en: 'en-GB',
  ar: 'ar-u-nu-latn',
  so: 'so-SO',
} as const satisfies Record<Language, string>;

/** A whole number with its thousands apart, as the language writes it: 2 140 in Swedish and 2,140 in English. */
export function writtenNumber(value: number, language: Language): string {
  return value < 1000 ? String(value) : value.toLocaleString(numberLocales[language]);
}

/** Writes every number that a text gets, so that no text needs to say it. */
export const numbersInTexts: FormatterModule = {
  type: 'formatter',
  init: () => undefined,
  add: () => undefined,
  addCached: () => undefined,
  format: (value: unknown, _format, language) =>
    typeof value === 'number' && Number.isInteger(value)
      ? writtenNumber(value, isLanguage(language) ? language : defaultLanguage)
      : (value as string),
};
