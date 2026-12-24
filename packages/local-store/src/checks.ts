import { installedRelease, lessonOf } from './content.ts';
import type { Database } from './database.ts';
import { uuidV7 } from './ids.ts';

/**
 * An answer of a moment's check, as the store keeps it: an event that never
 * changes, apart from the answer events of the questions, so that the
 * estimates never count it (SWR-APP-178, SWR-APP-179).
 */
export interface StoredCheckAnswer {
  /** A UUID version 7, made on the device. */
  id: string;
  package: string;
  moment: string;
  lesson: string;
  /** The version of the lesson whose check the learner answered. */
  lessonVersion: number;
  /** The number of the content release that held that version. */
  release: number;
  /** The ID of the question in the lesson's check. */
  question: string;
  /** The ID of the option that the learner chose. */
  answer: string;
  correct: boolean;
  /** The ID of the check, the same for each answer of one check. */
  checkId: string;
  /** How many questions the check has. */
  checkSize: number;
  answeredAt: number;
}

/** What the app knows when the learner answers a question of a check. */
export interface NewCheckAnswer {
  package: string;
  moment: string;
  question: string;
  /** The ID of the option that the learner chose. */
  answer: string;
  checkId: string;
  /** Whether the learner answered without being signed in to an account. False when left out. */
  withoutAccount?: boolean;
}

interface CheckAnswerRow {
  id: string;
  package: string;
  moment: string;
  lesson: string;
  lesson_version: number;
  release: number;
  question: string;
  answer: string;
  correct: number;
  check_id: string;
  check_size: number;
  answered_at: number;
}

/**
 * Stores the learner's answer to a question of a moment's check as an event
 * and returns it (SWR-APP-178). The app shows the feedback from the returned
 * event, so the event is stored before the feedback appears (SWR-APP-161).
 * Whether the answer is right comes from the lesson on the device, and the
 * event keeps the lesson's version and the release.
 */
export function recordCheckAnswer(
  db: Database,
  answer: NewCheckAnswer,
  at: { now: number; random: Uint8Array },
): StoredCheckAnswer {
  const release = installedRelease(db, answer.package);
  const lesson = lessonOf(db, answer.package, answer.moment);
  const question = lesson?.check.find((candidate) => candidate.id === answer.question);
  if (release === undefined || lesson === undefined || question === undefined) {
    throw new Error(
      `The check of ${answer.moment} has no question ${answer.question} in the package ${answer.package} on the device.`,
    );
  }
  const option = question.options.find((candidate) => candidate.id === answer.answer);
  if (option === undefined) {
    throw new Error(`Question ${answer.question} of the check has no option ${answer.answer}.`);
  }
  const answeredAt = Math.max(at.now, latestCheckAnswerTime(db) + 1);
  const event: StoredCheckAnswer = {
    id: uuidV7(answeredAt, at.random),
    package: answer.package,
    moment: answer.moment,
    lesson: lesson.id,
    lessonVersion: lesson.version,
    release: release.number,
    question: question.id,
    answer: option.id,
    correct: option.correct,
    checkId: answer.checkId,
    checkSize: lesson.check.length,
    answeredAt,
  };
  db.runSync(
    `INSERT INTO check_answers
      (id, package, moment, lesson, lesson_version, release, question, answer, correct, check_id,
       check_size, answered_at, without_account)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      event.id,
      event.package,
      event.moment,
      event.lesson,
      event.lessonVersion,
      event.release,
      event.question,
      event.answer,
      event.correct ? 1 : 0,
      event.checkId,
      event.checkSize,
      event.answeredAt,
      answer.withoutAccount === true ? 1 : 0,
    ],
  );
  return event;
}

/** The time of the latest check answer on the device, or -1 when there is none. */
function latestCheckAnswerTime(db: Database): number {
  const [row] = db.getAllSync<{ latest: number | null }>(
    'SELECT MAX(answered_at) AS latest FROM check_answers',
    [],
  );
  return row?.latest ?? -1;
}

/** How many checks of the moment the learner has begun, which is the turn of its options now (SWR-APP-298). */
export function checksBegun(db: Database, packageId: string, moment: string): number {
  const [row] = db.getAllSync<{ checks: number }>(
    'SELECT COUNT(DISTINCT check_id) AS checks FROM check_answers WHERE package = ? AND moment = ?',
    [packageId, moment],
  );
  return row?.checks ?? 0;
}

/**
 * The answers of the latest whole check of each moment in the package, by
 * the moment's ID, in the order they were given. A check that the learner
 * left before its last question does not count, so it never sets the
 * moment's state (SWR-APP-163).
 */
export function latestChecks(db: Database, packageId: string): Map<string, StoredCheckAnswer[]> {
  const rows = db.getAllSync<CheckAnswerRow>(
    'SELECT * FROM check_answers WHERE package = ? ORDER BY answered_at',
    [packageId],
  );
  const checks = new Map<string, StoredCheckAnswer[]>();
  for (const row of rows) {
    const answers = checks.get(row.check_id) ?? [];
    answers.push(checkAnswerOf(row));
    checks.set(row.check_id, answers);
  }
  const latest = new Map<string, StoredCheckAnswer[]>();
  for (const answers of checks.values()) {
    const [first] = answers;
    if (first === undefined) continue;
    const answered = new Set(answers.map((answer) => answer.question));
    if (answered.size < first.checkSize) continue;
    // The checks come in the order of their first answers, so a later whole check replaces an earlier one.
    latest.set(first.moment, answers);
  }
  return latest;
}

function checkAnswerOf(row: CheckAnswerRow): StoredCheckAnswer {
  return {
    id: row.id,
    package: row.package,
    moment: row.moment,
    lesson: row.lesson,
    lessonVersion: row.lesson_version,
    release: row.release,
    question: row.question,
    answer: row.answer,
    correct: row.correct === 1,
    checkId: row.check_id,
    checkSize: row.check_size,
    answeredAt: row.answered_at,
  };
}
