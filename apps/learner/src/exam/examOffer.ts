import type { ExamQuestion } from '@teoriproffs/core';
import { publishedQuestions, type Database, type InstalledRelease } from '@teoriproffs/local-store';

import { freeExamQuestions, type Offer } from '../access/offer';

/** The exam that the learner can start: the whole one, or the free exam of the package's free tier (SWR-APP-096). */
export interface ExamOffer {
  free: boolean;
  format: InstalledRelease['definition']['examFormat'];
}

/** The exam of a learner with this offer, whose numbers Prov, its start and Övning show. */
export function examOfferOf(release: InstalledRelease, offer: Offer): ExamOffer {
  const freeTier = offer === 'free tier' ? release.definition.freeTier : undefined;
  return {
    free: freeTier !== undefined,
    format: freeTier?.examFormat ?? release.definition.examFormat,
  };
}

/** The questions on the device that the exam is assembled from. */
export function examQuestionsOf(
  db: Database,
  release: InstalledRelease,
  { free }: ExamOffer,
): ExamQuestion[] {
  const all = publishedQuestions(db, release.package);
  const { freeTier } = release.definition;
  return free && freeTier !== undefined ? freeExamQuestions(all, freeTier) : all;
}

/** The time limits that the learner chooses between: the normal one first, then the extended ones (SWR-APP-022). */
export function timeLimitsOf({ format }: ExamOffer): number[] {
  return [format.timeLimitMinutes, ...format.extendedTimeLimitsMinutes];
}
