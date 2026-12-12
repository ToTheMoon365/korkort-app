// What read-aloud reads (SWR-APP-064): the question, each answer option and,
// once the learner has answered, the explanation of the chosen option, all
// in the content language shown. An image option is read from its text
// alternative (ADR-006).
import type { StoredQuestion } from '@kortklar/local-store';

import { textIn } from '../i18n/contentText';
import type { Language } from '../i18n/languages';

export interface ReadAloudTexts {
  texts: string[];
  /** The language that the texts are in: the one shown, or Swedish where a translation is missing. */
  language: Language;
}

export function readAloudTexts(
  question: StoredQuestion,
  language: Language,
  answered?: string,
): ReadAloudTexts {
  const text = textIn(question.text, language);
  const options = question.options.flatMap((option) => {
    const shown = option.text ?? option.image?.alt;
    return shown === undefined ? [] : [textIn(shown, text.language).text];
  });
  const chosen = question.options.find((option) => option.id === answered);
  const explanation =
    chosen?.explanation === undefined ? [] : [textIn(chosen.explanation, text.language).text];
  return { texts: [text.text, ...options, ...explanation], language: text.language };
}
