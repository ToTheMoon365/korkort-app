import { buildRelease, type ContentRelease } from '@teoriproffs/content-schema';
import { assembleExam, seededRandom, type AssembledExam } from '@teoriproffs/core';
import { loadTestPackage } from '@teoriproffs/test-package';
import { afterEach, describe, expect, it } from 'vitest';

import {
  addStudyTime,
  answerEvents,
  answerExamQuestion,
  endExamWithoutResult,
  examOutcome,
  installRelease,
  markExamQuestion,
  migrate,
  ongoingExam,
  publishedQuestions,
  questionOutcomes,
  recordAnswer,
  schemaVersion,
  sessionAnswers,
  startExam,
  storedExam,
  studiedActivities,
  submitExam,
  lastSubmission,
  submittedExamIds,
  submittedExams,
  type Database,
  type StoredExam,
} from '../src/index.ts';

import { memoryDatabase } from './sqlite.ts';

const testPackage = loadTestPackage();
/** 12 questions, 4 from each of 3 test areas, 10 scored, a pass mark of 8 and 10 minutes, or 15 or 18. */
const format = testPackage.definition.examFormat;

/** A release of the test package, numbered as given. */
function testRelease(number = 1): ContentRelease {
  const { release, problems } = buildRelease(
    {
      definition: testPackage.definition,
      items: [
        ...testPackage.questions,
        ...testPackage.roadSigns,
        ...testPackage.theorySections,
        ...testPackage.moments,
      ],
      provisions: testPackage.provisions,
      coursePlan: testPackage.coursePlan,
    },
    { builtAt: '2026-12-10T10:00:00.000Z' },
  );
  expect(problems).toEqual([]);
  return { ...release, number };
}

const databases: (Database & { close(): void })[] = [];

afterEach(() => {
  for (const db of databases.splice(0)) db.close();
});

/** A new store with the release of the test package. */
function newStore(): Database {
  const db = memoryDatabase();
  databases.push(db);
  migrate(db);
  installRelease(db, testRelease(), '2026-12-10T11:00:00.000Z');
  return db;
}

const minute = 60_000;
const start = Date.UTC(2026, 11, 10, 18);
const random = new Uint8Array(10).fill(7);
let bytes = 0;

/** Different random bytes at each call, as expo-crypto gives. */
function randomBytes(count: number): Uint8Array {
  bytes += 1;
  return new Uint8Array(count).fill(bytes % 256);
}

function assembled(db: Database, seed = 1): AssembledExam {
  return assembleExam(publishedQuestions(db, 'test'), format, seededRandom(seed));
}

function begin(db: Database, exam = assembled(db), timeLimitMinutes = format.timeLimitMinutes) {
  return startExam(
    db,
    { package: 'test', assembled: exam, timeLimitMinutes },
    { now: start, random: randomBytes(10) },
  );
}

/** The correct option and a wrong option of a question in the test package. */
function optionsOf(questionId: string): { right: string; wrong: string } {
  const options =
    testPackage.questions.find((question) => question.id === questionId)?.options ?? [];
  const right = options.find((option) => option.correct)?.id;
  const wrong = options.find((option) => !option.correct)?.id;
  if (right === undefined || wrong === undefined)
    throw new Error(`The test package has no question ${questionId}.`);
  return { right, wrong };
}

/** The exam's question at the position, counted from 0. */
function questionAt(exam: StoredExam, index: number): string {
  const id = exam.questionIds[index];
  if (id === undefined) throw new Error(`The exam has no question ${String(index + 1)}.`);
  return id;
}

/** Answers the questions at the positions, the first 10 seconds after the start and each next 10 seconds later. */
function answer(db: Database, exam: StoredExam, positions: number[], choice: 'right' | 'wrong') {
  for (const index of positions) {
    const questionId = questionAt(exam, index);
    answerExamQuestion(
      db,
      exam.id,
      { questionId, answer: optionsOf(questionId)[choice] },
      start + (index + 1) * 10_000,
    );
  }
}

