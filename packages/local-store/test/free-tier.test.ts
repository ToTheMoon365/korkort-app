// What a learner does without an account (WP-087): the answers and the
// exams given before the sign-in carry a mark, the free exam follows the
// free tier of the package, and at the sign-in only the answers to free
// questions join the account (SWR-APP-096, SWR-APP-097). The end-to-end test
// runs against the API's sync on PGlite, which holds the same release as the
// devices (SWR-API-105). A phone and a tablet stand for the learner's devices.
import { schema } from '@teoriproffs/api';
import { invite, signedIn, testApi, type TestApi } from '@teoriproffs/api/testing';
import { buildRelease, type ContentRelease, type FreeTier } from '@teoriproffs/content-schema';
import { assembleExam, seededRandom, type AssembledExam } from '@teoriproffs/core';
import { loadTestPackage } from '@teoriproffs/test-package';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  answerEvents,
  answerExamQuestion,
  httpConnection,
  installRelease,
  migrate,
  publishedQuestions,
  recordAnswer,
  schemaVersion,
  startExam,
  storedQuestion,
  submitExam,
  syncWithApi,
  unconfirmedEvents,
  type Database,
  type SettingsPort,
  type StoredAnswer,
  type SyncConnection,
  type SyncResponseBody,
} from '../src/index.ts';

import { memoryDatabase } from './sqlite.ts';

// Each end-to-end test starts the API on a new PGlite database, which can
// take several seconds on a busy machine.
vi.setConfig({ testTimeout: 60_000, hookTimeout: 60_000 });

const testPackage = loadTestPackage();

function freeTierOfTestPackage(): FreeTier {
  const { freeTier } = testPackage.definition;
  if (freeTier === undefined) throw new Error('The test package has no free tier.');
  return freeTier;
}

/** 5 practice questions and an exam of 10 questions, with a pass mark of 8 and 7 minutes, or 11 or 13. */
const freeTier = freeTierOfTestPackage();

function testRelease(): ContentRelease {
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
  return release;
}

const databases: (Database & { close(): void })[] = [];

afterEach(() => {
  for (const db of databases.splice(0)) db.close();
});

/** A device with the release of the test package and no answers yet. */
function newDevice(): Database {
  const db = memoryDatabase();
  databases.push(db);
  migrate(db);
  installRelease(db, testRelease(), '2026-12-10T11:00:00.000Z');
  return db;
}

const minute = 60_000;
const start = Date.UTC(2026, 11, 16, 18);
let bytes = 0;

/** Different random bytes at each call, as expo-crypto gives. */
function randomBytes(count: number): Uint8Array {
  bytes += 1;
  return new Uint8Array(count).fill(bytes % 256);
}

/** The ID of an option of the question, the correct one or a wrong one. */
function optionOf(db: Database, questionId: string, correct: boolean): string {
  const option = storedQuestion(db, 'test', questionId)?.options.find(
    (candidate) => candidate.correct === correct,
  );
  if (option === undefined) throw new Error(`Question ${questionId} has no such option.`);
  return option.id;
}

/** Answers the question correctly in a practice session, with or without an account. */
function practise(
  db: Database,
  questionId: string,
  at: number,
  withoutAccount?: boolean,
): StoredAnswer {
  return recordAnswer(
    db,
    {
      package: 'test',
      questionId,
      answer: optionOf(db, questionId, true),
      sessionId: 'practice-1',
      ...(withoutAccount === undefined ? {} : { withoutAccount }),
    },
    { now: at, random: randomBytes(10) },
  );
}

/** The free exam as the core assembles it from the free tier's exam questions. */
function freeExamPaper(db: Database, seed = 1): AssembledExam {
  const kept = new Set(freeTier.examQuestions);
  const questions = publishedQuestions(db, 'test').filter((question) => kept.has(question.id));
  return assembleExam(questions, freeTier.examFormat, seededRandom(seed));
}

