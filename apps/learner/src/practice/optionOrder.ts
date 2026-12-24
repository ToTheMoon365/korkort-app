// The order of the answer options (SWR-APP-298): a new one each time that a
// question comes up, so that the learner has to know the right answer and not
// where it stood. Everything that shows or reads a question takes it from
// here, so the read-aloud follows the order on the screen.
import { optionsInTurn, type AnswerEvent } from '@teoriproffs/core';
import {
  answerEvents,
  storedQuestion,
  type Database,
  type StoredExam,
  type StoredQuestion,
} from '@teoriproffs/local-store';

/** How many times the learner has answered each question, which is the turn of its options now. */
export function turnsOf(events: readonly AnswerEvent[]): Map<string, number> {
  const turns = new Map<string, number>();
  for (const { questionId } of events) turns.set(questionId, (turns.get(questionId) ?? 0) + 1);
  return turns;
}

/** The question on the device with its options in the order of the turn. */
export function questionInTurn(
  db: Database,
  packageId: string,
  id: string,
  turn: number,
): StoredQuestion | undefined {
  const question = storedQuestion(db, packageId, id);
  if (question === undefined) return undefined;
  return { ...question, options: optionsInTurn(id, question.options, turn) };
}

/**
 * The questions of an exam by ID, undefined when the device no longer has
 * one. Their turns are those of the exam's start, so its options stand in the
 * same order during the exam, after a restart of the app and in the review.
 */
export function examQuestionsInTurn(
  db: Database,
  exam: Pick<StoredExam, 'package' | 'questionIds' | 'startedAt'>,
): Map<string, StoredQuestion | undefined> {
  const before = answerEvents(db, exam.package).filter(
    (event) => event.answeredAt < exam.startedAt,
  );
  const turns = turnsOf(before);
  return new Map(
    exam.questionIds.map((id) => [id, questionInTurn(db, exam.package, id, turns.get(id) ?? 0)]),
  );
}