describe('an exam in progress (SWR-APP-018, SWR-APP-019)', () => {
  it('TC-APP-015 keeps each answer of an exam in progress at once, so that the exam continues after a restart', () => {
    const db = newStore();
    const exam = begin(db);
    expect(exam).toMatchObject({
      package: 'test',
      release: 1,
      timeLimitMinutes: 10,
      startedAt: start,
      endsAt: start + 10 * minute,
      submittedAt: undefined,
      answers: {},
      marked: [],
    });
    expect(exam.questionIds).toHaveLength(12);

    answer(db, exam, [0, 1, 2, 3, 4], 'wrong');

    // The app opens the store again at its next start.
    migrate(db);
    const continued = ongoingExam(db);
    expect(continued).toEqual({
      ...exam,
      answers: Object.fromEntries(
        exam.questionIds.slice(0, 5).map((id) => [id, optionsOf(id).wrong]),
      ),
    });
    // The answers become answer events only when the exam is submitted.
    expect(answerEvents(db, 'test')).toEqual([]);
  });

  it('replaces an answer until submission, and tells neither which answers are correct nor which questions are scored (SWR-APP-013, SWR-APP-015)', () => {
    const db = newStore();
    const exam = begin(db);
    const second = questionAt(exam, 1);
    answerExamQuestion(db, exam.id, { questionId: second, answer: optionsOf(second).wrong }, start);
    answerExamQuestion(
      db,
      exam.id,
      { questionId: second, answer: optionsOf(second).right },
      start + minute,
    );

    const shown = storedExam(db, exam.id);
    expect(shown?.answers).toEqual({ [second]: optionsOf(second).right });
    expect(Object.keys(shown ?? {}).sort()).toEqual([
      'answers',
      'endsAt',
      'free',
      'id',
      'marked',
      'package',
      'questionIds',
      'release',
      'startedAt',
      'submittedAt',
      'timeLimitMinutes',
    ]);
  });

  it('refuses an answer after the time limit, to a question outside the exam, or with an option that the question lacks', () => {
    const db = newStore();
    const exam = begin(db);
    const first = questionAt(exam, 0);
    const outside = publishedQuestions(db, 'test').find(
      (question) => !exam.questionIds.includes(question.id),
    );

    expect(() => {
      answerExamQuestion(db, exam.id, { questionId: first, answer: 'a' }, exam.endsAt);
    }).toThrow(`The time of exam ${exam.id} has run out.`);
    expect(() => {
      answerExamQuestion(db, exam.id, { questionId: outside?.id ?? '', answer: 'a' }, start);
    }).toThrow(/is not in exam/);
    expect(() => {
      answerExamQuestion(db, exam.id, { questionId: first, answer: 'z' }, start);
    }).toThrow(`Question ${first} has no option z.`);
    expect(() => {
      answerExamQuestion(db, 'missing', { questionId: first, answer: 'a' }, start);
    }).toThrow('There is no exam missing on the device.');
    expect(storedExam(db, exam.id)?.answers).toEqual({});
  });

  it('keeps one exam in progress on the device, and starts the next after submission', () => {
    const db = newStore();
    const exam = begin(db);
    expect(() => begin(db)).toThrow('An exam is already in progress on the device.');
    expect(() => {
      db.runSync(
        `INSERT INTO exams (id, package, release, questions, scored, pass_mark, time_limit_minutes, started_at)
          VALUES ('second', 'test', 1, '[]', '[]', 8, 10, 0)`,
        [],
      );
    }).toThrow(/UNIQUE constraint failed/);

    submitExam(db, exam.id, { now: start + minute, randomBytes });
    expect(ongoingExam(db)).toBeUndefined();
    const next = begin(db, assembled(db, 2));
    expect(ongoingExam(db)?.id).toBe(next.id);
  });

  it('offers the normal and the extended time limits of the format and no other (SWR-APP-022)', () => {
    const db = newStore();
    expect(format.extendedTimeLimitsMinutes).toEqual([15, 18]);
    for (const limit of [10, 15, 18]) {
      const exam = begin(db, assembled(db), limit);
      expect(exam.endsAt).toBe(start + limit * minute);
      submitExam(db, exam.id, { now: start, randomBytes });
    }
    expect(() => begin(db, assembled(db), 12)).toThrow(
      'The exam format of the package test has no time limit of 12 minutes.',
    );
    expect(() =>
      startExam(
        db,
        { package: 'other', assembled: assembled(db), timeLimitMinutes: 10 },
        { now: start, random },
      ),
    ).toThrow('The device holds no release of the package other.');
  });
});

