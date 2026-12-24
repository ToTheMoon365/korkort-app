import type { ContentRelease, Question, Released } from '@teoriproffs/content-schema';

import type { CoachQuestion } from './protocol.ts';

/** The longest question text that the gateway accepts, in characters (SWR-AI-001). */
export const maxQuestionLength = 500;

/** Why a coach question fails the check. */
export type QuestionProblem =
  /** The gateway has no such release of the package. */
  | 'unknown-release'
  /** The release does not contain the practice question. */
  | 'unknown-question'
  /** The package or the question has no text in the stated language. */
  | 'unknown-language'
  /** The question text is empty. */
  | 'empty'
  /** The question text has more than 500 characters. */
  | 'too-long';

export type QuestionCheck =
  | { ok: true; release: ContentRelease; question: Released<Question> }
  | { ok: false; problem: QuestionProblem };

/**
 * Checks a coach question against the content release that the app states
 * (SWR-AI-001). The question must be about a practice question that the
 * release publishes, in a content language of the package, with at most 500
 * characters. The caller looks the release up by package and number and
 * passes undefined when it has none.
 *
 * Characters are counted as Unicode code points, so an emoji counts as one
 * character, as the learner sees it.
 */
export function checkCoachQuestion(
  release: ContentRelease | undefined,
  coachQuestion: CoachQuestion,
): QuestionCheck {
  if (release?.package.id !== coachQuestion.packageId || release.number !== coachQuestion.release) {
    return { ok: false, problem: 'unknown-release' };
  }
  const question = release.questions.find(({ id }) => id === coachQuestion.questionId);
  if (question === undefined) return { ok: false, problem: 'unknown-question' };
  const { language } = coachQuestion;
  if (
    !release.package.contentLanguages.includes(language) ||
    question.text[language] === undefined
  ) {
    return { ok: false, problem: 'unknown-language' };
  }
  if (coachQuestion.text.trim() === '') return { ok: false, problem: 'empty' };
  if (Array.from(coachQuestion.text).length > maxQuestionLength) {
    return { ok: false, problem: 'too-long' };
  }
  return { ok: true, release, question };
}
