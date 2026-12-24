import { buildRelease, type ContentRelease } from '@teoriproffs/content-schema';
import { loadTestPackage } from '@teoriproffs/test-package';
import { afterEach, describe, expect, it } from 'vitest';

import {
  answerEvents,
  checksBegun,
  installedRelease,
  installRelease,
  latestChecks,
  lessonOf,
  migrate,
  momentsWithLessons,
  publishedMoments,
  recordCheckAnswer,
  uuidV7,
  type Database,
} from '../src/index.ts';
import { steps } from '../src/migrations.ts';

import { memoryDatabase } from './sqlite.ts';

const testPackage = loadTestPackage();

/** A release of the test package with its moments and lessons, numbered as given. */
function bookRelease(number = 1): ContentRelease {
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
    { builtAt: '2026-12-21T10:00:00.000Z' },
  );
  expect(problems).toEqual([]);
  return { ...release, number };
}

const databases: (Database & { close(): void })[] = [];

afterEach(() => {
  for (const db of databases.splice(0)) db.close();
});

/** A new store with the schema and a release of the test package. */
function storeWithBook(): Database {
  const db = memoryDatabase();
  databases.push(db);
  migrate(db);
  installRelease(db, bookRelease(3), '2026-12-21T11:00:00.000Z');
  return db;
}

const random = new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
const start = Date.UTC(2026, 11, 21, 10);

/** The options of each question in the check of a test moment, right and wrong. */
function checkOf(
  db: Database,
  moment: string,
): { question: string; right: string; wrong: string }[] {
  const lesson = lessonOf(db, 'test', moment);
  if (lesson === undefined) throw new Error(`The test package has no lesson of ${moment}.`);
  return lesson.check.map((question) => {
    const right = question.options.find((option) => option.correct)?.id;
    const wrong = question.options.find((option) => !option.correct)?.id;
    if (right === undefined || wrong === undefined)
      throw new Error(`Question ${question.id} needs a right and a wrong option.`);
    return { question: question.id, right, wrong };
  });
}

/** Answers the check of a moment, right for each question that `rights` marks. */
function takeCheck(
  db: Database,
  moment: string,
  checkId: string,
  rights: readonly boolean[],
  from: number,
): void {
  checkOf(db, moment).forEach(({ question, right, wrong }, index) => {
    if (index >= rights.length) return;
    recordCheckAnswer(
      db,
      {
        package: 'test',
        moment,
        question,
        answer: rights[index] === true ? right : wrong,
        checkId,
      },
      { now: from + index * 1000, random },
    );
  });
}

