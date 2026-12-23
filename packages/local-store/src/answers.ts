import type { AnswerEvent } from '@teoriproffs/core';

import { installedRelease, storedQuestion } from './content.ts';
import type { Database } from './database.ts';
import { uuidV7 } from './ids.ts';

/** An answer as the store keeps it: an event that never changes (SWR-APP-077). */
export interface StoredAnswer extends AnswerEvent {
  /** A UUID version 7, made on the device. */
  id: string;
  package: string;
  /** The version of the question that the learner answered. */
  questionVersion: number;
  /** The number of the content release that held that version. */
  release: number;
  /** The ID of the option that the learner chose. */
  answer: string;
}

/** What the app knows when the learner answers. */
export interface NewAnswer {
  package: string;
  questionId: string;
  /** The ID of the option that the learner chose. */
  answer: string;
  sessionId: string;
  /**
   * Whether the learner gave the answer without being signed in to an
   * account, so that the sync marks it (SWR-APP-097). False when left out.
   */
  withoutAccount?: boolean;
}

/** An answer event as its row in the store holds it. */
export interface AnswerRow {
  id: string;
  package: string;
  question_id: string;
  question_version: number;
  release: number;
  answer: string;
  correct: number;
  session_id: string;
  answered_at: number;
  without_account: number;
}

/**
 * Stores the learner's answer as an event and returns it (SWR-APP-077). The
 * app shows the feedback from the returned event, so the event is stored
 * before the feedback appears. Whether the answer is correct comes from the
 * question on the device, and the event keeps the question's version and the
 * release, so that a later change of the question cannot change what the
 * answer meant.
 *
 * Each answer is later than the previous answer on the device, by at least a
 * millisecond, so the answers keep their order also when two come in the same
 * millisecond or the device's clock goes back. The core takes the most recent
 * answer to a question from this order.
 */
export function recordAnswer(
  db: Database,
  answer: NewAnswer,
  at: { now: number; random: Uint8Array },
): StoredAnswer {
  const release = installedRelease(db, answer.package);
  const question = storedQuestion(db, answer.package, answer.questionId);
  if (release === undefined || question === undefined) {
    throw new Error(
      `Question ${answer.questionId} is not in the package ${answer.package} on the device.`,
    );
  }
  const option = question.options.find((candidate) => candidate.id === answer.answer);
  if (option === undefined) {
    throw new Error(`Question ${answer.questionId} has no option ${answer.answer}.`);
  }
  const answeredAt = Math.max(at.now, latestAnswerTime(db) + 1);
  const event: StoredAnswer = {
    id: uuidV7(answeredAt, at.random),
    package: answer.package,
    questionId: question.id,
    questionVersion: question.version,
    release: release.number,
    answer: option.id,
    correct: option.correct,
    sessionId: answer.sessionId,
    answeredAt,
  };
  db.runSync(
    `INSERT INTO answer_events
      (id, package, question_id, question_version, release, answer, correct, session_id, answered_at,
       without_account)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      event.id,
      event.package,
      event.questionId,
      event.questionVersion,
      event.release,
      event.answer,
      event.correct ? 1 : 0,
      event.sessionId,
      event.answeredAt,
      answer.withoutAccount === true ? 1 : 0,
    ],
  );
  return event;
}

/**
 * The time of the latest answer given on this device, or -1 when there is
 * none. Answers that a sync brought from other devices do not count, so a
 * device whose clock runs ahead never moves the times on this one.
 */
function latestAnswerTime(db: Database): number {
  const [row] = db.getAllSync<{ latest: number | null }>(
    `SELECT MAX(answered_at) AS latest FROM answer_events
     WHERE id NOT IN (SELECT id FROM synced_events WHERE origin = 'other device')`,
    [],
  );
  return row?.latest ?? -1;
}

/** Every answer in the package, oldest first, for the core's estimates. */
export function answerEvents(db: Database, packageId: string): StoredAnswer[] {
  return db
    .getAllSync<AnswerRow>(
      'SELECT * FROM answer_events WHERE package = ? ORDER BY answered_at, id',
      [packageId],
    )
    .map(answerFrom);
}

/** The answers of one session, oldest first, such as those of a submitted exam. */
export function sessionAnswers(db: Database, sessionId: string): StoredAnswer[] {
  return db
    .getAllSync<AnswerRow>(
      'SELECT * FROM answer_events WHERE session_id = ? ORDER BY answered_at, id',
      [sessionId],
    )
    .map(answerFrom);
}

/** The answer event that a row of the store holds. */
export function answerFrom(row: AnswerRow): StoredAnswer {
  return {
    id: row.id,
    package: row.package,
    questionId: row.question_id,
    questionVersion: row.question_version,
    release: row.release,
    answer: row.answer,
    correct: row.correct === 1,
    sessionId: row.session_id,
    answeredAt: row.answered_at,
  };
}
