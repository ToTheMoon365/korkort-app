import { scoreExam, type AssembledExam, type ExamResult } from '@teoriproffs/core';

import { recordAnswer, sessionAnswers } from './answers.ts';
import { installedRelease, storedQuestion } from './content.ts';
import type { Database } from './database.ts';
import { uuidV7 } from './ids.ts';

/** The random bytes that a UUID version 7 needs. */
const idBytes = 10;

const minute = 60_000;

/**
 * An exam simulation as the screens may see it: its questions in order, its
 * time and the learner's answers, but not which questions are scored
 * (SWR-APP-013). Its ID is also the session ID of its answer events.
 */
export interface StoredExam {
  /** A UUID version 7, made on the device. */
  id: string;
  package: string;
  /** The number of the release from which the exam was assembled. */
  release: number;
  /** The questions in the order of the exam. */
  questionIds: string[];
  timeLimitMinutes: number;
  /** The start, in milliseconds since 1970. */
  startedAt: number;
  /** The start plus the time limit: the exam ends then at the latest (SWR-APP-017). */
  endsAt: number;
  /** When the exam was submitted, or undefined while it is in progress. */
  submittedAt: number | undefined;
  /** Whether it is the free exam of the package's free tier (SWR-APP-096). */
  free: boolean;
  /** The option that the learner chose for each answered question, by question ID. */
  answers: Readonly<Partial<Record<string, string>>>;
  /**
   * The questions that the learner has marked to see again, in the order of the
   * exam (SWR-APP-247). Empty once the exam is submitted.
   */
  marked: readonly string[];
}

/** How the learner did in one test area of a submitted exam. */
export interface AreaOutcome {
  testArea: string;
  /** The exam's questions in the test area, scored or not. */
  questions: number;
  correct: number;
}

/** The result of a submitted exam (SWR-APP-020). */
export interface ExamOutcome extends ExamResult {
  /** The test areas of the exam, in the order of their IDs. */
  areas: AreaOutcome[];
}

/** A submitted exam with how it went, for the page of the learner's exams (SWR-APP-241, SWR-APP-242). */
export interface SubmittedExam extends ExamResult {
  id: string;
  /** When it was submitted, in milliseconds since 1970. */
  submittedAt: number;
  /** The time that it took, in milliseconds, at most its time limit. */
  tookMs: number;
  timeLimitMinutes: number;
  /** Whether it is the free exam of the package's free tier (SWR-APP-096). */
  free: boolean;
}

/** How the learner did on a question of a submitted exam (SWR-APP-254). */
export type QuestionOutcome = 'right' | 'wrong' | 'no answer';

/** What the app knows when the learner starts an exam. */
export interface NewExam {
  package: string;
  /** The exam as the core assembled it from the package's questions on the device. */
  assembled: AssembledExam;
  /** The normal time limit of the exam format, or one of its extended limits (SWR-APP-022). */
  timeLimitMinutes: number;
  /**
   * Whether it is the free exam of the package's free tier, which follows the
   * free tier's exam format and holds only its questions (SWR-APP-096). False
   * when left out.
   */
  free?: boolean;
  /**
   * Whether the learner takes the exam without being signed in to an
   * account, so that the sync marks its answers (SWR-APP-097). False when
   * left out.
   */
  withoutAccount?: boolean;
}

/** A question of an exam, with the test area that the result per test area needs. */
interface ExamQuestionRef {
  id: string;
  testArea: string;
}

interface ExamRow {
  id: string;
  package: string;
  release: number;
  questions: string;
  scored: string;
  pass_mark: number;
  time_limit_minutes: number;
  started_at: number;
  submitted_at: number | null;
  without_account: number;
  free: number;
}

/**
 * Stores a new exam, assembled by the core, and returns it. The device holds
 * at most one exam in progress, so the learner submits an exam before the
 * next one starts. The time limit must be one that the package's exam format
 * offers, or for the free exam the free tier's exam format, and the free
 * exam holds only the free tier's exam questions.
 */
