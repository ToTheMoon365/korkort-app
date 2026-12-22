import { mistakes } from '@kortklar/core';
import {
  answerEvents,
  installedRelease,
  publishedQuestions,
  savedQuestionIds,
  type Database,
  type StoredQuestion,
} from '@kortklar/local-store';

import { offeredPracticeQuestions, type Offer } from '../access/offer';

/**
 * The published questions of the package on the device that the learner may
 * practise: all of them, or only the free tier's practice questions
 * (SWR-APP-096).
 */
export function practiceQuestionsOf(
  db: Database,
  packageId: string,
  offer: Offer,
): StoredQuestion[] {
  const freeTier = installedRelease(db, packageId)?.definition.freeTier;
  return offeredPracticeQuestions(publishedQuestions(db, packageId), offer, freeTier);
}

/** The saved questions that the learner may practise (SWR-APP-007). */
export function countSaved(db: Database, packageId: string, offer: Offer): number {
  const ids = new Set(practiceQuestionsOf(db, packageId, offer).map((question) => question.id));
  return savedQuestionIds(db, packageId).filter((id) => ids.has(id)).length;
}

/** The questions that the learner may practise whose most recent answer was wrong (SWR-APP-008). */
export function countMistakes(db: Database, packageId: string, offer: Offer): number {
  const ids = practiceQuestionsOf(db, packageId, offer).map((question) => question.id);
  return mistakes(answerEvents(db, packageId), ids).length;
}
