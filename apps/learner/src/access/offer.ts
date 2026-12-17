// What the app offers the learner in the package (SWR-APP-096, D-134): the
// whole package with access to it, only its free tier without an account or
// without an entitlement, or nothing. In the pilot the free tier comes from
// the release on the device (SWR-APP-112), so it works without a connection
// from the first start, and the app asks the API for nothing before the
// sign-in.
import type { FreeTier } from '@kortklar/content-schema';

import { mayStudy, type Access } from './access';

/**
 * What the learner may study in the package now:
 *
 * - `everything`: the whole package, with an entitlement that holds, or in a
 *   build without the API (D-116);
 * - `free tier`: only the free tier's practice questions and its free exam,
 *   when nobody is signed in, or when the account has no entitlement to the
 *   package (SWR-APP-095, SWR-APP-096);
 * - `nothing`: while the app checks, when the store holds another account's
 *   study, or when the package has no free tier.
 */
export type Offer = 'everything' | 'free tier' | 'nothing';

/** What the learner may study in a package, from their access and whether its release has a free tier. */
export function offerOf(access: Access, freeTier: FreeTier | undefined): Offer {
  if (mayStudy(access)) return 'everything';
  if ((access === 'signed out' || access === 'none') && freeTier !== undefined) return 'free tier';
  return 'nothing';
}

/**
 * The questions that the learner may practise: all the package's questions,
 * or only the free tier's practice questions (SWR-APP-096). The free tier's
 * exam questions stay for its exam.
 */
export function offeredPracticeQuestions<Question extends { id: string }>(
  questions: readonly Question[],
  offer: Offer,
  freeTier: FreeTier | undefined,
): Question[] {
  if (offer === 'everything') return [...questions];
  if (offer === 'nothing' || freeTier === undefined) return [];
  const free = new Set(freeTier.practiceQuestions);
  return questions.filter((question) => free.has(question.id));
}

/** The questions of the free exam, from which the core assembles it in its own order (SWR-APP-096). */
export function freeExamQuestions<Question extends { id: string }>(
  questions: readonly Question[],
  freeTier: FreeTier,
): Question[] {
  const free = new Set(freeTier.examQuestions);
  return questions.filter((question) => free.has(question.id));
}
