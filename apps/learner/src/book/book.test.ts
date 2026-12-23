// The book as Boken shows it (SWR-APP-047, SWR-APP-163, SWR-APP-183), from
// the moments of the test package: 3 test areas with 3 moments each, whose
// places in the plan run 1-1, 2-1, 3-1, 1-2 and so on.
import { describe, expect, it } from '@jest/globals';
import { parseRelease } from '@teoriproffs/content-schema';
import type { StoredCheckAnswer } from '@teoriproffs/local-store';

import * as releases from '../content/releases';

import { atLessonEnd, bookOf, checkMinutes, checkOutcome, readingMinutes, readShare } from './book';

const [testRelease] = releases
  .bundledReleases()
  .map(parseRelease)
  .filter((release) => release.package.id === 'test');
if (testRelease === undefined) throw new Error('The development build has no test package.');

const { testAreas } = testRelease.package;
/** The moments in the reverse order of their IDs, so that the book has to order them. */
const moments = [...testRelease.moments].reverse();
const allLessons: ReadonlySet<string> = new Set(moments.map((moment) => moment.id));

/** A whole check of a moment, with an answer right or wrong for each of its three questions. */
function check(moment: string, rights: readonly boolean[]): StoredCheckAnswer[] {
  return rights.map((correct, index) => ({
    id: `${moment}-${String(index)}`,
    package: 'test',
    moment,
    lesson: moment.replace('moment', 'lesson'),
    lessonVersion: 1,
    release: 1,
    question: `question-${String(index)}`,
    answer: 'a',
    correct,
    checkId: `${moment}-check`,
    checkSize: rights.length,
    answeredAt: index,
  }));
}

describe('the book (SWR-APP-047)', () => {
  it('has the test areas as chapters in their order, each with its moments in the order of the book', () => {
    const book = bookOf({
      testAreas,
      moments,
      withLessons: allLessons,
      checks: new Map(),
      access: 'granted',
    });
    expect(book.chapters.map((chapter) => [chapter.number, chapter.id])).toEqual([
      [1, 'area-1'],
      [2, 'area-2'],
      [3, 'area-3'],
    ]);
    expect(book.chapters[0]?.moments.map((item) => item.moment.id)).toEqual([
      'test-moment-1-1',
      'test-moment-1-2',
      'test-moment-1-3',
    ]);
    expect(book.momentCount).toBe(9);
    expect(book.started).toBe(false);
  });

  it('gives each moment the state of its latest check, and counts the understood moments of each chapter', () => {
    const book = bookOf({
      testAreas,
      moments,
      withLessons: allLessons,
      checks: new Map([
        ['test-moment-1-1', check('test-moment-1-1', [true, true, true])],
        ['test-moment-1-2', check('test-moment-1-2', [true, true, false])],
        ['test-moment-2-1', check('test-moment-2-1', [false, false, true])],
      ]),
      access: 'granted',
    });
    const states = book.chapters.flatMap((chapter) =>
      chapter.moments.map((item) => [item.moment.id, item.state]),
    );
    expect(states.slice(0, 4)).toEqual([
      ['test-moment-1-1', 'understood'],
      ['test-moment-1-2', 'partly understood'],
      ['test-moment-1-3', 'not done'],
      ['test-moment-2-1', 'not understood'],
    ]);
    expect(book.chapters.map((chapter) => chapter.understood)).toEqual([1, 0, 0]);
    expect(book.started).toBe(true);
  });

  it('reads next the first moment of the plan that is not understood and has its lesson', () => {
    const facts = {
      testAreas,
      moments,
      withLessons: allLessons,
      checks: new Map<string, StoredCheckAnswer[]>(),
      access: 'granted' as const,
    };
    expect(bookOf(facts).next?.moment.id).toBe('test-moment-1-1');

    facts.checks.set('test-moment-1-1', check('test-moment-1-1', [true, true, true]));
    expect(bookOf(facts).next?.moment.id).toBe('test-moment-2-1');

    // A moment whose lesson has not come yet is not read next.
    const withoutLesson = new Set(allLessons);
    withoutLesson.delete('test-moment-2-1');
    expect(bookOf({ ...facts, withLessons: withoutLesson }).next?.moment.id).toBe(
      'test-moment-3-1',
    );

    // With every moment understood, the first of the plan is read again.
    for (const moment of moments) facts.checks.set(moment.id, check(moment.id, [true, true, true]));
    expect(bookOf(facts).next?.moment.id).toBe('test-moment-1-1');
  });

  it('reads next the lesson opened last, until its moment is understood', () => {
    const facts = {
      testAreas,
      moments,
      withLessons: allLessons,
      checks: new Map<string, StoredCheckAnswer[]>(),
      access: 'granted' as const,
      lastOpened: 'test-moment-2-3',
    };
    expect(bookOf(facts).next?.moment.id).toBe('test-moment-2-3');

    // A check with a gap leaves it on top, to be read again.
    facts.checks.set('test-moment-2-3', check('test-moment-2-3', [true, false, false]));
    expect(bookOf(facts).next?.moment.id).toBe('test-moment-2-3');

    // Understood, it gives way to the plan.
    facts.checks.set('test-moment-2-3', check('test-moment-2-3', [true, true, true]));
    expect(bookOf(facts).next?.moment.id).toBe('test-moment-1-1');

    // A lesson opened last that the learner may no longer open gives way too.
    const signedOut = { ...facts, access: 'signed out' as const, lastOpened: 'test-moment-3-3' };
    expect(bookOf(signedOut).next?.moment.id).toBe('test-moment-1-1');
  });
});

