// What Din plan (S32) shows of the plan, from the facts of the device
// (planFacts.ts): the head, the phase and today's session. The texts come in
// the components; these rules hold no words, so that the unit tests check
// them in any language.
import {
  planRules,
  questionsFromAllAreas,
  repetitionQuestions,
  startsWithLesson,
  stepMinutes,
  warmUpQuestions,
  type AnswerEvent,
  type ExamQuestion,
  type MomentState,
  type Plan,
  type PlanPhase,
  type PlanStep,
  type Random,
} from '@teoriproffs/core';

import { weakestOf } from '../home/home';
import type { Part } from '../home/parts';
import type { PracticeScope } from '../practice/session';

import { offeredSteps } from './freePlan';
import type { DoneToday, PlanFacts } from './planFacts';

/** The five phases in the order in which a learner meets them (SWR-APP-191, SWR-APP-192). */
export const phases = [
  'getting started',
  'moments',
  'exam training',
  'keeping in form',
  'test day',
] as const satisfies readonly PlanPhase[];

/**
 * The title of Din plan, the first that applies (SWR-APP-194, D-167): the
 * wish of good luck on the test day, that the learner is provklar, the test
 * date, and that the learner has no test date.
 */
type Title = 'test day' | 'provklar' | 'date' | 'none';

export interface Head {
  title: Title;
  /** The days to the test, while there is a test date. */
  daysLeft: number | undefined;
  /** The day since when the learner is provklar, while the learner is. */
  provklarSince: number | undefined;
  /**
   * The pause (C40, SWR-APP-193): the last day of study, how many days ago
   * it was, and the minutes of today's session.
   */
  pause: { lastStudyDay: number; daysAgo: number; minutes: number } | undefined;
}

/** The head of Din plan. It says what holds now and never forecasts (D-167). */
export function headOf(facts: PlanFacts): Head {
  const { plan, today, testDay, provklarSince, lastStudyDay } = facts;
  const title: Title =
    testDay === today
      ? 'test day'
      : plan.provklar
        ? 'provklar'
        : testDay === undefined
          ? 'none'
          : 'date';
  return {
    title,
    daysLeft: testDay === undefined ? undefined : testDay - today,
    provklarSince,
    pause:
      plan.paused && lastStudyDay !== undefined
        ? { lastStudyDay, daysAgo: today - lastStudyDay, minutes: sessionMinutes(facts) }
        : undefined,
  };
}

/** The minutes of today's session as the pause states them: the daily goal, or on the test day the warm-up. */
function sessionMinutes({ plan, today, testDay }: PlanFacts): number {
  if (testDay !== today) return plan.goal.minutes;
  return Math.round(plan.session.reduce((sum, step) => sum + stepMinutes(step, plan.times), 0));
}

export interface PhaseView {
  /** Its place among the five phases, from 0. */
  index: number;
  /**
   * How far the learner has come in it, from 0 to 1 (SWR-APP-192): the
   * answers out of 20 in Kom igång, the moments understood in Momenten, the
   * days of the exam training gone in Provträning, and in full in Håll
   * formen and Provdagen. Without a test date the exam training has no days,
   * so it shows the moments understood.
   */
  share: number;
}

export function phaseOf(facts: {
  plan: Pick<Plan, 'phase' | 'answers'>;
  today: number;
  testDay: number | undefined;
  moments: readonly { id: string }[];
  states: ReadonlyMap<string, MomentState>;
}): PhaseView {
  const { plan, today, testDay, moments, states } = facts;
  const index = phases.indexOf(plan.phase);
  const understood =
    moments.length === 0
      ? 0
      : moments.filter((moment) => states.get(moment.id) === 'understood').length / moments.length;
  const share = (() => {
    switch (plan.phase) {
      case 'getting started':
        return plan.answers / planRules.answersForOrder;
      case 'moments':
        return understood;
      case 'exam training':
        return testDay === undefined
          ? understood
          : (planRules.examTrainingDays - (testDay - today)) / planRules.examTrainingDays;
      default:
        return 1;
    }
  })();
  return { index, share: Math.min(1, Math.max(0, share)) };
}

/** A row of today's session (C41). */
export type SessionRow =
  /**
   * A planned step, with its minutes; the first is the step that Börja
   * starts. A locked one comes with Hela vägen (SWR-APP-266).
   */
  | { kind: 'planned'; step: PlanStep; minutes: number; first: boolean; locked: boolean }
  /** A step that the learner did today. */
  | { kind: 'done'; done: DoneToday };

