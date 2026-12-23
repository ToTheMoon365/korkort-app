import { mistakes, type AnswerEvent } from '@teoriproffs/core';
import {
  answerEvents,
  installedRelease,
  publishedQuestions,
  questionOutcomes,
  savedQuestionIds,
  submittedExams,
  type Database,
  type StoredQuestion,
} from '@teoriproffs/local-store';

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

/**
 * The questions that the learner may answer again: those that they may
 * practise, and in the free version also those of the free exams that they
 * have handed in, so that they can practise what they missed in it, saved or
 * should repeat (SWR-APP-264). Until then the free exam keeps its questions.
 */
export function openQuestionsOf(db: Database, packageId: string, offer: Offer): StoredQuestion[] {
  const offered = practiceQuestionsOf(db, packageId, offer);
  if (offer !== 'free tier') return offered;
  const open = new Set(offered.map((question) => question.id));
  for (const exam of submittedExams(db, packageId)) {
    if (exam.free) for (const id of questionOutcomes(db, exam.id)?.keys() ?? []) open.add(id);
  }
  return publishedQuestions(db, packageId).filter((question) => open.has(question.id));
}

/** How many of the questions the learner has answered, in practice or in an exam. */
export function countAnswered(
  questions: readonly { id: string }[],
  events: readonly AnswerEvent[],
): number {
  const answered = new Set(events.map((event) => event.questionId));
  return questions.filter((question) => answered.has(question.id)).length;
}

/** The saved questions that the learner may practise (SWR-APP-007). */
export function countSaved(db: Database, packageId: string, offer: Offer): number {
  const ids = new Set(openQuestionsOf(db, packageId, offer).map((question) => question.id));
  return savedQuestionIds(db, packageId).filter((id) => ids.has(id)).length;
}

/** The questions that the learner may practise whose most recent answer was wrong (SWR-APP-008). */
export function countMistakes(db: Database, packageId: string, offer: Offer): number {
  const ids = openQuestionsOf(db, packageId, offer).map((question) => question.id);
  return mistakes(answerEvents(db, packageId), ids).length;
}