describe('the free moments in the book (SWR-APP-183)', () => {
  it.each([['signed out' as const], ['none' as const]])(
    'TC-APP-142 opens only the first three moments of the plan with the access %s',
    (access) => {
      const book = bookOf({
        testAreas,
        moments,
        withLessons: allLessons,
        checks: new Map(),
        access,
      });
      const items = book.chapters.flatMap((chapter) => chapter.moments);
      expect(
        items
          .filter((item) => item.lock === 'open')
          .map((item) => item.moment.id)
          .sort(),
      ).toEqual(['test-moment-1-1', 'test-moment-2-1', 'test-moment-3-1']);
      expect(items.filter((item) => item.lock === 'locked')).toHaveLength(6);
      expect(book.next?.moment.id).toBe('test-moment-1-1');
    },
  );

  it('opens every moment with access, and none while the app checks', () => {
    const facts = { testAreas, moments, withLessons: allLessons, checks: new Map() };
    const locks = (access: 'granted' | 'checking') =>
      new Set(
        bookOf({ ...facts, access })
          .chapters.flatMap((chapter) => chapter.moments)
          .map((item) => item.lock),
      );
    expect(locks('granted')).toEqual(new Set(['open']));
    expect(locks('checking')).toEqual(new Set(['hidden']));
    expect(bookOf({ ...facts, access: 'checking' }).next).toBeUndefined();
  });
});

describe('the times and the reading of a lesson', () => {
  it('counts the minutes of a lesson at 150 words a minute, and at least one', () => {
    const lesson = testRelease.lessons[0];
    if (lesson === undefined) throw new Error('The test package has no lesson.');
    expect(readingMinutes(lesson)).toBe(1);
    const long = {
      ...lesson,
      blocks: [
        {
          type: 'paragraph' as const,
          text: { sv: Array.from({ length: 450 }, () => 'ord').join(' ') },
          sources: [],
        },
      ],
    };
    expect(readingMinutes(long)).toBe(3);
  });

  it('counts half a minute a question of a check, and at least one', () => {
    expect([1, 3, 4, 5].map(checkMinutes)).toEqual([1, 2, 2, 3]);
  });

  it('shows how far the learner has read, and all of a lesson that fits without scrolling', () => {
    expect(readShare(0, 0, 800)).toBe(0);
    expect(readShare(0, 600, 800)).toBe(1);
    expect(readShare(150, 1300, 800)).toBeCloseTo(0.3);
    expect(readShare(-20, 1300, 800)).toBe(0);
    expect(readShare(900, 1300, 800)).toBe(1);
  });
});

describe('the end of a lesson (SWR-APP-185)', () => {
  it('TC-APP-144 counts a lesson as read at its end, within 8 dp, or at once when it fits, once measured', () => {
    expect(atLessonEnd(0, 0, 800)).toBe(false);
    expect(atLessonEnd(0, 1300, 0)).toBe(false);
    expect(atLessonEnd(0, 600, 800)).toBe(true);
    expect(atLessonEnd(400, 1300, 800)).toBe(false);
    expect(atLessonEnd(492, 1300, 800)).toBe(true);
    expect(atLessonEnd(500, 1300, 800)).toBe(true);
  });
});

describe('the outcome of the latest check (SWR-APP-184)', () => {
  const lesson = testRelease.lessons.find((candidate) => candidate.moment === 'test-moment-1-1');
  if (lesson === undefined) throw new Error('The test package has no lesson of moment 1-1.');
  const answers = (rights: readonly boolean[]): StoredCheckAnswer[] =>
    check('test-moment-1-1', rights).map((answer, index) => ({
      ...answer,
      question: lesson.check[index]?.id ?? answer.question,
    }));

  it('TC-APP-143 counts the right answers and lists the questions answered wrong in the order of the check', () => {
    const outcome = checkOutcome(answers([false, true, false]), lesson.check);
    expect(outcome.right).toBe(1);
    expect(outcome.total).toBe(3);
    expect(outcome.missed.map((question) => question.id)).toEqual([
      lesson.check[0]?.id,
      lesson.check[2]?.id,
    ]);
  });

  it('TC-APP-143 has no result before the first check, and leaves out a question that the lesson no longer has', () => {
    expect(checkOutcome(undefined, lesson.check)).toEqual({ right: 0, total: 0, missed: [] });
    const gone = answers([false, true, true]).map((answer, index) =>
      index === 0 ? { ...answer, question: 'a-question-taken-out' } : answer,
    );
    expect(checkOutcome(gone, lesson.check)).toMatchObject({ right: 2, total: 3, missed: [] });
  });
});
