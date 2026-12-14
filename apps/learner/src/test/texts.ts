// Reads what a rendered screen shows, so that tests can check that every
// text is in the expected language.
import { expect } from '@jest/globals';
import { screen } from '@testing-library/react-native';

import { ownNames, type Language } from '../i18n/languages';
import ar from '../i18n/texts/ar.json';
import en from '../i18n/texts/en.json';
import so from '../i18n/texts/so.json';
import sv from '../i18n/texts/sv.json';

const texts: Record<Language, object> = { sv, en, ar, so };

function values(node: unknown): string[] {
  if (typeof node === 'string') return [node];
  if (typeof node === 'object' && node !== null) return Object.values(node).flatMap(values);
  return [];
}

/** Every text of the language, with the names that are never translated. */
function textsOf(language: Language): Set<string> {
  return new Set([...values(texts[language]), ...Object.values(ownNames), 'Kortklar']);
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Whether a shown text is one of the language's texts, also with values in
 * its placeholders, such as "Svara på 150 frågor till" for "Svara på
 * {{count}} frågor till".
 */
function isTextOf(language: Language): (text: string) => boolean {
  const all = textsOf(language);
  const patterns = [...all]
    .filter((text) => text.includes('{{'))
    .map(
      (text) =>
        new RegExp(
          `^${text
            .split(/\{\{\w+\}\}/)
            .map(escapeRegExp)
            .join('.+')}$`,
          's',
        ),
    );
  return (text) => all.has(text) || patterns.some((pattern) => pattern.test(text));
}

/** The content of every text element on the screen. */
function shownTexts(): string[] {
  return screen.queryAllByText(/./).map((element) => values(element.props.children).join(''));
}

/** Expects that the screen shows text, and every text in the language. */
export function expectEveryTextIn(language: Language) {
  const allowed = isTextOf(language);
  const shown = shownTexts();
  expect(shown.length).toBeGreaterThan(0);
  expect(shown.filter((text) => !allowed(text))).toEqual([]);
}
