import {
  installedRelease,
  publishedQuestions,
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