describe('submission (SWR-APP-017)', () => {
  it('TC-APP-014 submits with the answers given so far, when the time ran out, also when the app was closed then', () => {
    const db = newStore();
    const exam = begin(db);
    answer(db, exam, [0, 1, 2], 'right');

    // The app opens an hour later and submits the exam whose time ran out.
    const submitted = submitExam(db, exam.id, { now: start + 60 * minute, randomBytes });

    expect(submitted.submittedAt).toBe(exam.endsAt);
    expect(submitted.answers).toEqual(
      Object.fromEntries(exam.questionIds.slice(0, 3).map((id) => [id, optionsOf(id).right])),
    );
    const events = answerEvents(db, 'test');
    expect(events.map((event) => [event.questionId, event.sessionId, event.correct])).toEqual(
      exam.questionIds.slice(0, 3).map((id) => [id, exam.id, true]),
    );
    expect(events.map((event) => event.answeredAt)).toEqual([
      exam.endsAt,
      exam.endsAt + 1,
      exam.endsAt + 2,
    ]);
    expect(ongoingExam(db)).toBeUndefined();
    expect(db.getAllSync('SELECT * FROM exam_answers', [])).toEqual([]);
  });

  it('submits an exam at the time of submission when time is left, and refuses a second submission or a later answer', () => {
    const db = newStore();
    const exam = begin(db);
    answer(db, exam, [0], 'wrong');
    const submitted = submitExam(db, exam.id, { now: start + 4 * minute, randomBytes });
    expect(submitted.submittedAt).toBe(start + 4 * minute);

    expect(() => submitExam(db, exam.id, { now: start + 5 * minute, randomBytes })).toThrow(
      `Exam ${exam.id} has been submitted.`,
    );
    const first = questionAt(exam, 0);
    expect(() => {
      answerExamQuestion(
        db,
        exam.id,
        { questionId: first, answer: optionsOf(first).right },
        start + 5 * minute,
      );
    }).toThrow(`Exam ${exam.id} has been submitted.`);
    expect(answerEvents(db, 'test')).toEqual([
      expect.objectContaining({ questionId: first, correct: false }),
    ]);
  });

  it('keeps the answers of a submitted exam apart from the answers in practice', () => {
    const db = newStore();
    const practised = recordAnswer(
      db,
      {
        package: 'test',
        questionId: 'test-q-1-01',
        answer: optionsOf('test-q-1-01').right,
        sessionId: 'practice',
      },
      { now: start - minute, random },
    );
    const exam = begin(db);
    answer(db, exam, [0, 1], 'wrong');
    submitExam(db, exam.id, { now: start + 2 * minute, randomBytes });

    const examAnswers = sessionAnswers(db, exam.id);
    expect(examAnswers.map((event) => [event.questionId, event.sessionId, event.correct])).toEqual(
      exam.questionIds.slice(0, 2).map((id) => [id, exam.id, false]),
    );
    expect(sessionAnswers(db, 'practice')).toEqual([practised]);
    expect(answerEvents(db, 'test')).toEqual([practised, ...examAnswers]);
  });

  it('lists the submitted exams of the package as the sessions of exam simulations (SWR-APP-031)', () => {
    const db = newStore();
    const first = begin(db);
    expect(lastSubmission(db, 'test')).toBeUndefined();
    submitExam(db, first.id, { now: start + minute, randomBytes });
    const second = begin(db, assembled(db, 2));
    expect(submittedExamIds(db, 'test')).toEqual(new Set([first.id]));
    // The exam in progress is not handed in yet.
    expect(lastSubmission(db, 'test')).toBe(start + minute);

    submitExam(db, second.id, { now: start + 2 * minute, randomBytes });
    expect(submittedExamIds(db, 'test')).toEqual(new Set([first.id, second.id]));
    expect(submittedExamIds(db, 'other')).toEqual(new Set());
    expect(lastSubmission(db, 'test')).toBe(start + 2 * minute);
    expect(lastSubmission(db, 'other')).toBeUndefined();
  });

  it('counts a question that a new release removed during the exam as unanswered', () => {
    const db = newStore();
    const exam = begin(db);
    answer(db, exam, [0, 1], 'right');
    const removed = questionAt(exam, 0);
    const release = testRelease(2);
    installRelease(
      db,
      { ...release, questions: release.questions.filter((question) => question.id !== removed) },
      '2026-12-10T18:05:00.000Z',
    );

    submitExam(db, exam.id, { now: start + 6 * minute, randomBytes });
    expect(answerEvents(db, 'test').map((event) => [event.questionId, event.release])).toEqual([
      [questionAt(exam, 1), 2],
    ]);
  });
});