export function startExam(
  db: Database,
  exam: NewExam,
  at: { now: number; random: Uint8Array },
): StoredExam {
  const release = installedRelease(db, exam.package);
  if (release === undefined) {
    throw new Error(`The device holds no release of the package ${exam.package}.`);
  }
  const free = exam.free === true;
  const { freeTier } = release.definition;
  if (free && freeTier === undefined) {
    throw new Error(`The release of the package ${exam.package} has no free tier.`);
  }
  const examFormat =
    freeTier !== undefined && free ? freeTier.examFormat : release.definition.examFormat;
  const limits = [examFormat.timeLimitMinutes, ...examFormat.extendedTimeLimitsMinutes];
  if (!limits.includes(exam.timeLimitMinutes)) {
    throw new Error(
      `The exam format of the package ${exam.package} has no time limit of ${String(exam.timeLimitMinutes)} minutes.`,
    );
  }
  if (ongoingExam(db) !== undefined) {
    throw new Error('An exam is already in progress on the device.');
  }
  const freeQuestions = new Set(freeTier?.examQuestions);
  const questions = exam.assembled.paper.questionIds.map((id): ExamQuestionRef => {
    const question = storedQuestion(db, exam.package, id);
    if (question === undefined) {
      throw new Error(`Question ${id} is not in the package ${exam.package} on the device.`);
    }
    if (free && !freeQuestions.has(id)) {
      throw new Error(`Question ${id} is not in the free exam of the package ${exam.package}.`);
    }
    return { id, testArea: question.testArea };
  });
  const id = uuidV7(at.now, at.random);
  db.runSync(
    `INSERT INTO exams
      (id, package, release, questions, scored, pass_mark, time_limit_minutes, started_at, submitted_at,
       without_account, free)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?)`,
    [
      id,
      exam.package,
      release.number,
      JSON.stringify(questions),
      JSON.stringify(exam.assembled.key.scoredIds),
      exam.assembled.key.passMark,
      exam.timeLimitMinutes,
      at.now,
      exam.withoutAccount === true ? 1 : 0,
      free ? 1 : 0,
    ],
  );
  return examFrom(db, rowOf(db, id));
}

/** The exam in progress on the device, if there is one. */
export function ongoingExam(db: Database): StoredExam | undefined {
  const [row] = db.getAllSync<ExamRow>('SELECT * FROM exams WHERE submitted_at IS NULL', []);
  return row === undefined ? undefined : examFrom(db, row);
}

/**
 * The IDs of the package's submitted exams. Their answers are answer events
 * with the exam's ID as their session, so these are the sessions that the
 * readiness estimate counts as exam simulations (SWR-APP-031).
 */
export function submittedExamIds(db: Database, packageId: string): Set<string> {
  const rows = db.getAllSync<{ id: string }>(
    'SELECT id FROM exams WHERE package = ? AND submitted_at IS NOT NULL',
    [packageId],
  );
  return new Set(rows.map((row) => row.id));
}

/** When the package's latest submitted exam was handed in, in milliseconds since 1970, or undefined before the first. */
export function lastSubmission(db: Database, packageId: string): number | undefined {
  const [row] = db.getAllSync<{ at: number | null }>(
    'SELECT max(submitted_at) AS at FROM exams WHERE package = ?',
    [packageId],
  );
  return row?.at ?? undefined;
}

/**
 * The package's submitted exams, the newest first, each with its result and
 * the time that it took (SWR-APP-241, SWR-APP-242). In the pilot they are the
 * exams taken on this device.
 */
export function submittedExams(db: Database, packageId: string): SubmittedExam[] {
  const rows = db.getAllSync<ExamRow & { submitted_at: number }>(
    `SELECT * FROM exams WHERE package = ? AND submitted_at IS NOT NULL
      ORDER BY submitted_at DESC, id DESC`,
    [packageId],
  );
  const correct = new Map<string, Set<string>>();
  for (const answer of db.getAllSync<{ session_id: string; question_id: string }>(
    `SELECT session_id, question_id FROM answer_events WHERE correct = 1 AND session_id IN
      (SELECT id FROM exams WHERE package = ? AND submitted_at IS NOT NULL)`,
    [packageId],
  )) {
    const ids = correct.get(answer.session_id) ?? new Set();
    ids.add(answer.question_id);
    correct.set(answer.session_id, ids);
  }
  return rows.map((row) => ({
    ...resultOf(row, correct.get(row.id) ?? new Set()),
    id: row.id,
    submittedAt: row.submitted_at,
    tookMs: Math.max(0, row.submitted_at - row.started_at),
    timeLimitMinutes: row.time_limit_minutes,
    free: row.free === 1,
  }));
}

/** An exam on the device, in progress or submitted. */
export function storedExam(db: Database, examId: string): StoredExam | undefined {
  const [row] = db.getAllSync<ExamRow>('SELECT * FROM exams WHERE id = ?', [examId]);
  return row === undefined ? undefined : examFrom(db, row);
}

/**
 * Stores the learner's answer to a question of the exam in progress when it
 * is given, so that the exam survives a restart of the app (SWR-APP-018). A
 * later answer to the same question replaces it until the exam is submitted
 * (SWR-APP-019). Nothing here tells whether the answer is correct
 * (SWR-APP-015). The store refuses an answer once the exam's time has run
 * out, so the app submits the exam then.
 */
