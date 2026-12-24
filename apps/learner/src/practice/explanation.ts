import type { StoredQuestion } from '@teoriproffs/local-store';

import { textIn, type ShownText } from '../i18n/contentText';
import type { Language } from '../i18n/languages';

/**
 * The word with which the explanation of a right option may begin, in each
 * content language: Rätt, Correct, صحيح and Sax.
 */
const verdict = /^(?:Rätt|Correct|صحيح|Sax)\.\s+/u;

/**
 * The explanation of an answered question in the content language shown: that
 * of the option that the learner chose (SWR-APP-009), or of the right option
 * when they left a question of an exam without an answer (SWR-APP-021). They
 * have then not been right, so the explanation goes without the word that says
 * so.
 */
export function explanationOf(
  question: StoredQuestion,
  answer: string | undefined,
  language: Language,
): ShownText | undefined {
  const option = question.options.find((candidate) =>
    answer === undefined ? candidate.correct : candidate.id === answer,
  );
  if (option?.explanation === undefined) return undefined;
  const shown = textIn(option.explanation, language);
  return answer === undefined ? { ...shown, text: shown.text.replace(verdict, '') } : shown;
}