describe('the book on the device (SWR-APP-047, SWR-APP-159)', () => {
  it('TC-APP-036 keeps the moments and their lessons of the release, without a connection', () => {
    const db = storeWithBook();

    const moments = publishedMoments(db, 'test');
    expect(moments.map((moment) => moment.id)).toEqual(
      testPackage.moments.map((moment) => moment.id).sort(),
    );
    const [first] = moments;
    expect(first).toMatchObject({ id: 'test-moment-1-1', testArea: 'area-1', book: 1, plan: 1 });
    expect(first).not.toHaveProperty('state');
    expect(first).not.toHaveProperty('verifications');

    const lesson = lessonOf(db, 'test', 'test-moment-1-1');
    expect(lesson).toMatchObject({ id: 'test-lesson-1-1', moment: 'test-moment-1-1', version: 1 });
    expect(lesson?.blocks.map((block) => block.type)).toEqual([
      'paragraph',
      'scene',
      'picture',
      'paragraph',
    ]);
    expect(lesson?.check).toHaveLength(3);
    expect(momentsWithLessons(db, 'test')).toEqual(
      new Set(testPackage.lessons.map((candidate) => candidate.moment)),
    );
    expect(lesson).not.toHaveProperty('origin');
    expect(lessonOf(db, 'test', 'test-moment-9-9')).toBeUndefined();
    expect(lessonOf(db, 'other', 'test-moment-1-1')).toBeUndefined();
  });

  it('replaces the moments and lessons with those of a newer release', () => {
    const db = storeWithBook();
    const newer = bookRelease(4);
    newer.moments = newer.moments.filter((moment) => moment.id !== 'test-moment-3-3');
    newer.lessons = newer.lessons.filter((lesson) => lesson.moment !== 'test-moment-3-3');
    expect(installRelease(db, newer, '2026-12-22T11:00:00.000Z')).toBe(true);

    expect(publishedMoments(db, 'test')).toHaveLength(testPackage.moments.length - 1);
    expect(lessonOf(db, 'test', 'test-moment-3-3')).toBeUndefined();
    expect(momentsWithLessons(db, 'test').has('test-moment-3-3')).toBe(false);
  });

  it('installs the release again after the update that adds the book, so that the moments come in', () => {
    const db = memoryDatabase();
    databases.push(db);
    // A store that an earlier version of the app made, before the moments had tables.
    for (const step of steps.slice(0, 7)) db.execSync(step);
    db.execSync('PRAGMA user_version = 7');
    const release = bookRelease(3);
    db.runSync(
      `INSERT INTO releases (package, format, number, built_at, installed_at, definition, provisions)
        VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        'test',
        release.format,
        release.number,
        release.builtAt,
        '2026-12-20T11:00:00.000Z',
        JSON.stringify(release.package),
        JSON.stringify(release.provisions),
      ],
    );

    migrate(db);
    expect(installedRelease(db, 'test')?.format).toBe(0);
    expect(installRelease(db, release, '2026-12-21T11:00:00.000Z')).toBe(true);
    expect(publishedMoments(db, 'test')).toHaveLength(testPackage.moments.length);
  });
});

describe('the answers of a check (SWR-APP-178)', () => {
  it('stores each answer as an event apart from the answers of the questions, and refuses any change to it', () => {
    const db = storeWithBook();
    const [first] = checkOf(db, 'test-moment-1-1');
    if (first === undefined) throw new Error('The check has no questions.');

    // The app shows the feedback from the returned event, after it is stored (SWR-APP-161).
    const event = recordCheckAnswer(
      db,
      {
        package: 'test',
        moment: 'test-moment-1-1',
        question: first.question,
        answer: first.wrong,
        checkId: 'check-1',
      },
      { now: start, random },
    );
    expect(event).toEqual({
      id: uuidV7(start, random),
      package: 'test',
      moment: 'test-moment-1-1',
      lesson: 'test-lesson-1-1',
      lessonVersion: 1,
      release: 3,
      question: first.question,
      answer: first.wrong,
      correct: false,
      checkId: 'check-1',
      checkSize: 3,
      answeredAt: start,
    });

    // The estimates and the sync read the answer events, which never hold a check answer (SWR-APP-179).
    expect(answerEvents(db, 'test')).toEqual([]);
    expect(() => db.runSync('UPDATE check_answers SET correct = 1', [])).toThrow(
      'A check answer cannot change.',
    );
    expect(() => db.runSync('DELETE FROM check_answers', [])).toThrow(
      'A check answer cannot be deleted.',
    );
  });

  it('refuses an answer to a question or an option that is not in the check on the device', () => {
    const db = storeWithBook();
    const answer = (question: string, option: string) => () =>
      recordCheckAnswer(
        db,
        {
          package: 'test',
          moment: 'test-moment-1-1',
          question,
          answer: option,
          checkId: 'check-1',
        },
        { now: start, random },
      );
    expect(answer('test-check-2-1-1', 'a')).toThrow(/has no question test-check-2-1-1/);
    expect(answer('test-check-1-1-1', 'z')).toThrow(/has no option z/);
  });

  it('keeps the answers in order when the clock goes back', () => {
    const db = storeWithBook();
    takeCheck(db, 'test-moment-1-1', 'check-1', [true, true, true], start);
    takeCheck(db, 'test-moment-2-1', 'check-2', [true, true, true], start - 60_000);
    const times = [...latestChecks(db, 'test').values()].flat().map((answer) => answer.answeredAt);
    expect(times).toEqual([...times].sort((a, b) => a - b));
    expect(new Set(times).size).toBe(times.length);
  });

  it('TC-APP-128 gives each moment the answers of its latest whole check only', () => {
    const db = storeWithBook();
    // Moment 1-1: a check with one right, then a whole check with every answer right.
    takeCheck(db, 'test-moment-1-1', 'check-1', [true, false, false], start);
    takeCheck(db, 'test-moment-1-1', 'check-2', [true, true, true], start + 10_000);
    // Moment 2-1: a whole check, then a check that the learner left after one answer.
    takeCheck(db, 'test-moment-2-1', 'check-3', [true, true, false], start + 20_000);
    takeCheck(db, 'test-moment-2-1', 'check-4', [false], start + 30_000);
    // Moment 3-1: only a check that the learner left.
    takeCheck(db, 'test-moment-3-1', 'check-5', [true, true], start + 40_000);

    const checks = latestChecks(db, 'test');
    expect([...checks.keys()].sort()).toEqual(['test-moment-1-1', 'test-moment-2-1']);
    expect(checks.get('test-moment-1-1')?.map((answer) => answer.correct)).toEqual([
      true,
      true,
      true,
    ]);
    expect(checks.get('test-moment-2-1')?.map((answer) => answer.correct)).toEqual([
      true,
      true,
      false,
    ]);
    expect(latestChecks(db, 'other').size).toBe(0);
  });

  it('TC-APP-248 counts the checks of a moment that the learner has begun, whole or not', () => {
    const db = storeWithBook();
    expect(checksBegun(db, 'test', 'test-moment-1-1')).toBe(0);
    takeCheck(db, 'test-moment-1-1', 'check-1', [true, false, false], start);
    takeCheck(db, 'test-moment-1-1', 'check-2', [true], start + 10_000);
    takeCheck(db, 'test-moment-2-1', 'check-3', [true, true, true], start + 20_000);
    expect(checksBegun(db, 'test', 'test-moment-1-1')).toBe(2);
    expect(checksBegun(db, 'other', 'test-moment-1-1')).toBe(0);
  });
});
