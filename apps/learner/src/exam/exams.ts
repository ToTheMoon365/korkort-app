// What the learner's exams say on Prov (S33) and in their results (S14), from
// what the store keeps (D-184): the exams that count for this learner, the
// minutes that one took, the rows over and under the fold of a list, the
// gain since the exam before and the missed questions that are left to
// practise.
import type { AnswerEvent } from '@teoriproffs/core';
import {
  answerEvents,
  questionOutcomes,
  submittedExams,
  type AreaOutcome,
  type Database,
  type QuestionOutcome,
  type SubmittedExam,
} from '@teoriproffs/local-store';

import type { Offer } from '../access/offer';
import { openQuestionsOf } from '../practice/offeredQuestions';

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

/** How many rows a list shows without a fold, and how many stand over the fold from the next one on. */
const withoutFold = 4;
const overFold = 3;

/**
 * A list of Prov as it folds: Dina prov (SWR-APP-242) and the moments behind
 * an exam's mistakes (SWR-APP-253). Up to four rows show whole, and from the
 * fifth on the first three, with the rest under the fold, so that the learner
 * does not scroll past a list that grows. A fold under three of four rows
 * would only take the place of the fourth.
 */
export function foldList<Row>(rows: readonly Row[]): { shown: Row[]; folded: Row[] } {
  const over = rows.length <= withoutFold ? rows.length : overFold;
  return { shown: rows.slice(0, over), folded: rows.slice(over) };
}

/**
 * How many more scored questions the learner had right in an exam than in the
 * one before it (SWR-APP-252): 0 without an exam before it, when it has no
 * more, and when the two scored different numbers of questions.
 *
 * @param exams The learner's exams, the newest first, as `examsOf` gives them.
 */
export function gainOf(
  exams: readonly Pick<SubmittedExam, 'id' | 'scored' | 'correctScored'>[],
  examId: string,
): number {
  const place = exams.findIndex((exam) => exam.id === examId);
  const exam = exams[place];
  const before = exams[place + 1];
  if (exam === undefined || exam.scored !== before?.scored) return 0;
  return Math.max(0, exam.correctScored - before.correctScored);
}

/** A test area's share of right answers in an exam, from 0 to 1. */
export function areaShare({ questions, correct }: AreaOutcome): number {
  return questions === 0 ? 0 : correct / questions;
}

/** The test areas of an exam with the weakest first, and those with the same share in the order of the package. */
export function weakestFirst(
  areas: readonly AreaOutcome[],
  packageOrder: readonly string[],
): AreaOutcome[] {
  const place = ({ testArea }: AreaOutcome) => {
    const index = packageOrder.indexOf(testArea);
    return index === -1 ? packageOrder.length : index;
  };
  return [...areas].sort((a, b) => {
    const share = areaShare(a) - areaShare(b);
    return share === 0 ? place(a) - place(b) : share;
  });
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
    new Set(openQuestionsOf(db, exam.package, offer).map((question) => question.id)),
  );
}
