import { buildRelease, releaseFormat, type ContentRelease } from '@teoriproffs/content-schema';
import { questionRecords } from '@teoriproffs/core';
import { loadTestPackage } from '@teoriproffs/test-package';
import { afterEach, describe, expect, it } from 'vitest';

import {
  answerEvents,
  installedPackages,
  installedRelease,
  installRelease,
  migrate,
  publishedQuestions,
  publishedRoadSigns,
  publishedSituations,
  publishedTheorySections,
  recordAnswer,
  schemaVersion,
  storedQuestion,
  uuidV7,
  type Database,
} from '../src/index.ts';

import { memoryDatabase } from './sqlite.ts';

const testPackage = loadTestPackage();

/** A release format that this code cannot read. */
const otherFormat = releaseFormat + 1;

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
        ...testPackage.situations,
      ],
      provisions: testPackage.provisions,
      coursePlan: testPackage.coursePlan,
    },
    { builtAt: '2026-12-09T10:00:00.000Z' },
  );
  expect(problems).toEqual([]);
  return { ...release, number };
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

const databases: (Database & { close(): void })[] = [];

afterEach(() => {
  for (const db of databases.splice(0)) db.close();
});

/** A new store with the schema, as the app opens it on a new install. */
function newStore(): Database {
  const db = memoryDatabase();
  databases.push(db);
  migrate(db);
  return db;
}

const random = new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
const start = Date.UTC(2026, 11, 9, 10);

