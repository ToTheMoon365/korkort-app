// What the review of a submitted exam shows (S15, SWR-APP-021, SWR-APP-254):
// every question in the order of the exam with the learner's answer, those
// that they missed, and how each stands on the corrected answer sheet (C18).
import type { Provision } from '@teoriproffs/content-schema';
import {
  examOutcome,
  installedRelease,
  sessionAnswers,
  storedExam,
  type Database,
  type StoredAnswer,
  type StoredQuestion,
} from '@teoriproffs/local-store';

import { examQuestionsInTurn } from '../practice/optionOrder';

/** A question of the exam with the learner's answer. */
export interface ReviewItem {
  id: string;
  /** Its number in the exam, from 1. */
  number: number;
  /** The question, or undefined when the release on the device no longer has it. */
  question: StoredQuestion | undefined;
  /** The answer, or undefined when the learner left the question without one. */
  answer: StoredAnswer | undefined;
}

export interface ExamReview {
  examId: string;
  package: string;
  /** When the learner submitted the exam, in milliseconds since 1970. */
  submittedAt: number;
  /** Every question, in the order of the exam. */
  items: ReviewItem[];
  /** The questions answered wrong or not at all. */
  missed: ReviewItem[];
  /** How many of the questions do not count towards the result, which the exam does not say which they are. */
  notScored: number;
  /** The wording of the provisions in the release on the device. */
  provisions: readonly Provision[];
}

/** The review of an exam, or undefined when the device has no submitted exam with the ID. */
export function readReview(db: Database, examId: string): ExamReview | undefined {
  const exam = storedExam(db, examId);
  const outcome = examOutcome(db, examId);
  if (exam?.submittedAt === undefined || outcome === undefined) return undefined;
  const answers = new Map(sessionAnswers(db, examId).map((event) => [event.questionId, event]));
  const questions = examQuestionsInTurn(db, exam);
  const items = exam.questionIds.map((id, index) => ({
    id,
    number: index + 1,
    question: questions.get(id),
    answer: answers.get(id),
  }));
  return {
    examId,
    package: exam.package,
    submittedAt: exam.submittedAt,
    items,
    missed: items.filter((item) => standing(item) !== 'right'),
    notScored: items.length - outcome.scored,
    provisions: installedRelease(db, exam.package)?.provisions ?? [],
  };
}

/** How a question stands on the corrected answer sheet: right, wrong or without an answer. */
export function standing({ answer }: Pick<ReviewItem, 'answer'>): 'right' | 'wrong' | 'none' {
  if (answer === undefined) return 'none';
  return answer.correct ? 'right' : 'wrong';
}
