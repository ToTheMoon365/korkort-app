// Reads what a rendered screen shows, so that tests can check that every
// text is in the expected language.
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
export function textsOf(language: Language): Set<string> {
  return new Set([...values(texts[language]), ...Object.values(ownNames), 'Teoriproffs']);
}

/**
 * Whether a shown text is a text of the language, as it is or with the
 * values of its placeholders filled in, such as 60 moment, ett i taget.
 */
export function isTextOf(language: Language): (text: string) => boolean {
  const all = textsOf(language);
  const escaped = (part: string) => part.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&');
  const templates = [...all]
    .filter((text) => text.includes('{{'))
    .map(
      (text) =>
        new RegExp(
          `^${text
            .split(/\{\{[^}]+\}\}/u)
            .map(escaped)
            .join('.+')}$`,
          'u',
        ),
    );
  return (text) => all.has(text) || templates.some((template) => template.test(text));
}

/** The content of every text element on the screen. */
export function shownTexts(): string[] {
  return screen.queryAllByText(/./).map((element) => values(element.props.children).join(''));
}