describe('the result (SWR-APP-020)', () => {
  it('passes or fails from the scored questions alone, and counts the correct answers per test area among all the questions', () => {
    const db = newStore();
    const paper = assembled(db, 3);
    const exam = begin(db, paper);
    const scored = new Set(paper.key.scoredIds);
    const positions = exam.questionIds.map((_, index) => index);
    const firstScored = positions.find((index) => scored.has(questionAt(exam, index))) ?? -1;
    const firstUnscored = positions.find((index) => !scored.has(questionAt(exam, index))) ?? -1;

    // Everything right, except a wrong scored answer and an unscored question left open.
    answer(
      db,
      exam,
      positions.filter((index) => index !== firstScored && index !== firstUnscored),
      'right',
    );
    answer(db, exam, [firstScored], 'wrong');
    expect(examOutcome(db, exam.id)).toBeUndefined();
    submitExam(db, exam.id, { now: start + 9 * minute, randomBytes });

    const areaOf = (index: number) =>
      testPackage.questions.find((question) => question.id === questionAt(exam, index))?.testArea;
    const missed = [areaOf(firstScored), areaOf(firstUnscored)];
    expect(examOutcome(db, exam.id)).toEqual({
      scored: 10,
      correctScored: 9,
      passMark: 8,
      passed: true,
      areas: ['area-1', 'area-2', 'area-3'].map((testArea) => ({
        testArea,
        questions: 4,
        correct: 4 - missed.filter((area) => area === testArea).length,
      })),
    });
  });

  it('fails an exam below the pass mark, with the questions left unanswered counted as wrong', () => {
    const db = newStore();
    const paper = assembled(db, 4);
    const exam = begin(db, paper);
    const scored = exam.questionIds
      .map((id, index) => ({ id, index }))
      .filter(({ id }) => paper.key.scoredIds.includes(id));
    answer(
      db,
      exam,
      scored.slice(0, 7).map(({ index }) => index),
      'right',
    );
    submitExam(db, exam.id, { now: exam.endsAt, randomBytes });

    expect(examOutcome(db, exam.id)).toMatchObject({
      scored: 10,
      correctScored: 7,
      passMark: 8,
      passed: false,
    });
    expect(answerEvents(db, 'test')).toHaveLength(7);
  });
});