export function answerExamQuestion(
  db: Database,
  examId: string,
  answer: { questionId: string; answer: string },
  now: number,
): void {
  const row = ongoingRowOf(db, examId);
  if (now >= endOf(row)) throw new Error(`The time of exam ${examId} has run out.`);
  if (!questionsOf(row).some((question) => question.id === answer.questionId)) {
    throw new Error(`Question ${answer.questionId} is not in exam ${examId}.`);
  }
  if (!hasOption(db, row.package, answer.questionId, answer.answer)) {
    throw new Error(`Question ${answer.questionId} has no option ${answer.answer}.`);
  }
  db.runSync(
    `INSERT INTO exam_answers (exam_id, question_id, answer, answered_at) VALUES (?, ?, ?, ?)
      ON CONFLICT (exam_id, question_id) DO UPDATE
      SET answer = excluded.answer, answered_at = excluded.answered_at`,
    [examId, answer.questionId, answer.answer, now],
  );
}

/**
 * Marks a question of the exam in progress to see it again, or takes the mark
 * away, at once, so that the marks survive a restart of the app
 * (SWR-APP-247). A mark changes neither the answer nor the score.
 */
export function markExamQuestion(
  db: Database,
  examId: string,
  mark: { questionId: string; marked: boolean },
): void {
  const row = ongoingRowOf(db, examId);
  if (!questionsOf(row).some((question) => question.id === mark.questionId)) {
    throw new Error(`Question ${mark.questionId} is not in exam ${examId}.`);
  }
  db.runSync(
    mark.marked
      ? 'INSERT OR IGNORE INTO exam_marks (exam_id, question_id) VALUES (?, ?)'
      : 'DELETE FROM exam_marks WHERE exam_id = ? AND question_id = ?',
    [examId, mark.questionId],
  );
}

/**
 * Submits the exam in progress with the answers given so far, and returns it
 * (SWR-APP-017). An exam whose time has run out counts as submitted when the
 * time ran out, also when the app was closed then.
 *
 * Each answer becomes an answer event of the session with the exam's ID, in
 * the order of the exam, so that the mastery estimates and the readiness
 * estimate count it. Whether it is correct comes from the question on the
 * device, as in practice. A question left without an answer gets no event,
 * because the learner chose no option, and it counts as wrong. So does a
 * question that a new release has removed from the device during the exam.
 * The events of an exam started without an account carry that mark, also
 * when the learner signed in before the submission (SWR-APP-097).
 */
export function submitExam(
  db: Database,
  examId: string,
  at: { now: number; randomBytes: (count: number) => Uint8Array },
): StoredExam {
  db.withTransactionSync(() => {
    const row = ongoingRowOf(db, examId);
    const submittedAt = Math.min(at.now, endOf(row));
    recordAnswersInProgress(db, row, { now: submittedAt, randomBytes: at.randomBytes });
    db.runSync('UPDATE exams SET submitted_at = ? WHERE id = ?', [submittedAt, examId]);
    db.runSync('DELETE FROM exam_answers WHERE exam_id = ?', [examId]);
    db.runSync('DELETE FROM exam_marks WHERE exam_id = ?', [examId]);
  });
  return examFrom(db, rowOf(db, examId));
}

/**
 * Ends the exam in progress without a result (SWR-APP-249): the answers given
 * so far become answer events as `submitExam` makes them, and the device
 * forgets the exam, so that they count as answers in practice and the exam is
 * not one of the learner's exams. Its study time so far counts as practice
 * too, so the app ends the span that it counts before it calls this.
 */
export function endExamWithoutResult(
  db: Database,
  examId: string,
  at: { now: number; randomBytes: (count: number) => Uint8Array },
): void {
  db.withTransactionSync(() => {
    const row = ongoingRowOf(db, examId);
    recordAnswersInProgress(db, row, {
      now: Math.min(at.now, endOf(row)),
      randomBytes: at.randomBytes,
    });
    db.runSync(
      "UPDATE study_time SET activity = 'practice' WHERE package = ? AND activity_id = ?",
      [row.package, examId],
    );
    // Its answers and marks in progress go with it.
    db.runSync('DELETE FROM exams WHERE id = ?', [examId]);
  });
}

/** Makes each answer of the exam in progress an answer event of the session with the exam's ID, in the exam's order. */
function recordAnswersInProgress(
  db: Database,
  row: ExamRow,
  at: { now: number; randomBytes: (count: number) => Uint8Array },
): void {
  const answers = answersInProgress(db, row.id);
  for (const { id } of questionsOf(row)) {
    const answer = answers[id];
    if (answer === undefined || !hasOption(db, row.package, id, answer)) continue;
    recordAnswer(
      db,
      {
        package: row.package,
        questionId: id,
        answer,
        sessionId: row.id,
        withoutAccount: row.without_account === 1,
      },
      { now: at.now, random: at.randomBytes(idBytes) },
    );
  }
}

/**
 * The result of a submitted exam, or undefined while it is in progress
 * (SWR-APP-020): pass or fail from the scored questions alone, and the
 * correct answers per test area among all the exam's questions, so that the
 * result does not show which questions were scored (SWR-APP-013).
 */