describe('the schema', () => {
  it('migrates a new store once, and leaves a current store as it is', () => {
    const db = newStore();
    migrate(db);
    expect(db.getAllSync<{ user_version: number }>('PRAGMA user_version', [])).toEqual([
      { user_version: schemaVersion },
    ]);
  });

  it('refuses a store from a newer app', () => {
    const db = newStore();
    db.execSync(`PRAGMA user_version = ${String(schemaVersion + 1)}`);
    expect(() => {
      migrate(db);
    }).toThrow(/newer than this app's version/);
  });
});

describe('content releases (SWR-APP-002)', () => {
  it('serves the published questions of the newest release on the device, also per test area', () => {
    const db = newStore();
    expect(installRelease(db, testRelease(1), '2026-12-09T11:00:00.000Z')).toBe(true);

    const all = publishedQuestions(db, 'test');
    expect(all).toHaveLength(90);
    expect(all.map((question) => question.id)).toEqual(
      testPackage.questions.map((question) => question.id).sort(),
    );
    const areaTwo = publishedQuestions(db, 'test', 'area-2');
    expect(areaTwo).toHaveLength(30);
    expect(areaTwo.every((question) => question.testArea === 'area-2')).toBe(true);

    const question = storedQuestion(db, 'test', 'test-q-1-01');
    expect(question?.text.sv).toBe('Testfråga 1 i testområde 1: vilket svar är rätt?');
    expect(question?.options.find((option) => option.correct)?.id).toBe('a');
    expect(question).not.toHaveProperty('verifications');
    expect(question).not.toHaveProperty('origin');
    expect(installedRelease(db, 'test')).toMatchObject({
      package: 'test',
      format: releaseFormat,
      number: 1,
      definition: { id: 'test', examFormat: { questions: 12 } },
    });
  });

  it('lists the packages whose releases the device holds', () => {
    const db = newStore();
    expect(installedPackages(db)).toEqual([]);

    installRelease(db, testRelease(1), '2026-12-09T11:00:00.000Z');
    installRelease(db, testRelease(2), '2026-12-10T11:00:00.000Z');

    expect(installedPackages(db)).toEqual(['test']);
  });

  it('keeps the road signs and theory sections of the release for use without a connection', () => {
    const db = newStore();
    const release = testRelease(1);
    installRelease(db, release, '2026-12-09T11:00:00.000Z');

    const signs = publishedRoadSigns(db, 'test');
    expect(signs.map((sign) => sign.id)).toEqual(release.roadSigns.map((sign) => sign.id));
    expect(signs.length).toBeGreaterThan(0);
    expect(signs[0]).not.toHaveProperty('verifications');

    const sections = publishedTheorySections(db, 'test');
    expect(sections.map((section) => section.id)).toEqual(
      release.theorySections.map((section) => section.id),
    );
    const [first] = release.theorySections;
    if (first === undefined) throw new Error('The test package has no theory sections.');
    const area = first.testArea;
    expect(publishedTheorySections(db, 'test', area).map((section) => section.id)).toEqual(
      release.theorySections
        .filter((section) => section.testArea === area)
        .map((section) => section.id),
    );
  });

  it('keeps the traffic situations of the release for use without a connection (SWR-APP-350, SWR-CMS-073)', () => {
    const db = newStore();
    const release = testRelease(1);
    installRelease(db, release, '2026-12-09T11:00:00.000Z');
    const situations = publishedSituations(db, 'test');
    expect(situations.map(({ id }) => id)).toEqual(release.situations.map(({ id }) => id));
    expect(situations.length).toBeGreaterThan(0);
    expect(situations[0]).toMatchObject({ light: 'day', weather: 'dry', task: 'order' });
    expect(situations[0]).not.toHaveProperty('verifications');

    // The next release may have none, and then the device has none.
    installRelease(db, { ...testRelease(2), situations: [] }, '2026-12-10T11:00:00.000Z');
    expect(publishedSituations(db, 'test')).toEqual([]);
  });

  it('replaces an older release with a newer one, and ignores the same or an older one', () => {
    const db = newStore();
    installRelease(db, testRelease(2), '2026-12-09T11:00:00.000Z');
    expect(installRelease(db, testRelease(2), '2026-12-09T12:00:00.000Z')).toBe(false);
    expect(installRelease(db, testRelease(1), '2026-12-09T12:00:00.000Z')).toBe(false);
    expect(installedRelease(db, 'test')?.installedAt).toBe('2026-12-09T11:00:00.000Z');

    const next = testRelease(3);
    next.questions = next.questions.filter((question) => question.testArea !== 'area-3');
    expect(installRelease(db, next, '2026-12-09T13:00:00.000Z')).toBe(true);
    expect(installedRelease(db, 'test')?.number).toBe(3);
    expect(publishedQuestions(db, 'test')).toHaveLength(60);
    expect(publishedQuestions(db, 'test', 'area-3')).toEqual([]);
  });

  it('ignores a release that the device holds, or an older one, without reading it in full', () => {
    const db = newStore();
    installRelease(db, testRelease(2), '2026-12-09T11:00:00.000Z');
    // Only the format, the number and the package ID are read, so these
    // incomplete releases are ignored instead of refused.
    expect(
      installRelease(
        db,
        { format: releaseFormat, number: 2, package: { id: 'test' } },
        '2026-12-09T12:00:00.000Z',
      ),
    ).toBe(false);
    expect(
      installRelease(
        db,
        { format: releaseFormat, number: 1, package: { id: 'test' } },
        '2026-12-09T12:00:00.000Z',
      ),
    ).toBe(false);
    // A newer one, or one in another format, is read in full.
    expect(() =>
      installRelease(
        db,
        { format: releaseFormat, number: 3, package: { id: 'test' } },
        '2026-12-09T12:00:00.000Z',
      ),
    ).toThrow(/release schema/);
    expect(() =>
      installRelease(
        db,
        { format: otherFormat, number: 2, package: { id: 'test' } },
        '2026-12-09T12:00:00.000Z',
      ),
    ).toThrow(`has format ${String(otherFormat)}`);
    expect(installedRelease(db, 'test')?.installedAt).toBe('2026-12-09T11:00:00.000Z');
  });

  it('refuses a release in a format that the app cannot read, or of another shape, and keeps the release it has', () => {
    const db = newStore();
    installRelease(db, testRelease(1), '2026-12-09T11:00:00.000Z');
    expect(() =>
      installRelease(db, { ...testRelease(2), format: otherFormat }, '2026-12-09T12:00:00.000Z'),
    ).toThrow(
      `The release has format ${String(otherFormat)}, but this code reads format ${String(releaseFormat)}.`,
    );
    const broken = { ...testRelease(2), questions: [{ id: 'test-q-1-01' }] };
    expect(() => installRelease(db, broken, '2026-12-09T12:00:00.000Z')).toThrow(/release schema/);
    expect(installedRelease(db, 'test')?.number).toBe(1);
  });

  it('replaces a release that an earlier version of the app stored in another format, even with a lower number', () => {
    const db = newStore();
    installRelease(db, testRelease(5), '2026-12-09T11:00:00.000Z');
    db.runSync('UPDATE releases SET format = 0', []);
    expect(installRelease(db, testRelease(4), '2026-12-09T12:00:00.000Z')).toBe(true);
    expect(installedRelease(db, 'test')).toMatchObject({ format: releaseFormat, number: 4 });
    expect(publishedQuestions(db, 'test')).toHaveLength(90);
  });

  it('keeps the old release when the install fails halfway', () => {
    const db = newStore();
    installRelease(db, testRelease(1), '2026-12-09T11:00:00.000Z');
    const broken = testRelease(2);
    const [first] = broken.questions;
    if (first === undefined) throw new Error('The test package has no questions.');
    broken.questions.push(first);
    expect(() => installRelease(db, broken, '2026-12-09T12:00:00.000Z')).toThrow(/UNIQUE/);
    expect(installedRelease(db, 'test')?.number).toBe(1);
    expect(publishedQuestions(db, 'test')).toHaveLength(90);
  });
});

describe('answer events (SWR-APP-077)', () => {
  it('TC-APP-059 stores the answer as an event before the feedback, and refuses any change to it', () => {
    const db = newStore();
    installRelease(db, testRelease(4), '2026-12-09T11:00:00.000Z');

    // The app shows the feedback from the returned event, after it is stored.
    const { wrong } = optionsOf('test-q-1-01');
    const event = recordAnswer(
      db,
      { package: 'test', questionId: 'test-q-1-01', answer: wrong, sessionId: 'session-1' },
      { now: start, random },
    );
    expect(event).toEqual({
      id: uuidV7(start, random),
      package: 'test',
      questionId: 'test-q-1-01',
      questionVersion: 1,
      release: 4,
      answer: wrong,
      correct: false,
      sessionId: 'session-1',
      answeredAt: start,
    });
    expect(answerEvents(db, 'test')).toEqual([event]);

    expect(() => db.runSync('UPDATE answer_events SET correct = 1', [])).toThrow(
      'An answer event cannot change.',
    );
    expect(() =>
      db.runSync('UPDATE answer_events SET answer = ? WHERE id = ?', ['a', event.id]),
    ).toThrow('An answer event cannot change.');
    expect(() => db.runSync('DELETE FROM answer_events', [])).toThrow(
      'An answer event cannot be deleted.',
    );
    expect(answerEvents(db, 'test')).toEqual([event]);
  });

  it('decides correctness from the question on the device, and keeps the answers when a new release arrives', () => {
    const db = newStore();
    installRelease(db, testRelease(1), '2026-12-09T11:00:00.000Z');
    const { right, wrong } = optionsOf('test-q-2-03');
    const first = recordAnswer(
      db,
      { package: 'test', questionId: 'test-q-2-03', answer: right, sessionId: 's' },
      { now: start, random },
    );
    expect(first.correct).toBe(true);

    installRelease(db, testRelease(2), '2026-12-09T12:00:00.000Z');
    const later = recordAnswer(
      db,
      { package: 'test', questionId: 'test-q-2-03', answer: wrong, sessionId: 's' },
      { now: start + 60_000, random: new Uint8Array(10).fill(255) },
    );
    expect(later).toMatchObject({ correct: false, release: 2 });

    const events = answerEvents(db, 'test');
    expect(events.map((event) => [event.release, event.correct])).toEqual([
      [1, true],
      [2, false],
    ]);
    // The events feed the core's estimates as they are.
    expect(questionRecords(events).get('test-q-2-03')?.last.correct).toBe(false);
  });

  it('refuses an answer to a question or an option that is not on the device', () => {
    const db = newStore();
    installRelease(db, testRelease(1), '2026-12-09T11:00:00.000Z');
    const answer = { package: 'test', questionId: 'test-q-1-01', answer: 'a', sessionId: 's' };
    expect(() =>
      recordAnswer(db, { ...answer, questionId: 'missing' }, { now: start, random }),
    ).toThrow(/not in the package test/);
    expect(() => recordAnswer(db, { ...answer, answer: 'z' }, { now: start, random })).toThrow(
      /has no option z/,
    );
    expect(() => recordAnswer(db, { ...answer, package: 'other' }, { now: start, random })).toThrow(
      /not in the package other/,
    );
    expect(answerEvents(db, 'test')).toEqual([]);
  });

  it('gives each event a unique ID, and refuses a second event with the same ID', () => {
    const db = newStore();
    installRelease(db, testRelease(1), '2026-12-09T11:00:00.000Z');
    const answer = { package: 'test', questionId: 'test-q-1-01', answer: 'a', sessionId: 's' };
    const first = recordAnswer(db, answer, { now: start, random });
    const second = recordAnswer(db, answer, { now: start, random });
    expect(second.id).not.toBe(first.id);

    expect(() => {
      db.runSync(
        `INSERT INTO answer_events
          (id, package, question_id, question_version, release, answer, correct, session_id, answered_at)
          VALUES (?, 'test', 'test-q-1-01', 1, 1, 'a', 1, 's', ?)`,
        [first.id, start + 10],
      );
    }).toThrow(/UNIQUE/);
  });

  it('keeps the answers in order when two come in the same millisecond or the clock goes back', () => {
    const db = newStore();
    installRelease(db, testRelease(1), '2026-12-09T11:00:00.000Z');
    const { right, wrong } = optionsOf('test-q-1-01');
    const answer = (option: string, now: number) =>
      recordAnswer(
        db,
        { package: 'test', questionId: 'test-q-1-01', answer: option, sessionId: 's' },
        { now, random },
      );

    answer(wrong, start);
    answer(right, start);
    answer(wrong, start - 60_000);
    answer(right, start + 5_000);

    const events = answerEvents(db, 'test');
    expect(events.map((event) => event.answeredAt)).toEqual([
      start,
      start + 1,
      start + 2,
      start + 5_000,
    ]);
    expect(events.map((event) => event.correct)).toEqual([false, true, false, true]);
    expect(events.map((event) => event.id)).toEqual(events.map((event) => event.id).toSorted());
    expect(questionRecords(events).get('test-q-1-01')?.last.correct).toBe(true);
  });
});

describe('event IDs', () => {
  it('are UUIDs of version 7 that sort by time', () => {
    const first = uuidV7(start, random);
    expect(first).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(first.slice(0, 13).replace('-', '')).toBe(start.toString(16).padStart(12, '0'));
    const later = uuidV7(start + 1, new Uint8Array(10));
    const earlier = uuidV7(start - 1, new Uint8Array(10).fill(255));
    expect([later, first, earlier].sort()).toEqual([earlier, first, later]);
  });

  it('need ten random bytes and a time that fits', () => {
    expect(() => uuidV7(start, new Uint8Array(9))).toThrow(/10 random bytes/);
    expect(() => uuidV7(-1, random)).toThrow(/fits in 48 bits/);
    expect(() => uuidV7(1.5, random)).toThrow(/fits in 48 bits/);
  });
});