describe('the marks on questions (SWR-APP-247)', () => {
  it('TC-APP-203 keeps the marks through a restart in the order of the exam, takes one away, and forgets them at the submission', () => {
    const db = newStore();
    const exam = begin(db);
    const [first, second, third] = [0, 1, 2].map((index) => questionAt(exam, index)) as [
      string,
      string,
      string,
    ];
    markExamQuestion(db, exam.id, { questionId: third, marked: true });
    markExamQuestion(db, exam.id, { questionId: first, marked: true });
    markExamQuestion(db, exam.id, { questionId: first, marked: true });

    // The app opens the store again at its next start.
    migrate(db);
    expect(ongoingExam(db)?.marked).toEqual([first, third]);
    markExamQuestion(db, exam.id, { questionId: first, marked: false });
    markExamQuestion(db, exam.id, { questionId: second, marked: false });
    expect(storedExam(db, exam.id)?.marked).toEqual([third]);
    expect(storedExam(db, exam.id)?.answers).toEqual({});

    answer(db, exam, [0, 1, 2], 'right');
    const submitted = submitExam(db, exam.id, { now: start + minute, randomBytes });
    expect(submitted.marked).toEqual([]);
    expect(db.getAllSync('SELECT * FROM exam_marks', [])).toEqual([]);
    expect(answerEvents(db, 'test')).toHaveLength(3);
  });

  it('refuses a mark on a question outside the exam, and on a submitted exam', () => {
    const db = newStore();
    const exam = begin(db);
    const outside = publishedQuestions(db, 'test').find(
      (question) => !exam.questionIds.includes(question.id),
    );
    expect(() => {
      markExamQuestion(db, exam.id, { questionId: outside?.id ?? '', marked: true });
    }).toThrow(/is not in exam/);
    submitExam(db, exam.id, { now: start + minute, randomBytes });
    expect(() => {
      markExamQuestion(db, exam.id, { questionId: questionAt(exam, 0), marked: true });
    }).toThrow(`Exam ${exam.id} has been submitted.`);
  });
});

describe('the end of an exam without a result (SWR-APP-249)', () => {
  it('TC-APP-205 keeps the answers as practice, and leaves no exam behind', () => {
    const db = newStore();
    const exam = begin(db);
    answer(db, exam, [0, 1], 'right');
    answer(db, exam, [2], 'wrong');
    markExamQuestion(db, exam.id, { questionId: questionAt(exam, 4), marked: true });
    addStudyTime(db, {
      package: 'test',
      activityId: exam.id,
      activity: 'exam',
      day: '2026-12-10',
      from: start,
      to: start + 2 * minute,
      questions: 3,
    });

    endExamWithoutResult(db, exam.id, { now: start + 2 * minute, randomBytes });

    expect(ongoingExam(db)).toBeUndefined();
    expect(storedExam(db, exam.id)).toBeUndefined();
    expect(submittedExamIds(db, 'test')).toEqual(new Set());
    expect(submittedExams(db, 'test')).toEqual([]);
    expect(db.getAllSync('SELECT * FROM exam_answers', [])).toEqual([]);
    expect(db.getAllSync('SELECT * FROM exam_marks', [])).toEqual([]);
    expect(answerEvents(db, 'test').map((event) => [event.questionId, event.correct])).toEqual([
      [questionAt(exam, 0), true],
      [questionAt(exam, 1), true],
      [questionAt(exam, 2), false],
    ]);
    // Its study time counts as practice, so that Din plan shows no exam done.
    expect(studiedActivities(db, 'test', '2026-12-10')).toEqual([
      {
        activityId: exam.id,
        activity: 'practice',
        day: '2026-12-10',
        minutes: 2,
        questions: 3,
      },
    ]);
    // The next exam can start.
    expect(begin(db, assembled(db, 2)).submittedAt).toBeUndefined();
  });

  it('refuses to end an exam that has been submitted', () => {
    const db = newStore();
    const exam = begin(db);
    submitExam(db, exam.id, { now: start + minute, randomBytes });
    expect(() => {
      endExamWithoutResult(db, exam.id, { now: start + 2 * minute, randomBytes });
    }).toThrow(`Exam ${exam.id} has been submitted.`);
  });
});