export function examOutcome(db: Database, examId: string): ExamOutcome | undefined {
  const [row] = db.getAllSync<ExamRow>('SELECT * FROM exams WHERE id = ?', [examId]);
  if (row === undefined || row.submitted_at === null) return undefined;
  const correct = new Set(
    sessionAnswers(db, examId)
      .filter((event) => event.correct)
      .map((event) => event.questionId),
  );

  const areas = new Map<string, AreaOutcome>();
  for (const { id, testArea } of questionsOf(row)) {
    const area = areas.get(testArea) ?? { testArea, questions: 0, correct: 0 };
    area.questions += 1;
    if (correct.has(id)) area.correct += 1;
    areas.set(testArea, area);
  }
  const byId = (a: AreaOutcome, b: AreaOutcome) =>
    a.testArea < b.testArea ? -1 : a.testArea > b.testArea ? 1 : 0;
  return { ...resultOf(row, correct), areas: [...areas.values()].sort(byId) };
}

/**
 * How the learner did on each question of a submitted exam, in the order of
 * the exam (SWR-APP-254), or undefined while it is in progress.
 */
export function questionOutcomes(
  db: Database,
  examId: string,
): Map<string, QuestionOutcome> | undefined {
  const [row] = db.getAllSync<ExamRow>('SELECT * FROM exams WHERE id = ?', [examId]);
  if (row === undefined || row.submitted_at === null) return undefined;
  const answers = new Map(
    sessionAnswers(db, examId).map((event) => [event.questionId, event.correct]),
  );
  return new Map(
    questionsOf(row).map(({ id }): [string, QuestionOutcome] => {
      const correct = answers.get(id);
      return [id, correct === undefined ? 'no answer' : correct ? 'right' : 'wrong'];
    }),
  );
}

/** Pass or fail and the correct scored answers, from the questions answered right. */
function resultOf(row: ExamRow, correct: ReadonlySet<string>): ExamResult {
  const scoredIds = JSON.parse(row.scored) as string[];
  return scoreExam({ scoredIds, passMark: row.pass_mark }, (id) => correct.has(id));
}

function rowOf(db: Database, examId: string): ExamRow {
  const [row] = db.getAllSync<ExamRow>('SELECT * FROM exams WHERE id = ?', [examId]);
  if (row === undefined) throw new Error(`There is no exam ${examId} on the device.`);
  return row;
}

function ongoingRowOf(db: Database, examId: string): ExamRow {
  const row = rowOf(db, examId);
  if (row.submitted_at !== null) throw new Error(`Exam ${examId} has been submitted.`);
  return row;
}

function endOf(row: ExamRow): number {
  return row.started_at + row.time_limit_minutes * minute;
}

function questionsOf(row: ExamRow): ExamQuestionRef[] {
  return JSON.parse(row.questions) as ExamQuestionRef[];
}

function hasOption(db: Database, packageId: string, questionId: string, optionId: string): boolean {
  const question = storedQuestion(db, packageId, questionId);
  return question?.options.some((option) => option.id === optionId) === true;
}

function answersInProgress(db: Database, examId: string): Partial<Record<string, string>> {
  const rows = db.getAllSync<{ question_id: string; answer: string }>(
    'SELECT question_id, answer FROM exam_answers WHERE exam_id = ?',
    [examId],
  );
  return Object.fromEntries(rows.map((row) => [row.question_id, row.answer]));
}

/** The questions marked in the exam in progress, in the order of the exam. */
function marksInProgress(db: Database, row: ExamRow): string[] {
  const marks = new Set(
    db
      .getAllSync<{ question_id: string }>('SELECT question_id FROM exam_marks WHERE exam_id = ?', [
        row.id,
      ])
      .map((mark) => mark.question_id),
  );
  return questionsOf(row)
    .map((question) => question.id)
    .filter((id) => marks.has(id));
}

/** The answers of a submitted exam, which its answer events hold. */
function submittedAnswers(db: Database, examId: string): Partial<Record<string, string>> {
  return Object.fromEntries(
    sessionAnswers(db, examId).map((event) => [event.questionId, event.answer]),
  );
}

function examFrom(db: Database, row: ExamRow): StoredExam {
  return {
    id: row.id,
    package: row.package,
    release: row.release,
    questionIds: questionsOf(row).map((question) => question.id),
    timeLimitMinutes: row.time_limit_minutes,
    startedAt: row.started_at,
    endsAt: endOf(row),
    submittedAt: row.submitted_at ?? undefined,
    free: row.free === 1,
    answers:
      row.submitted_at === null ? answersInProgress(db, row.id) : submittedAnswers(db, row.id),
    marked: row.submitted_at === null ? marksInProgress(db, row) : [],
  };
}
