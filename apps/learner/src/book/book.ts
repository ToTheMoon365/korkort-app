// The book of a package as Boken shows it (S39): the test areas as chapters
// in the order of the package, each with its moments in the order of the
// book (SWR-APP-047), the state of each moment from its latest check
// (SWR-APP-163), and which moments the learner may open (SWR-APP-183).
import type { CheckQuestion, LocalizedText } from '@teoriproffs/content-schema';
import { freeMoments, momentState, type MomentState } from '@teoriproffs/core';
import type { StoredCheckAnswer, StoredLesson, StoredMoment } from '@teoriproffs/local-store';

import type { Access } from '../access/access';
import { momentLock, type Lock } from '../access/locks';

/** A moment as a row of Boken shows it. */
export interface BookMoment {
  moment: StoredMoment;
  state: MomentState;
  /** Whether the release has the moment's lesson. In the pilot, the lessons come a few at a time. */
  hasLesson: boolean;
  /** Whether it is one of the moments that are free to try (D-156). */
  free: boolean;
  /** Open, locked to the sign-in or the passes, or without a way in while the app checks. */
  lock: Lock;
}

/** A chapter of Boken: a test area of the package with its moments. */
export interface BookChapter {
  id: string;
  /** Its number, from 1, in the order of the package. */
  number: number;
  name: LocalizedText;
  /** Its moments in the order of the book. */
  moments: BookMoment[];
  /** How many of its moments the learner has understood. */
  understood: number;
}

export interface Book {
  chapters: BookChapter[];
  momentCount: number;
  /**
   * The lesson to read next, on top of Boken (S39): the lesson that the
   * learner opened last while they have not understood its moment, and
   * otherwise the first moment of the plan that they may open, whose lesson
   * the release has and that they have not understood yet, or the first that
   * they may open when they have understood every one.
   */
  next: BookMoment | undefined;
  /** Whether the learner has opened a lesson or taken a whole check of a moment. */
  started: boolean;
}

/** What the app knows when it shows Boken. */
interface BookFacts {
  testAreas: readonly { id: string; name: LocalizedText }[];
  moments: readonly StoredMoment[];
  /** The IDs of the moments whose lessons the release has. */
  withLessons: ReadonlySet<string>;
  /** The answers of the latest whole check of each moment, by the moment's ID. */
  checks: ReadonlyMap<string, readonly StoredCheckAnswer[]>;
  access: Access;
  /** The moment whose lesson the learner opened last, if any. */
  lastOpened?: string | undefined;
}

/** The book of the package for the learner. */
export function bookOf({
  testAreas,
  moments,
  withLessons,
  checks,
  access,
  lastOpened,
}: BookFacts): Book {
  const free = freeMoments(moments);
  const shown = (moment: StoredMoment): BookMoment => ({
    moment,
    state: momentState(checks.get(moment.id)),
    hasLesson: withLessons.has(moment.id),
    free: free.has(moment.id),
    lock: momentLock(access, free.has(moment.id)),
  });
  const chapters = testAreas.map((area, index): BookChapter => {
    const inArea = moments
      .filter((moment) => moment.testArea === area.id)
      .sort((a, b) => a.book - b.book)
      .map(shown);
    return {
      id: area.id,
      number: index + 1,
      name: area.name,
      moments: inArea,
      understood: inArea.filter((moment) => moment.state === 'understood').length,
    };
  });
  const readable = chapters
    .flatMap((chapter) => chapter.moments)
    .filter((moment) => moment.lock === 'open' && moment.hasLesson)
    .sort((a, b) => a.moment.plan - b.moment.plan);
  const notUnderstood = readable.filter((moment) => moment.state !== 'understood');
  return {
    chapters,
    momentCount: moments.length,
    next:
      notUnderstood.find((moment) => moment.moment.id === lastOpened) ??
      notUnderstood[0] ??
      readable[0],
    started: checks.size > 0 || lastOpened !== undefined,
  };
}

/** The words a minute at which the app counts that a learner reads a lesson. */
const wordsAMinute = 150;

/** The minutes that a lesson takes to read: its Swedish words at 150 a minute, and at least 1. */
export function readingMinutes(lesson: StoredLesson): number {
  const words = lesson.blocks
    .map((block) => (block.type === 'paragraph' ? block.text.sv.split(/\s+/u).length : 0))
    .reduce((sum, count) => sum + count, 0);
  return Math.max(1, Math.round(words / wordsAMinute));
}

/** The minutes that a check takes: half a minute a question, and at least 1. */
export function checkMinutes(questions: number): number {
  return Math.max(1, Math.round(questions / 2));
}

/**
 * How much of a lesson the learner has seen, from 0 to 1: how far the page
 * has scrolled, and all of it when it fits without scrolling.
 */
export function readShare(offset: number, contentHeight: number, viewHeight: number): number {
  if (contentHeight === 0) return 0;
  const scrollable = contentHeight - viewHeight;
  if (scrollable <= 0) return 1;
  return Math.min(1, Math.max(0, offset / scrollable));
}

/** How close to the end the page may stop and still count as read to the end, in dp. */
const endSlack = 8;

/**
 * Whether the learner has scrolled to the end of a lesson, or the lesson fits
 * on the screen (SWR-APP-185), once the page has been measured.
 */
export function atLessonEnd(offset: number, contentHeight: number, viewHeight: number): boolean {
  if (contentHeight === 0 || viewHeight === 0) return false;
  return offset >= contentHeight - viewHeight - endSlack;
}

/** What the latest check of a moment showed, as the dialog of its state tells it (C34, SWR-APP-184). */
export interface CheckOutcome {
  /** The right answers of the latest whole check, and its questions. Both are 0 before the first check. */
  right: number;
  total: number;
  /** The questions answered wrong, in the order of the check, without their answers. */
  missed: CheckQuestion[];
}

/**
 * The outcome of the latest check of a moment from its answers. A question
 * that the lesson no longer has, because a newer version of the lesson
 * changed its check, is counted but not listed.
 */
export function checkOutcome(
  answers: readonly StoredCheckAnswer[] | undefined,
  check: readonly CheckQuestion[],
): CheckOutcome {
  if (answers === undefined) return { right: 0, total: 0, missed: [] };
  const wrong = new Set(
    answers.filter((answer) => !answer.correct).map((answer) => answer.question),
  );
  return {
    right: answers.filter((answer) => answer.correct).length,
    total: answers.length,
    missed: check.filter((question) => wrong.has(question.id)),
  };
}
