import { signRecords } from '@teoriproffs/core';
import { buildRelease, type ContentRelease } from '@teoriproffs/content-schema';
import { loadTestPackage } from '@teoriproffs/test-package';
import { afterEach, describe, expect, it } from 'vitest';

import {
  answerEvents,
  installRelease,
  migrate,
  publishedRoadSigns,
  recordSignAnswer,
  signAnswers,
  uuidV7,
  type Database,
  type NewSignAnswer,
} from '../src/index.ts';
import { steps } from '../src/migrations.ts';

import { memoryDatabase } from './sqlite.ts';

const testPackage = loadTestPackage();
const random = new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
const start = Date.UTC(2026, 11, 23, 18);

/** A release of the test package with its road signs, numbered 3. */
function signRelease(): ContentRelease {
  const { release, problems } = buildRelease(
    {
      definition: testPackage.definition,
      items: [
        ...testPackage.questions,
        ...testPackage.roadSigns,
        ...testPackage.theorySections,
        ...testPackage.moments,
        ...testPackage.lessons,
      ],
      provisions: testPackage.provisions,
      coursePlan: testPackage.coursePlan,
    },
    { builtAt: '2026-12-23T10:00:00.000Z' },
  );
  expect(problems).toEqual([]);
  return { ...release, number: 3 };
}

const databases: (Database & { close(): void })[] = [];

afterEach(() => {
  for (const db of databases.splice(0)) db.close();
});

/** A new store with the test package. */
function storeWithSigns(): Database {
  const db = memoryDatabase();
  databases.push(db);
  migrate(db);
  installRelease(db, signRelease(), '2026-12-23T11:00:00.000Z');
  return db;
}

const wrongAnswer: NewSignAnswer = {
  package: 'test',
  signId: 'test-sign-01',
  direction: 'sign-to-name',
  chosenId: 'test-sign-02',
  roundId: 'round-1',
};

describe('the answers about road signs (SWR-APP-276)', () => {
  it('TC-APP-231 stores each answer as an event apart from the answers of the questions, and refuses any change to it', () => {
    const db = storeWithSigns();

    // The app shows the feedback from the returned event, after it is stored.
    const event = recordSignAnswer(db, wrongAnswer, { now: start, random });
    expect(event).toEqual({
      id: uuidV7(start, random),
      package: 'test',
      signId: 'test-sign-01',
      signVersion: 1,
      release: 3,
      direction: 'sign-to-name',
      chosenId: 'test-sign-02',
      roundId: 'round-1',
      answeredAt: start,
    });
    expect(signAnswers(db, 'test')).toEqual([event]);
    expect(signAnswers(db, 'other')).toEqual([]);

    // The estimates and the sync read the answer events, which never hold an answer about a sign.
    expect(answerEvents(db, 'test')).toEqual([]);
    expect(() => db.runSync("UPDATE sign_answers SET chosen = 'test-sign-01'", [])).toThrow(
      'An answer about a road sign cannot change.',
    );
    expect(() => db.runSync('DELETE FROM sign_answers', [])).toThrow(
      'An answer about a road sign cannot be deleted.',
    );
  });

  it('gives the core what the learner knows of each sign', () => {
    const db = storeWithSigns();
    const right = { ...wrongAnswer, chosenId: 'test-sign-01' };
    recordSignAnswer(db, right, { now: start, random });
    recordSignAnswer(
      db,
      { ...right, direction: 'name-to-sign', roundId: 'round-2' },
      { now: start + 60_000, random },
    );
    recordSignAnswer(
      db,
      { ...wrongAnswer, signId: 'test-sign-03', roundId: 'round-2' },
      { now: start + 70_000, random },
    );
    const records = signRecords(signAnswers(db, 'test'));
    expect(records.get('test-sign-01')?.state).toBe('known');
    expect(records.get('test-sign-03')?.state).toBe('missed');
  });

  it('refuses a sign that is not in the package on the device', () => {
    const db = storeWithSigns();
    const answer = (changes: Partial<NewSignAnswer>) => () =>
      recordSignAnswer(db, { ...wrongAnswer, ...changes }, { now: start, random });
    expect(answer({ signId: 'test-sign-99' })).toThrow(/has no road sign test-sign-99/);
    expect(answer({ chosenId: 'test-sign-99' })).toThrow(/test-sign-99 to choose/);
    expect(answer({ package: 'other' })).toThrow(/package other/);
    expect(signAnswers(db, 'test')).toEqual([]);
  });

  it('keeps the answers in order when the clock goes back', () => {
    const db = storeWithSigns();
    for (const [index, now] of [start, start - 60_000, start - 30_000].entries()) {
      recordSignAnswer(db, { ...wrongAnswer, roundId: String(index) }, { now, random });
    }
    const stored = signAnswers(db, 'test');
    expect(stored.map(({ roundId }) => roundId)).toEqual(['0', '1', '2']);
    expect(stored.map(({ answeredAt }) => answeredAt)).toEqual([start, start + 1, start + 2]);
  });

  it('gets its table in a store that an earlier version of the app made, and keeps what the store has', () => {
    const db = memoryDatabase();
    databases.push(db);
    for (const step of steps.slice(0, 11)) db.execSync(step);
    db.execSync('PRAGMA user_version = 11');
    installRelease(db, signRelease(), '2026-12-23T11:00:00.000Z');
    migrate(db);
    expect(publishedRoadSigns(db, 'test')).toHaveLength(testPackage.roadSigns.length);
    recordSignAnswer(db, wrongAnswer, { now: start, random });
    expect(signAnswers(db, 'test')).toHaveLength(1);
  });
});
