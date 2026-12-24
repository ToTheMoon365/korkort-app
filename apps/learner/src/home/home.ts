// What Home (S01) shows, from what the app knows: where the learner stands,
// the days to the test, how far the plan has come and the next step over
// Börja. WP-136 (#302) chooses the next step by its chart once Din plan
// gives the moment of now.
import type { AreaReadiness, LikelyScore, ReadinessData } from '@teoriproffs/core';

import type { Book, BookMoment } from '../book/book';
import { daysUntil } from '../dates';
import type { Level } from '../newLearner/answers';

/** The answers after which Home shows the likely score (SWR-APP-175). */
export const likelyScoreFrom = 20;

/** Where the learner stands, on the card on top of Home. */
export type Standing =
  /** Before the 20th answer: how many answers are left until the likely score. */
  | { kind: 'first'; left: number; answers: number }
  /** Before it in the free version, whose questions are too few for the likely score: premium shows it (SWR-APP-266). */
  | { kind: 'premium' }
  /**
   * After the 20th answer in a package that cannot assemble an exam, such as
   * the preview of the drafts, whose likely score has no exam to stand for.
   */
  | { kind: 'unknown' }
  /**
   * The likely score with its range, against the scored questions and the
   * pass mark, and the test area where the learner is weakest now, which the
   * door of Övning names (D-163).
   */
  | {
      kind: 'score';
      expected: number;
      low: number;
      high: number;
      scored: number;
      passMark: number;
      weakest: string | undefined;
    };

/**
 * The answers that count towards the likely score (SWR-APP-175). Every answer
 * does, also a new one to a question that the learner has had before, so the
 * count moves with everything that the learner does (D-201). The free version
 * has too few questions for a score, so there each question counts once,
 * however often the learner repeats it (D-193).
 */
export function answersTowards(
  { answers, answered }: Pick<ReadinessData, 'answers' | 'answered'>,
  free: boolean,
): number {
  return free ? answered : answers;
}

/**
 * Where the learner stands after `answers` that count (`answersTowards`): the
 * likely score with its range from the 20th answer, and before it how many
 * answers are left (SWR-APP-175). `estimate` runs only when it is shown, and
 * is undefined when the package cannot assemble an exam of the format.
 *
 * @param free Whether the learner has the free version, whose questions never reach the likely score.
 */
export function standingOf(
  answers: number,
  estimate: (() => LikelyScore) | undefined,
  format: { scored: number; passMark: number },
  free = false,
): Standing {
  if (answers < likelyScoreFrom) {
    return free ? { kind: 'premium' } : { kind: 'first', left: likelyScoreFrom - answers, answers };
  }
  if (estimate === undefined) return { kind: 'unknown' };
  const { expected, low, high, areas } = estimate();
  return {
    kind: 'score',
    expected: Math.round(expected),
    low,
    high,
    scored: format.scored,
    passMark: format.passMark,
    weakest: weakestOf(areas),
  };
}

/** The test area with the lowest expected share, the first of them when two are as low. */
export function weakestOf(areas: readonly AreaReadiness[]): string | undefined {
  let weakest: AreaReadiness | undefined;
  for (const area of areas) {
    if (weakest === undefined || area.expectedShare < weakest.expectedShare) weakest = area;
  }
  return weakest?.testArea;
}

/** How far the ring round the learner's card has filled: the share of the scored questions of the likely score. */
export function ringShare(standing: Standing): number {
  return standing.kind === 'score' ? Math.min(1, standing.expected / standing.scored) : 0;
}

/** The learner's test day, from the answer of S31. */
export type TestDay =
  { kind: 'none' } | { kind: 'days'; days: number } | { kind: 'today' } | { kind: 'passed' };

/** The test day `test`, such as 2027-03-14 or an empty string, seen from `now`. */
export function testDayOf(test: string, now = new Date()): TestDay {
  if (test === '') return { kind: 'none' };
  const days = daysUntil(test, now);
  if (days > 0) return { kind: 'days', days };
  return days === 0 ? { kind: 'today' } : { kind: 'passed' };
}

/** The share of the plan's moments that the learner has understood, from 0 to 1. */
export function planShare(book: Book): number {
  if (book.momentCount === 0) return 0;
  const understood = book.chapters.reduce((sum, chapter) => sum + chapter.understood, 0);
  return understood / book.momentCount;
}

/** The moments that the learner has not understood after a check: to read again. */
export function toReadAgain(book: Book): number {
  return book.chapters
    .flatMap((chapter) => chapter.moments)
    .filter((item) => item.state === 'partly understood' || item.state === 'not understood').length;
}

/** The next step over Börja, and why it comes now (SWR-APP-158, SWR-APP-170). */
export type NextStep =
  /** A moment's lesson: the plan's first, the plan's next, or one whose check showed a gap. */
  | { kind: 'lesson'; moment: BookMoment; reason: 'first' | 'next' | 'gap' }
  /**
   * Practice with questions from all test areas: the first step of a learner
   * who has studied some, more practice when every moment that the learner
   * may read is understood, or practice when the release has no lessons yet.
   */
  | { kind: 'practice'; reason: 'level' | 'more' | 'all' }
  /** An exam simulation: the first step of a learner whose test is soon. */
  | { kind: 'exam' };

/**
 * The next step. Before the first answer and the first check, it is the
 * first step that the level gives (SWR-APP-158): the plan's first moment for
 * "just begun" and a learner who skipped the question, questions from all
 * test areas for "studied some", and an exam simulation for "test soon".
 * After it, it is the lesson that Boken gives to read next, the first moment
 * of the plan that the learner has not understood, and practice when every
 * moment that the learner may read is understood.
 */
export function nextStepOf({
  level,
  started,
  book,
}: {
  level: Level | '';
  /** Whether the learner has answered a question or a check of the package. */
  started: boolean;
  book: Book;
}): NextStep {
  if (!started && level === 'some') return { kind: 'practice', reason: 'level' };
  if (!started && level === 'soon') return { kind: 'exam' };
  const readable = book.chapters
    .flatMap((chapter) => chapter.moments)
    .filter((item) => item.lock === 'open' && item.hasLesson)
    .sort((a, b) => a.moment.plan - b.moment.plan);
  const first = readable[0];
  if (first === undefined) return { kind: 'practice', reason: started ? 'all' : 'level' };
  if (!started) return { kind: 'lesson', moment: first, reason: 'first' };
  const next = readable.find((item) => item.state !== 'understood');
  if (next === undefined) return { kind: 'practice', reason: 'more' };
  return {
    kind: 'lesson',
    moment: next,
    reason: next.state === 'not done' ? (next === first ? 'first' : 'next') : 'gap',
  };
}