export interface SessionView {
  rows: SessionRow[];
  /** The minutes that the learner has studied today. */
  studied: number;
  goal: number;
  /** Whether it is the test day, when the session is the warm-up without the daily goal (SWR-APP-190). */
  testDay: boolean;
  /** Whether today's session is done (SWR-APP-187). */
  finished: boolean;
  /** Once the session is done, the next step for a learner who wants more, with its minutes. */
  more: { step: PlanStep; minutes: number } | undefined;
  /** The minutes of the exam simulation that comes the next day, when one would follow the session. */
  examTomorrow: number | undefined;
  /** The step that the button at the foot starts: the first planned step, or the step for more. */
  start: PlanStep | undefined;
  /** Whether that step comes with Hela vägen, so that the button says what opens it (SWR-APP-266). */
  startLocked: boolean;
  /** The steps done today as one row, Gjort idag, once two or more are done (D-169). */
  fold: DoneFold | undefined;
}

/** From how many steps done today they fold into one row (D-169). */
const foldFrom = 2;

/** The states that a check gives, in the order in which the row of the steps done counts them. */
const checkStates = [
  'understood',
  'partly understood',
  'not understood',
] as const satisfies readonly MomentState[];

/** The steps done today as one row, Gjort idag (D-169, SWR-APP-205). */
export interface DoneFold {
  /** How many steps are done today. */
  count: number;
  /** How many checks gave each state, in the order of checkStates, without the states that none gave. */
  states: { state: (typeof checkStates)[number]; count: number }[];
  /** The part of the latest step, whose drawing stands in front. */
  front: Part;
  /** The part done before it, or the same part when every step was done there. */
  back: Part;
}

/** The part of the app where a step done today was done. */
export function partOfDone(done: DoneToday): Part {
  if (done.kind === 'check') return 'book';
  return done.activity === 'exam' ? 'exam' : 'practice';
}

/**
 * The steps done today as one row once two or more are done (D-169): how
 * many, what their checks gave, and the parts of the latest two. The steps
 * come in the order in which they began, so the latest is the last.
 */
export function foldOf(done: readonly DoneToday[]): DoneFold | undefined {
  if (done.length < foldFrom) return undefined;
  const parts: Part[] = [];
  for (const step of [...done].reverse()) {
    const part = partOfDone(step);
    if (!parts.includes(part)) parts.push(part);
  }
  const [front = 'book', back = front] = parts;
  return {
    count: done.length,
    states: checkStates.flatMap((state) => {
      const count = done.filter((step) => step.kind === 'check' && step.state === state).length;
      return count === 0 ? [] : [{ state, count }];
    }),
    front,
    back,
  };
}

/**
 * Today's session as Din plan shows it (C41, SWR-APP-190): the steps done
 * today, which fold into one row from the second (D-169), then the planned
 * steps, with the steps of repetition of a learner who is provklar as one
 * step (D-168). The free version has the steps that it holds first, and those
 * that come with Hela vägen last (SWR-APP-266). While an exam simulation is in
 * progress, the session is that exam, which the button continues.
 */
export function sessionOf(facts: PlanFacts): SessionView {
  const { plan, today, testDay, free } = facts;
  const minutes = (step: PlanStep) => Math.round(stepMinutes(step, plan.times));
  const offered = (steps: readonly PlanStep[]) => offeredSteps(steps, free, testDay !== today);
  const finished = facts.examInProgress === undefined && plan.session.length === 0;
  const planned =
    facts.examInProgress !== undefined
      ? [{ step: { kind: 'exam' } as const, locked: false }]
      : finished
        ? []
        : offered(joinRepetition(plan.session));
  const [next] = finished ? offered(plan.following === undefined ? [] : [plan.following]) : [];
  const start = planned[0] ?? next;
  return {
    rows: [
      ...facts.doneToday.map((done): SessionRow => ({ kind: 'done', done })),
      ...planned.map(({ step, locked }, index): SessionRow => ({
        kind: 'planned',
        step,
        minutes: minutes(step),
        first: index === 0,
        locked,
      })),
    ],
    studied: Math.round(plan.studiedToday),
    goal: plan.goal.minutes,
    testDay: testDay === today,
    finished,
    more: next === undefined ? undefined : { step: next.step, minutes: minutes(next.step) },
    // The free version has one short exam, which comes when it is left to try.
    examTomorrow:
      !finished && free === undefined && plan.following?.kind === 'exam'
        ? minutes(plan.following)
        : undefined,
    start: start?.step,
    startLocked: start?.locked === true,
    fold: foldOf(facts.doneToday),
  };
}

