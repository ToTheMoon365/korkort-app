// Picks the content language version of a content text (D-007).
import type { LocalizedText } from '@teoriproffs/content-schema';

import type { Language } from './languages';

/** A content text, with the language that it is written in. */
export interface ShownText {
  text: string;
  language: Language;
}

/**
 * The text in the given content language. Every release has all four
 * languages (SWR-CMS-013), so Swedish, the original, only stands in should a
 * text lack the language.
 */
export function textIn(text: LocalizedText, language: Language): ShownText {
  const translated = text[language];
  return translated === undefined
    ? { text: text.sv, language: 'sv' }
    : { text: translated, language };
}

/** The name of a test area in the learner's language, or its ID when the package does not know it. */
export function areaNameIn(
  testAreas: readonly { id: string; name: LocalizedText }[],
  id: string,
  language: Language,
): ShownText {
  const area = testAreas.find((candidate) => candidate.id === id);
  return area === undefined ? { text: id, language } : textIn(area.name, language);
}
