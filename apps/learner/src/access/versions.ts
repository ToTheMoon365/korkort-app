// What the free version and premium hold, in numbers (SWR-APP-263), for the
// popups that explain a lock (C52), the popup of the free version (C53) and
// Premium (S28). The numbers come from the release on the device, so they
// never promise more than it has.
import { freeMoments, freeSignCategory } from '@teoriproffs/core';
import {
  publishedMoments,
  publishedQuestions,
  publishedRoadSigns,
  type Database,
  type InstalledRelease,
} from '@teoriproffs/local-store';

import { freeQuestions, paidQuestions } from '../coach/limits';

/** How much of one thing the free version holds, and premium. */
export interface Held {
  free: number;
  premium: number;
}

export interface Versions {
  /** The questions to practise. */
  practice: Held;
  /** The questions of the exam. */
  exam: Held;
  /** The moments of Teorikunskap. */
  moment: Held;
  /** The road signs. */
  signs: Held;
  /** The questions that the likely score rests on, those of the free exam too. */
  score: Held;
  /** The coach's questions a day, for a learner with an account. */
  coach: Held;
}

/** What the two versions of the package hold. A package without a free tier has nothing free to practise. */
export function versionsOf(
  db: Database,
  { package: packageId, definition }: InstalledRelease,
): Versions {
  const { freeTier, examFormat, roadSignCategories } = definition;
  const moments = publishedMoments(db, packageId);
  const signs = publishedRoadSigns(db, packageId);
  const questions = publishedQuestions(db, packageId).length;
  const freePractice = freeTier?.practiceQuestions.length ?? 0;
  const freeCategory =
    freeTier === undefined ? undefined : freeSignCategory(roadSignCategories, signs);
  return {
    practice: { free: freePractice, premium: questions },
    exam: { free: freeTier?.examFormat.questions ?? 0, premium: examFormat.questions },
    moment: { free: freeMoments(moments).size, premium: moments.length },
    signs: {
      free: signs.filter((sign) => sign.category === freeCategory).length,
      premium: signs.length,
    },
    // The free exam never asks the questions that are free to practise.
    score: { free: freePractice + (freeTier?.examQuestions.length ?? 0), premium: questions },
    coach: { free: freeQuestions, premium: paidQuestions },
  };
}