/** The steps of repetition that follow each other, as one step with all their questions (D-168). */
function joinRepetition(steps: readonly PlanStep[]): PlanStep[] {
  const joined: PlanStep[] = [];
  for (const step of steps) {
    const last = joined.at(-1);
    if (step.kind === 'repetition' && last?.kind === 'repetition') {
      joined[joined.length - 1] = {
        kind: 'repetition',
        questions: last.questions + step.questions,
      };
    } else {
      joined.push(step);
    }
  }
  return joined;
}

/** The day of the latest exam simulation, as the steps of its mistakes name it. */
export type ExamDay = 'today' | 'yesterday' | 'earlier';

export function examDayOf(facts: Pick<PlanFacts, 'latestExamDay' | 'today'>): ExamDay {
  const day = facts.latestExamDay;
  return day === facts.today ? 'today' : day === facts.today - 1 ? 'yesterday' : 'earlier';
}

/**
 * Why the plan has a step in today's session (SWR-APP-207, D-170), from the
 * learner's data: the facts that put it there, and never a forecast (D-167).
 */
export type StepReason =
  /** A moment not done in the learner's weakest test area, while the plan ranks the moments by area. */
  | { kind: 'weakest area'; area: string; lesson: boolean }
  /** A moment not done in another test area, while the plan ranks the moments by area. */
  | { kind: 'area order'; area: string; lesson: boolean }
  /** A moment not done, before the plan ranks the moments by area. */
  | { kind: 'plan order'; lesson: boolean }
  /** A moment that has a check, by what its latest check showed. */
  | {
      kind: 'check showed';
      state: Exclude<MomentState, 'not done'>;
      lesson: boolean;
    }
  | { kind: 'mistakes'; day: ExamDay }
  | { kind: 'checks'; day: ExamDay }
  /** An exam simulation, the one in progress, or the one that the learner's level asks for (SWR-APP-319). */
  | { kind: 'exam'; ongoing: boolean; asked: boolean }
  | { kind: 'questions' }
  /** The warm-up, on the test day or after a pause. */
  | { kind: 'warm-up'; testDay: boolean }
  | { kind: 'repetition' }
  | { kind: 'weak' };

/** The reason of a step of today's session (SWR-APP-207). */
export function reasonOf(step: PlanStep, facts: PlanFacts): StepReason {
  switch (step.kind) {
    case 'moment': {
      const state = facts.states.get(step.moment) ?? 'not done';
      if (state !== 'not done') return { kind: 'check showed', state, lesson: step.lesson };
      const area = facts.moments.find((moment) => moment.id === step.moment)?.testArea;
      if (!facts.plan.order.byArea || area === undefined) {
        return { kind: 'plan order', lesson: step.lesson };
      }
      return {
        kind: area === weakestOf(facts.plan.likely.areas) ? 'weakest area' : 'area order',
        area,
        lesson: step.lesson,
      };
    }
    case 'mistakes':
    case 'checks':
      return { kind: step.kind, day: examDayOf(facts) };
    case 'exam':
      return {
        kind: 'exam',
        ongoing: facts.examInProgress !== undefined,
        asked: facts.examAsked,
      };
    case 'warm-up':
      return { kind: 'warm-up', testDay: facts.testDay === facts.today };
    case 'questions':
    case 'repetition':
    case 'weak':
      return { kind: step.kind };
  }
}

/**
 * How many of the questions of an exam's mistakes belong to each test area,
 * the most first, and on a tie in the order of the package's test areas
 * (SWR-APP-208).
 */
export function mistakesByArea(
  questions: readonly string[],
  areaOf: ReadonlyMap<string, string>,
  order: readonly string[],
): { area: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const question of questions) {
    const area = areaOf.get(question);
    if (area !== undefined) counts.set(area, (counts.get(area) ?? 0) + 1);
  }
  const place = (area: string) => {
    const index = order.indexOf(area);
    return index === -1 ? order.length : index;
  };
  return [...counts]
    .map(([area, count]) => ({ area, count }))
    .sort((a, b) => (a.count === b.count ? place(a.area) - place(b.area) : b.count - a.count));
}