/** Starts the free exam without an account, answers every question correctly and submits it. */
function takeFreeExam(db: Database, at: number): string {
  const exam = startExam(
    db,
    {
      package: 'test',
      assembled: freeExamPaper(db),
      timeLimitMinutes: freeTier.examFormat.timeLimitMinutes,
      free: true,
      withoutAccount: true,
    },
    { now: at, random: randomBytes(10) },
  );
  exam.questionIds.forEach((questionId, index) => {
    answerExamQuestion(
      db,
      exam.id,
      { questionId, answer: optionOf(db, questionId, true) },
      at + (index + 1) * 1000,
    );
  });
  submitExam(db, exam.id, { now: at + minute, randomBytes });
  return exam.id;
}

/** A question of the test package that is in neither part of its free tier. */
const lockedQuestion = 'test-q-1-01';

describe('answers without an account (SWR-APP-097)', () => {
  it('marks the answers given without an account, and only those, for the sync', () => {
    const db = newDevice();
    const [first, second] = freeTier.practiceQuestions;
    if (first === undefined || second === undefined) throw new Error('Too few free questions.');
    const without = practise(db, first, start, true);
    const signedIn = practise(db, second, start + minute);

    expect(answerEvents(db, 'test')).toEqual([without, signedIn]);
    expect(unconfirmedEvents(db)).toEqual([
      { ...without, withoutAccount: true },
      { ...signedIn, withoutAccount: false },
    ]);
  });

  it('keeps the answers of a store from before the free tier unmarked when it is upgraded', () => {
    const db = newDevice();
    const before = practise(db, lockedQuestion, start);
    // Takes the store back to version 6, as an app before the free tier left it.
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
      ALTER TABLE exams DROP COLUMN free;
      ALTER TABLE exams DROP COLUMN without_account;
      ALTER TABLE answer_events DROP COLUMN without_account;
      PRAGMA user_version = 6;
    `);

    migrate(db);

    expect(schemaVersion).toBe(14);
    expect(unconfirmedEvents(db)).toEqual([{ ...before, withoutAccount: false }]);
  });

  it('sends a refused answer never again, but keeps one that the API neither took nor refused', async () => {
    const db = newDevice();
    const refused = practise(db, lockedQuestion, start, true);
    const unknown = practise(db, freeTier.practiceQuestions[0] ?? '', start + minute, true);
    const signedIn = practise(db, lockedQuestion, start + 2 * minute);
    const sent: string[][] = [];
    // An API that refuses the first answer, and also the answer given with an
    // account, which only an answer without an account can be.
    const answers: Omit<SyncResponseBody, 'cursor'>[] = [
      {
        confirmed: [],
        refused: [refused.id, signedIn.id],
        events: [],
        settings: null,
        entitlements: [],
      },
      // An API from before the free tier, which leaves the refused out.
      { confirmed: [], events: [], settings: null, entitlements: [] },
    ];
    let cursor = 0;
    const connection: SyncConnection = {
      sync: (request) => {
        sent.push(request.events.map((event) => event.id));
        const answer = answers.shift();
        if (answer === undefined) throw new Error('The test expects two syncs.');
        cursor += 1;
        return Promise.resolve({ cursor, ...answer });
      },
      deliver: () => Promise.resolve('sent'),
    };

    const first = await syncWithApi(db, connection, noSettings, () => start);
    const second = await syncWithApi(db, connection, noSettings, () => start);

    expect(first).toMatchObject({ completed: true, uploaded: 0, refused: 1 });
    expect(second).toMatchObject({ completed: true, uploaded: 0, refused: 0 });
    expect(sent).toEqual([
      [refused.id, unknown.id, signedIn.id],
      [unknown.id, signedIn.id],
    ]);
    // The refused answer stays on the device, for the learner's own progress.
    expect(answerEvents(db, 'test').map((event) => event.id)).toContain(refused.id);
  });
});

describe('the free exam (SWR-APP-096)', () => {
  it("follows the exam format of the free tier and holds the free tier's exam questions", () => {
    const db = newDevice();
    const exam = startExam(
      db,
      {
        package: 'test',
        assembled: freeExamPaper(db),
        timeLimitMinutes: 13,
        free: true,
      },
      { now: start, random: randomBytes(10) },
    );

    expect(exam).toMatchObject({ free: true, timeLimitMinutes: 13, endsAt: start + 13 * minute });
    expect([...exam.questionIds].sort()).toEqual([...freeTier.examQuestions].sort());
  });

  it("refuses a time limit that only the package's own exam has, a question outside the free exam, and a release without a free tier", () => {
    const db = newDevice();
    const paper = freeExamPaper(db);
    const begin = (exam: Partial<Parameters<typeof startExam>[1]>) =>
      startExam(
        db,
        {
          package: 'test',
          assembled: paper,
          timeLimitMinutes: freeTier.examFormat.timeLimitMinutes,
          free: true,
          ...exam,
        },
        { now: start, random: randomBytes(10) },
      );

    expect(() =>
      begin({ timeLimitMinutes: testPackage.definition.examFormat.timeLimitMinutes }),
    ).toThrow('has no time limit of 10 minutes');
    const outside = [...paper.paper.questionIds.slice(1), lockedQuestion];
    expect(() =>
      begin({
        assembled: {
          paper: { ...paper.paper, questionIds: outside },
          key: { ...paper.key, scoredIds: outside },
        },
      }),
    ).toThrow(`Question ${lockedQuestion} is not in the free exam of the package test.`);
    db.runSync("UPDATE releases SET definition = json_remove(definition, '$.freeTier')", []);
    expect(() => begin({})).toThrow('The release of the package test has no free tier.');
  });

  it('marks the answers of an exam started without an account when it is submitted', () => {
    const db = newDevice();
    const examId = takeFreeExam(db, start);

    const events = unconfirmedEvents(db);
    expect(events).toHaveLength(freeTier.examQuestions.length);
    expect(events.every((event) => event.withoutAccount && event.sessionId === examId)).toBe(true);
  });
});

const noSettings: SettingsPort = { local: () => null, apply: () => undefined };

describe('the free tier at the sign-in (SWR-APP-097, SWR-API-105)', () => {
  let api: TestApi;

  afterEach(async () => {
    await api.close();
  });

  /** The device's connection to the test API, with the learner's session. */
  function connection(token: string): SyncConnection {
    return httpConnection({
      apiUrl: 'http://localhost',
      token,
      fetch: (url, init) => Promise.resolve(api.app.request(url, init)),
    });
  }

  it('TC-APP-074 adds the answers given without an account to the account once at the sign-in, also on a second device', async () => {
    api = await testApi({ releases: [testRelease()] });
    await invite(api, 'learner@example.org', { accessEndsOn: '2099-06-30' });
    const phone = newDevice();

    // Without an account: the five free practice questions and the free exam,
    // and one answer to a locked question, as only a modified app could send.
    freeTier.practiceQuestions.forEach((questionId, index) => {
      practise(phone, questionId, start + index * minute, true);
    });
    takeFreeExam(phone, start + 10 * minute);
    const locked = practise(phone, lockedQuestion, start + 20 * minute, true);
    const free = answerEvents(phone, 'test').filter((event) => event.id !== locked.id);
    expect(free).toHaveLength(freeTier.practiceQuestions.length + freeTier.examQuestions.length);

    // The learner signs in, and the app syncs at once.
    const token = await signedIn(api, 'learner@example.org');
    const first = await syncWithApi(phone, connection(token), noSettings, () => start);
    expect(first).toMatchObject({ completed: true, uploaded: free.length, refused: 1 });

    // Nothing goes twice: a second sync sends nothing, also not the refused answer.
    expect(unconfirmedEvents(phone)).toEqual([]);
    const second = await syncWithApi(phone, connection(token), noSettings, () => start);
    expect(second).toMatchObject({ completed: true, uploaded: 0, refused: 0 });
    const onTheApi = await api.db.select().from(schema.answerEvents);
    expect(onTheApi.map((row) => row.id).sort()).toEqual(free.map((event) => event.id).sort());
    expect(answerEvents(phone, 'test').map((event) => event.id)).toContain(locked.id);

    // The learner's tablet restores the answers that joined the account.
    const tablet = newDevice();
    const restored = await syncWithApi(tablet, connection(token), noSettings, () => start);
    expect(restored).toMatchObject({ completed: true, received: free.length });
    expect(answerEvents(tablet, 'test')).toEqual(free);
  });
});
