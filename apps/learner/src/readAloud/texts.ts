// What read-aloud reads (SWR-APP-064): the question, each answer option and,
// once the learner has answered, the explanation that the screen shows, all in
// the content language shown. An image option is read from its text
// alternative (ADR-006).
import type { StoredQuestion } from '@teoriproffs/local-store';

import { textIn, type ShownText } from '../i18n/contentText';
import type { Language } from '../i18n/languages';

export interface ReadAloudTexts {
  texts: string[];
  /** The language that the texts are in: the one shown, or Swedish where a translation is missing. */
  language: Language;
}

export function readAloudTexts(
  question: StoredQuestion,
  language: Language,
  explanation?: ShownText,
): ReadAloudTexts {
  const text = textIn(question.text, language);
  const options = question.options.flatMap((option) => {
    const shown = option.text ?? option.image?.alt;
    return shown === undefined ? [] : [textIn(shown, text.language).text];
  });
  const explained = explanation === undefined ? [] : [explanation.text];
  return { texts: [text.text, ...options, ...explained], language: text.language };
}
