// Today's session in the free version (SWR-APP-266, D-193). The plan is made
// for the whole package, so some of its steps come with Hela vägen. The learner
// gets those that the free version has first, then what is left to try in it,
// and last the steps that come with Hela vägen, each with its lock.
import { freeMoments, type PlanStep } from '@teoriproffs/core';
import {
  answerEvents,
  publishedMoments,
  type Database,
  type InstalledRelease,
} from '@teoriproffs/local-store';

import type { Offer } from '../access/offer';
import { examsOf } from '../exam/exams';
import { countAnswered, openQuestionsOf, practiceQuestionsOf } from '../practice/offeredQuestions';

/** What the free version has for the plan. */
export interface FreeVersion {
  /** The IDs of the free moments. */
  moments: ReadonlySet<string>;
  /** The IDs of the questions that the learner may answer again. */
  questions: ReadonlySet<string>;
  /** How many of the free questions the learner has not answered. */
  newQuestions: number;
  /** The free exam, and whether the learner has handed one in. */
  exam: { questions: number; minutes: number; taken: boolean };
}

/** What the free version has for the plan, from the device, or undefined for a learner with another offer. */
export function freeVersionOf(
  db: Database,
  { package: packageId, definition: { freeTier } }: InstalledRelease,
  offer: Offer,
): FreeVersion | undefined {
  if (offer !== 'free tier' || freeTier === undefined) return undefined;
  const free = practiceQuestionsOf(db, packageId, offer);
  return {
    moments: freeMoments(publishedMoments(db, packageId)),
    questions: new Set(openQuestionsOf(db, packageId, offer).map((question) => question.id)),
    newQuestions: free.length - countAnswered(free, answerEvents(db, packageId)),
    exam: {
      questions: freeTier.examFormat.questions,
      minutes: freeTier.examFormat.timeLimitMinutes,
      taken: examsOf(db, packageId, true).length > 0,
    },
  };
}

/** A step as the learner meets it, and whether it comes with Hela vägen. */
export interface OfferedStep {
  step: PlanStep;
  locked: boolean;
}

/** As much of the step as the free version has, or the whole step locked when it has nothing of it. */
function offeredStep(step: PlanStep, free: FreeVersion): OfferedStep {
  const locked = { step, locked: true };
  const open = (step: PlanStep) => ({ step, locked: false });
  switch (step.kind) {
    case 'moment':
      return free.moments.has(step.moment) ? open(step) : locked;
    case 'checks': {
      const moments = step.moments.filter((id) => free.moments.has(id));
      return moments.length === 0 ? locked : open({ ...step, moments });
    }
    case 'mistakes':
    case 'weak': {
      const questions = step.questions.filter((id) => free.questions.has(id));
      return questions.length === 0 ? locked : open({ ...step, questions });
    }
    case 'warm-up':
    case 'repetition':
    case 'questions': {
      const most = step.kind === 'questions' ? free.newQuestions : free.questions.size;
      const questions = Math.min(step.questions, most);
      return questions === 0 ? locked : open({ ...step, questions });
    }
    case 'exam':
      return free.exam.taken ? locked : open(step);
  }
}

/** What is left to try in the free version: its questions, and then its exam. */
function leftToTry(free: FreeVersion): OfferedStep[] {
  if (free.newQuestions > 0) {
    return [{ step: { kind: 'questions', questions: free.newQuestions }, locked: false }];
  }
  return free.exam.taken ? [] : [{ step: { kind: 'exam' }, locked: false }];
}

/**
 * The steps in the order in which the learner takes them: the plan's own
 * order with the whole package, and in the free version those that it has
 * first, or what is left to try in it when it has none of them.
 *
 * @param tries Whether the plan may add what is left to try, which it does not on the test day (SWR-APP-180).
 */
export function offeredSteps(
  steps: readonly PlanStep[],
  free: FreeVersion | undefined,
  tries: boolean,
): OfferedStep[] {
  if (free === undefined) return steps.map((step) => ({ step, locked: false }));
  const offered = steps.map((step) => offeredStep(step, free));
  const open = offered.filter(({ locked }) => !locked);
  return [
    ...(open.length === 0 && tries ? leftToTry(free) : open),
    ...offered.filter(({ locked }) => locked),
  ];
}
