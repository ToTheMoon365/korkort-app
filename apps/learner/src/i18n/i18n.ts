// The i18next instance that translates the interface texts (tools landscape,
// section 4.5). The texts of each language live in texts/<language>.json, and
// `pnpm check:texts` fails the build when one of them lacks a text or a plural
// form (SWR-APP-059). Plural forms follow the language's plural rules through
// `Intl.PluralRules`, which Hermes provides.
import i18next, { type i18n as I18n, type Resource } from 'i18next';
import { initReactI18next } from 'react-i18next';

import { defaultLanguage, type Language } from './languages';
import { numbersInTexts } from './numbers';
import ar from './texts/ar.json';
import en from './texts/en.json';
import so from './texts/so.json';
import sv from './texts/sv.json';

const texts: Record<Language, object> = { sv, en, ar, so };

const resources: Resource = Object.fromEntries(
  Object.entries(texts).map(([language, translation]) => [language, { translation }]),
);

/**
 * Creates the translator for the given interface language. Tests may pass
 * their own texts.
 */
export function createI18n(language: Language, ownTexts: Resource = resources): I18n {
  const instance = i18next.createInstance();
  void instance
    .use(initReactI18next)
    .use(numbersInTexts)
    .init({
      resources: ownTexts,
      lng: language,
      // The build check keeps every language complete. Should a text still be
      // missing, Swedish is better than showing the key.
      fallbackLng: defaultLanguage,
      // The texts are bundled, so the translator is ready at once and the first
      // frame already shows the right language.
      initAsync: false,
      // React escapes the texts itself.
      interpolation: { escapeValue: false, alwaysFormat: true },
    });
  return instance;
}
