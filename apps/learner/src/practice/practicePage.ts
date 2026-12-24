// What Övning (S43) shows, from what the app knows (D-175): the practice that
// the card on top names and the page's button starts, and the test areas of
// Dina områden. The screen holds no rules of its own, so the unit tests check
// these.
import type { AreaReadiness } from '@teoriproffs/core';

import { likelyScoreFrom } from '../home/home';

import type { PracticeScope } from './session';

/** What the card on top of Övning names, which the page's button starts (SWR-APP-213). */
type PracticeCard =
  /** Before the 20th answer: questions from every test area, and the answers so far of the 20. */
  | { kind: 'first'; answers: number; of: number }
  /** Before it in the free version, whose few questions never reach the 20: the free questions answered (SWR-APP-266). */
  | { kind: 'free'; answered: number; of: number }
  /**
   * After the 20th answer in a package whose test areas the app cannot
   * estimate, such as a preview without questions in every area: questions
   * from every test area.
   */
  | { kind: 'mixed' }
  /** The test area with the lowest expected share of right answers that the learner may practise. */
  | { kind: 'weakest'; testArea: string; share: number }
  /** Every test area at or over the pass mark's share: a whole exam. */
  | { kind: 'ready'; areas: number };

/** A test area of Dina områden (SWR-APP-214). */
export interface PracticeArea {
  id: string;
  /** The questions of the area that the learner may practise. */
  questions: number;
  /** The expected share of right answers, from 0 to 1, from the 20th answer on. */
  share: number | undefined;
}

export interface PracticePageFacts {
  /** The IDs of the package's test areas, in the package's order. */
  testAreas: readonly string[];
  /** The test area of each question that the learner may practise (SWR-APP-096). */
  offered: readonly { testArea: string }[];
  /** The learner's answers that count towards the likely score (`answersTowards`). */
  answers: number;
  /** In the free version, how many of the questions that the learner may practise they have answered. */
  freeAnswered?: number;
  /**
   * The expected share of each test area, from the estimate behind the
   * likely score (SWR-APP-175), or undefined when the package cannot
   * assemble an exam, whose likely score it would stand for.
   */
  estimate: readonly AreaReadiness[] | undefined;
  /** The pass mark's share of the scored questions, from 0 to 1. */
  pass: number;
}

export interface PracticePage {
  card: PracticeCard;
  /** What the page's button starts: a practice session, or the start of an exam. */
  start: PracticeScope | 'exam';
  /** The test areas of Dina områden, in the order in which the page lists them. */
  areas: PracticeArea[];
}

/**
 * Övning from the facts: before the 20th answer, questions from every test
 * area and the areas in the package's order with their questions; then the
 * areas by their expected share, the lowest first, and on top the lowest
 * that has questions to practise, or a whole exam once every area is at or
 * over the pass mark's share.
 */
export function practicePageOf(facts: PracticePageFacts): PracticePage {
  const counts = new Map<string, number>();
  for (const question of facts.offered) {
    counts.set(question.testArea, (counts.get(question.testArea) ?? 0) + 1);
  }
  const shares =
    facts.answers >= likelyScoreFrom && facts.estimate !== undefined
      ? new Map(facts.estimate.map((area) => [area.testArea, area.expectedShare]))
      : undefined;
  const inOrder = facts.testAreas.map((id) => ({
    id,
    questions: counts.get(id) ?? 0,
    share: shares?.get(id),
  }));
  if (shares === undefined) {
    return {
      card:
        facts.answers >= likelyScoreFrom
          ? { kind: 'mixed' }
          : facts.freeAnswered === undefined
            ? { kind: 'first', answers: facts.answers, of: likelyScoreFrom }
            : { kind: 'free', answered: facts.freeAnswered, of: facts.offered.length },
      start: { kind: 'all' },
      areas: inOrder,
    };
  }
  // The lowest share first; areas as low as each other, and areas without a
  // share, keep the package's order.
  const areas = inOrder
    .map((area, place) => ({ area, place }))
    .sort((a, b) => {
      const lower = (a.area.share ?? 2) - (b.area.share ?? 2);
      return lower === 0 ? a.place - b.place : lower;
    })
    .map(({ area }) => area);
  const estimated = areas.filter((area) => area.share !== undefined);
  if (estimated.length > 0 && estimated.every((area) => (area.share ?? 0) >= facts.pass)) {
    return { card: { kind: 'ready', areas: estimated.length }, start: 'exam', areas };
  }
  const weakest = areas.find((area) => area.share !== undefined && area.questions > 0);
  if (weakest?.share === undefined) {
    return { card: { kind: 'mixed' }, start: { kind: 'all' }, areas };
  }
  return {
    card: { kind: 'weakest', testArea: weakest.id, share: weakest.share },
    start: { kind: 'area', testArea: weakest.id },
    areas,
  };
}
