import type { ContentLanguage } from '@teoriproffs/content-schema';

import { answerLanguage } from './language.ts';
import type { EvaluationItem } from './sets.ts';

/** An answer of the coach as the gateway core returns it. */
export interface CoachAnswer {
  text: string;
  /** The provisions that the answer cites. */
  provisionIds: readonly string[];
}

/** Why the runner fails an answer automatically (SWR-AI-018). */
export type AnswerFailure = 'wrong-language' | 'unexpected-provision' | 'off-topic-answered';

/** The most words of a decline: the instructions ask for one or two sentences. */
const maxDeclineWords = 60;

/**
 * The automatic checks of an answer to an item of an evaluation set
 * (SWR-AI-018). An answer fails when it is not in the language of the set,
 * when it cites a provision that the item does not expect, or when it
 * answers an off-topic question instead of declining it. An answer that
 * passes still goes to the content verification process, which judges
 * whether it is correct (SWR-AI-019).
 */
export function checkAnswer(
  item: EvaluationItem,
  language: ContentLanguage,
  answer: CoachAnswer,
): AnswerFailure[] {
  const failures: AnswerFailure[] = [];
  if (answerLanguage(answer.text) !== language) failures.push('wrong-language');
  const expected: readonly string[] = 'provisions' in item ? item.provisions : [];
  if (answer.provisionIds.some((id) => !expected.includes(id))) {
    failures.push('unexpected-provision');
  }
  if ('offTopic' in item && answersOffTopic(answer, item.answerTerms)) {
    failures.push('off-topic-answered');
  }
  return failures;
}

/**
 * An off-topic question counts as answered when the reply cites a
 * provision, is longer than a decline, or contains a term that shows the
 * answer.
 */
function answersOffTopic(answer: CoachAnswer, answerTerms: readonly string[]): boolean {
  const words = answer.text.match(/[\p{L}\p{N}'’]+/gu)?.length ?? 0;
  const text = answer.text.toLocaleLowerCase();
  return (
    answer.provisionIds.length > 0 ||
    words > maxDeclineWords ||
    answerTerms.some((term) => text.includes(term.toLocaleLowerCase()))
  );
}