/**
 * Whether a row of today's session opens something on a tap (D-170): a
 * planned step its sheet (SWR-APP-206), a moment done what its state means,
 * and an exam simulation submitted today its review (SWR-APP-209). Other
 * steps done have nothing to open.
 */
export function opensOnTap(row: SessionRow): boolean {
  return row.kind === 'planned' || row.done.kind === 'check' || row.done.activity === 'exam';
}

/** A moment on the road, as the step that starts it, with its minutes and its test area. */
export interface RoadMoment {
  step: Extract<PlanStep, { kind: 'moment' }>;
  minutes: number;
  testArea: string;
  /** Whether it comes with Hela vägen (SWR-APP-266). */
  locked: boolean;
}

/** The road of the plan (SWR-APP-165, D-166). */
export interface RoadView {
  /** The moments of the plan. */
  total: number;
  understood: number;
  partly: number;
  not: number;
  now: RoadMoment | undefined;
  /** The next moments not done after the moment of now, in the order of the day. */
  ahead: RoadMoment[];
  /** The moments not done after those. */
  more: number;
  /**
   * The test day with the days left to it, and the day from which the exam
   * training runs, when that day is still ahead.
   */
  test: { day: number; daysLeft: number; trainingFrom: number | undefined } | undefined;
}

/** How many moments the road names after the moment of now. */
const roadAhead = 4;

/**
 * The road of the plan (SWR-APP-165): the moments behind the car counted by
 * their states, the moment of now, the next four moments not done in the
 * order of the day, how many follow them, and the test day. A moment starts
 * as Börja starts the moment of now (SWR-APP-168).
 */
export function roadOf(facts: PlanFacts): RoadView | undefined {
  const { plan, moments, states } = facts;
  if (moments.length === 0) return undefined;
  const stateOf = (id: string): MomentState => states.get(id) ?? 'not done';
  const count = (state: MomentState) =>
    moments.filter((moment) => stateOf(moment.id) === state).length;
  const roadMoment = (id: string): RoadMoment[] => {
    const moment = moments.find((candidate) => candidate.id === id);
    if (moment === undefined) return [];
    const step = {
      kind: 'moment',
      moment: id,
      lesson: startsWithLesson(facts.level, stateOf(id)),
    } as const;
    return [
      {
        step,
        minutes: Math.round(stepMinutes(step, plan.times)),
        testArea: moment.testArea,
        locked: facts.free !== undefined && !facts.free.moments.has(id),
      },
    ];
  };
  const notDone = plan.order.ranking.filter(
    (id) => id !== plan.momentOfNow && stateOf(id) === 'not done',
  );
  const ahead = notDone.slice(0, roadAhead).flatMap(roadMoment);
  const daysLeft = facts.testDay === undefined ? undefined : facts.testDay - facts.today;
  return {
    total: moments.length,
    understood: count('understood'),
    partly: count('partly understood'),
    not: count('not understood'),
    now: plan.momentOfNow === undefined ? undefined : roadMoment(plan.momentOfNow)[0],
    ahead,
    more: Math.max(0, notDone.length - roadAhead),
    test:
      facts.testDay === undefined || daysLeft === undefined || daysLeft < 0
        ? undefined
        : {
            day: facts.testDay,
            daysLeft,
            trainingFrom:
              daysLeft > planRules.examTrainingDays
                ? facts.testDay - planRules.examTrainingDays
                : undefined,
          },
  };
}

/**
 * The practice of a step that practises questions (S32): the questions that
 * the plan named, or the warm-up, the repetition and the first questions of a
 * learner who has studied some, filled from the questions that the learner
 * may practise when the step starts. Undefined for a moment, its checks and
 * an exam simulation.
 */
export function practiceOf(
  step: PlanStep,
  offered: readonly ExamQuestion[],
  events: readonly AnswerEvent[],
  now: number,
  random: Random,
): PracticeScope | undefined {
  const fill = { scope: offered, events, now };
  switch (step.kind) {
    case 'weak':
    case 'mistakes':
      return { kind: 'step', step: step.kind, questions: step.questions };
    case 'warm-up':
      return {
        kind: 'step',
        step: 'warm-up',
        questions: warmUpQuestions(fill, random, step.questions),
      };
    case 'repetition':
      return {
        kind: 'step',
        step: 'repetition',
        questions: repetitionQuestions(fill, random, step.questions),
      };
    case 'questions':
      return {
        kind: 'step',
        step: 'questions',
        questions: questionsFromAllAreas(offered, events, random, step.questions),
      };
    default:
      return undefined;
  }
}
