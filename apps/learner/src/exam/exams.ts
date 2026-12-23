// What the learner's exams say on Prov (S33) and in their results (S14), from
// what the store keeps (D-184): the exams that count for this learner, the
// minutes that one took, the exams over and under the fold of Dina prov, and
// the missed questions that are left to practise.
import type { AnswerEvent } from '@kortklar/core';
import {
  answerEvents,
  questionOutcomes,
  submittedExams,
  type Database,
  type QuestionOutcome,
  type SubmittedExam,
} from '@kortklar/local-store';

import type { Offer } from '../access/offer';
import { practiceQuestionsOf } from '../practice/offeredQuestions';

/**
 * The exams that Prov lists and compares, the newest first: the whole exams
 * of a learner with access, and the free exams of one without, whose formats
 * differ.
 */
export function examsOf(db: Database, packageId: string, free: boolean): SubmittedExam[] {
  return submittedExams(db, packageId).filter((exam) => exam.free === free);
}

/** The minutes that an exam took, in whole minutes: at least 1, and at most its time limit. */
export function examMinutes({
  tookMs,
  timeLimitMinutes,
}: Pick<SubmittedExam, 'tookMs' | 'timeLimitMinutes'>): number {
  return Math.min(timeLimitMinutes, Math.max(1, Math.round(tookMs / 60_000)));
}

/** How many exams Dina prov shows without a fold, and how many stand over the fold from the next one on. */
const withoutFold = 4;
const overFold = 3;

/**
 * Dina prov as it folds (SWR-APP-242): up to four exams show whole, and from
 * the fifth on the three newest, with the earlier ones under the fold, so that
 * a learner who takes many exams does not scroll past all of them.
 */
export function foldExams<Exam>(exams: readonly Exam[]): { shown: Exam[]; folded: Exam[] } {
  const over = exams.length <= withoutFold ? exams.length : overFold;
  return { shown: exams.slice(0, over), folded: exams.slice(over) };
}

/** The questions that the learner missed in an exam, answered wrong or not at all, in the exam's order. */
export function missedQuestions(outcomes: ReadonlyMap<string, QuestionOutcome>): string[] {
  return [...outcomes].filter(([, outcome]) => outcome !== 'right').map(([id]) => id);
}

/**
 * The missed questions of an exam that are left to practise (SWR-APP-245):
 * those that the learner has not answered since the submission and may
 * practise. An answer in practice, a step of Din plan or a later exam takes a
 * question off the list, whether it was right or not: a wrong one is in Dina
 * fel.
 *
 * @param exam The exam's ID, which its own answers carry as their session, and its submission time.
 * @param offered The IDs of the questions that the learner may practise.
 */
export function leftToPractise(
  missed: readonly string[],
  exam: { id: string; submittedAt: number },
  events: readonly AnswerEvent[],
  offered: ReadonlySet<string>,
): string[] {
  const since = new Set(
    events
      .filter((event) => event.sessionId !== exam.id && event.answeredAt >= exam.submittedAt)
      .map((event) => event.questionId),
  );
  return missed.filter((id) => offered.has(id) && !since.has(id));
}

/** The missed questions of a submitted exam that are left to practise, from the store. */
export function readLeftToPractise(
  db: Database,
  exam: { id: string; package: string; submittedAt: number },
  offer: Offer,
): string[] {
  const outcomes = questionOutcomes(db, exam.id);
  if (outcomes === undefined) return [];
  return leftToPractise(
    missedQuestions(outcomes),
    exam,
    answerEvents(db, exam.package),
    new Set(practiceQuestionsOf(db, exam.package, offer).map((question) => question.id)),
  );
}