describe('the exams of the learner (SWR-APP-241, SWR-APP-242, SWR-APP-254)', () => {
  it('lists the submitted exams, the newest first, with the result and the time that each took', () => {
    const db = newStore();
    const paper = assembled(db);
    const first = begin(db, paper);
    const scored = first.questionIds.flatMap((id, index) =>
      paper.key.scoredIds.includes(id) ? [index] : [],
    );
    answer(db, first, scored.slice(0, 5), 'right');
    answer(db, first, scored.slice(5), 'wrong');
    submitExam(db, first.id, { now: start + 7 * minute, randomBytes });
    // An exam whose time ran out took the whole time.
    const second = startExam(
      db,
      { package: 'test', assembled: assembled(db, 2), timeLimitMinutes: 15 },
      { now: start + 60 * minute, random: randomBytes(10) },
    );
    submitExam(db, second.id, { now: start + 200 * minute, randomBytes });
    // An exam in progress is not in the list.
    startExam(
      db,
      { package: 'test', assembled: assembled(db, 3), timeLimitMinutes: 10 },
      { now: start + 300 * minute, random: randomBytes(10) },
    );

    expect(submittedExams(db, 'test')).toEqual([
      {
        id: second.id,
        submittedAt: start + 75 * minute,
        tookMs: 15 * minute,
        timeLimitMinutes: 15,
        free: false,
        scored: 10,
        correctScored: 0,
        passMark: 8,
        passed: false,
      },
      {
        id: first.id,
        submittedAt: start + 7 * minute,
        tookMs: 7 * minute,
        timeLimitMinutes: 10,
        free: false,
        scored: 10,
        correctScored: 5,
        passMark: 8,
        passed: false,
      },
    ]);
    expect(submittedExams(db, 'other')).toEqual([]);
  });

  it('tells how the learner did on each question of a submitted exam, in its order', () => {
    const db = newStore();
    const exam = begin(db);
    answer(db, exam, [0, 3], 'right');
    answer(db, exam, [1], 'wrong');
    expect(questionOutcomes(db, exam.id)).toBeUndefined();
    submitExam(db, exam.id, { now: start + 5 * minute, randomBytes });

    const outcomes = questionOutcomes(db, exam.id) ?? new Map();
    expect([...outcomes.keys()]).toEqual(exam.questionIds);
    expect([...outcomes.values()].slice(0, 5)).toEqual([
      'right',
      'wrong',
      'no answer',
      'right',
      'no answer',
    ]);
  });
});

describe('the schema of the exams', () => {
  it('upgrades a store of version 1 without losing its answers', () => {
    const db = newStore();
    const event = recordAnswer(
      db,
      { package: 'test', questionId: 'test-q-1-01', answer: 'a', sessionId: 's' },
      { now: start, random },
    );
    // Takes the store back to version 1, as an earlier app left it.
    db.execSync(`
      DROP TABLE situations;
      DROP TABLE ended_access;
      DROP TABLE purchases;
      DROP TABLE sign_answers;
      DROP TABLE exam_marks;
      DROP TABLE coach_exchanges;
      DROP TABLE study_time;
      DROP TABLE check_answers;
      DROP TABLE lessons;
      DROP TABLE moments;
      DROP TABLE refused_events;
      ALTER TABLE answer_events DROP COLUMN without_account;
      DROP TABLE app_use;
      DROP TABLE surveys;
      DROP TABLE entitlements;
      DROP TABLE sync_state;
      DROP TABLE synced_events;
      DROP TABLE outbox;
      DROP TABLE saved_questions;
      DROP TABLE exam_answers;
      DROP TABLE exams;
      DROP INDEX answer_events_by_session;
      PRAGMA user_version = 1;
    `);

    migrate(db);

    expect(db.getAllSync('PRAGMA user_version', [])).toEqual([{ user_version: schemaVersion }]);
    expect(schemaVersion).toBe(14);
    expect(answerEvents(db, 'test')).toEqual([event]);
    expect(begin(db).submittedAt).toBeUndefined();
  });
});
