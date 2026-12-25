// The plan of Din plan (D-153, D-155, D-165, D-166, D-167): it reads the
// learner's data after every step, wherever the learner took the step, and
// guides the learner to their weak spots. It orders the moments, proposes the
// next step and today's session, and sets the daily goal from the work that
// the data shows is left. It never forecasts and never guesses (D-167). Days
// are whole local days counted from any fixed day, so that the app decides
// where a day begins and the core only counts.

import { questionRecords, type AnswerEvent, type QuestionRecord } from './answers.ts';
import type { ExamFormat, ExamQuestion } from './exam.ts';
import { byLastHad, inMixedOrder, repeatGap, ruleByRule, sittingOf } from './mix.ts';
import type { MomentState } from './moments.ts';
import { adaptiveGroups, defaultMasteryThreshold } from './practice.ts';
import { estimateLikelyScore, readinessData, type LikelyScore } from './progress.ts';
import { shuffled, type Random } from './random.ts';
import type { StudyActivity } from './study-time.ts';

/**
 * The numbers of the plan, in one place. They are first estimates without
 * real data, to be set from the data of all learners as it grows (WP-143).
 */
export const planRules = {
  /** The default minutes of a step (SWR-APP-188). */
  lessonMinutes: 6,
  checkMinutes: 2,
  questionMinutes: 0.5,
  /** The learner's own times replace the defaults after 3 of a kind in 14 days (SWR-APP-188). */
  ownTimesAfter: 3,
  ownTimesDays: 14,
  /** The questions of a moment after its check ("Kontroll och 10 frågor"). */
  momentQuestions: 10,
  /** The first step of "studied some": questions from all test areas (SWR-APP-158). */
  firstStepQuestions: 20,
  /** The questions of a warm-up (SWR-APP-180), of the weak questions and of a step when provklar. */
  warmUpQuestions: 10,
  weakQuestions: 10,
  repetitionQuestions: 10,
  /** The answers after which the order follows the test areas (SWR-APP-166, SWR-APP-191). */
  answersForOrder: 20,
  /** Provklar (SWR-APP-171). */
  provklarReadiness: 0.9,
  /** A warm-up after this many days without study (SWR-APP-169). */
  breakDays: 14,
  /** The exam training and its minutes a day (SWR-APP-169, SWR-APP-189). */
  examTrainingDays: 14,
  examTrainingMinutes: 35,
  /** The daily goal (SWR-APP-050). */
  goalStep: 5,
  goalLeast: 10,
  goalMost: 120,
  goalWithoutTestDay: 15,
  /** Today's session (SWR-APP-187). */
  sessionSteps: 4,
  sessionOverGoal: 5,
  /** A pause: no study today or on the 3 days before (SWR-APP-193). */
  pauseDays: 3,
} as const;

const dayMs = 24 * 60 * 60 * 1000;

/** How far the learner has come with the theory, as the learner told it (SWR-APP-155). */
export type PlanLevel = 'begun' | 'some' | 'soon';

/** A moment as the plan needs it. */
export interface PlanMoment {
  id: string;
  testArea: string;
  /** The moment's place in the plan, 1 first. */
  plan: number;
  knowledgePoints: readonly string[];
}

/** A step of the plan (SWR-APP-158, SWR-APP-169). */
export type PlanStep =
  /** A moment: its lesson unless it starts with its check (SWR-APP-168), its check and 10 questions. */
  | { kind: 'moment'; moment: string; lesson: boolean }
  /** The first step of "studied some": questions from all test areas. */
  | { kind: 'questions'; questions: number }
  /** 10 questions whose latest answer was right (SWR-APP-180). */
  | { kind: 'warm-up'; questions: number }
  /** 10 questions, those due for repetition first, when the learner is provklar. */
  | { kind: 'repetition'; questions: number }
  /** The practice of the wrong answers of the latest exam simulation. */
  | { kind: 'mistakes'; questions: readonly string[] }
  /** The checks of the moments behind those wrong answers, as one step. */
  | { kind: 'checks'; moments: readonly string[] }
  /** 10 of the questions due for repetition or answered weakly. */
  | { kind: 'weak'; questions: readonly string[] }
  | { kind: 'exam' };

// The order of the plan and the moment of now

/**
 * Every moment ranked by the plan's order, and when the expected share of
 * correct answers of each test area is given, first by that share, lowest
 * first (SWR-APP-166). A test area without a share comes last.
 */
export function rankMoments(
  moments: readonly PlanMoment[],
  areaShares?: ReadonlyMap<string, number>,
): string[] {
  const share = (moment: PlanMoment): number =>
    areaShares === undefined ? 0 : (areaShares.get(moment.testArea) ?? 2);
  return [...moments]
    .sort((a, b) => {
      const byShare = share(a) - share(b);
      return byShare !== 0 ? byShare : a.plan - b.plan;
    })
    .map((moment) => moment.id);
}

/** The ranking of the moments that holds for a day (SWR-APP-166). */
export interface DayOrder {
  day: number;
  /** Whether the ranking follows the expected shares of the test areas. */
  byArea: boolean;
  ranking: string[];
}

export interface DayOrderRequest {
  today: number;
  moments: readonly PlanMoment[];
  /** The learner's answers to questions of the package. */
  answers: number;
  /** The expected share of correct answers of each test area (SWR-APP-032). */
  areaShares: ReadonlyMap<string, number> | undefined;
}

/**
 * The order of the day (SWR-APP-166). The ranking that was made earlier the
 * same day holds, so that the road keeps still while the learner studies. It
 * is made again on a new day, when the moments of the package changed, and
 * once when the learner reaches 20 answers during the day, since from then
 * the order follows the test areas.
 */
export function orderOfTheDay(kept: DayOrder | undefined, request: DayOrderRequest): DayOrder {
  const byArea = request.answers >= planRules.answersForOrder && request.areaShares !== undefined;
  if (
    kept?.day === request.today &&
    kept.byArea === byArea &&
    sameMoments(kept.ranking, request.moments)
  ) {
    return kept;
  }
  return {
    day: request.today,
    byArea,
    ranking: rankMoments(request.moments, byArea ? request.areaShares : undefined),
  };
}

function sameMoments(ranking: readonly string[], moments: readonly PlanMoment[]): boolean {
  if (ranking.length !== moments.length) return false;
  const ids = new Set(ranking);
  return moments.every((moment) => ids.has(moment.id));
}

/** The moments that are not done, in the order of the day. */
export function notDone(
  ranking: readonly string[],
  states: ReadonlyMap<string, MomentState>,
): string[] {
  return ranking.filter((id) => (states.get(id) ?? 'not done') === 'not done');
}

/**
 * The mean mastery estimate (SWR-APP-024) of the questions of each moment's
 * knowledge points that the learner has answered, and 0 for a moment of which
 * the learner has answered none.
 */
export function momentMastery(
  moments: readonly PlanMoment[],
  questions: readonly ExamQuestion[],
  events: readonly AnswerEvent[],
): Map<string, number> {
  const records = questionRecords(events);
  const byPoint = new Map<string, number[]>();
  for (const question of questions) {
    const mastery = records.get(question.id)?.mastery;
    if (mastery === undefined) continue;
    const list = byPoint.get(question.knowledgePoint) ?? [];
    list.push(mastery);
    byPoint.set(question.knowledgePoint, list);
  }
  return new Map(
    moments.map((moment) => {
      const values = moment.knowledgePoints.flatMap((point) => byPoint.get(point) ?? []);
      return [moment.id, values.length === 0 ? 0 : mean(values)];
    }),
  );
}

export interface MomentOfNowRequest {
  moments: readonly PlanMoment[];
  states: ReadonlyMap<string, MomentState>;
  /** The ranking of the day (`orderOfTheDay`). */
  ranking: readonly string[];
  /** The mean mastery of each moment (`momentMastery`). */
  mastery: ReadonlyMap<string, number>;
}

/**
 * The moment of now (SWR-APP-167): the first moment not done in the order of
 * the day; when every moment is done, the first in the plan's order that is
 * partly understood or not understood; and otherwise the moment with the
 * lowest mean mastery, the earlier in the plan on a tie.
 */
export function momentOfNow(request: MomentOfNowRequest): string | undefined {
  const { moments, states, ranking, mastery } = request;
  const first = notDone(ranking, states)[0];
  if (first !== undefined) return first;
  const inPlan = [...moments].sort((a, b) => a.plan - b.plan);
  const gap = inPlan.find((moment) => {
    const state = states.get(moment.id);
    return state === 'partly understood' || state === 'not understood';
  });
  if (gap !== undefined) return gap.id;
  let lowest: PlanMoment | undefined;
  for (const moment of inPlan) {
    if (lowest === undefined || (mastery.get(moment.id) ?? 0) < (mastery.get(lowest.id) ?? 0)) {
      lowest = moment;
    }
  }
  return lowest?.id;
}

// ---------------------------------------------------------------------------
// Provklar and the likely score: the state now, from the data

/**
 * Whether the learner is provklar (SWR-APP-171): the readiness estimate has
 * the answers that it needs (SWR-APP-033) and is at least 0.9.
 */
export function isProvklar(needed: number, probability: number): boolean {
  return needed === 0 && probability >= planRules.provklarReadiness;
}

/**
 * Whether the likely score has reached the pass mark (SWR-APP-169,
 * SWR-APP-191): the expected score, as Home shows it rounded, is at least the
 * pass mark. The likely score counts from the 20th answer (SWR-APP-175).
 */
export function likelyAtPassMark(
  likely: LikelyScore,
  format: ExamFormat,
  answers: number,
): boolean {
  return answers >= planRules.answersForOrder && Math.round(likely.expected) >= format.passMark;
}

// Minutes, the daily goal, the phase and the status

/** The minutes of each kind of step for this learner (SWR-APP-188). */
export interface StepTimes {
  lesson: number;
  check: number;
  question: number;
  exam: number;
}

/** An activity that the learner did, with its study time (SWR-APP-173). */
export interface DoneActivity {
  activity: StudyActivity;
  day: number;
  minutes: number;
  /** The questions answered, for a practice session, a warm-up or an exam. */
  questions?: number;
}

const practiceKinds: ReadonlySet<StudyActivity> = new Set([
  'practice',
  'warm-up',
  'mistakes',
  'saved',
]);

/**
 * The minutes of a lesson, a check, a question of practice and an exam
 * simulation (SWR-APP-188): the defaults, and for each kind of which the
 * learner did at least 3 in the last 14 days, the learner's mean.
 */
export function stepTimes(
  format: ExamFormat,
  activities: readonly DoneActivity[],
  today: number,
): StepTimes {
  const recent = activities.filter(
    (done) => done.day > today - planRules.ownTimesDays && done.day <= today,
  );
  const own = (kinds: ReadonlySet<StudyActivity>, perQuestion: boolean): number | undefined => {
    const done = recent.filter(
      (activity) => kinds.has(activity.activity) && (!perQuestion || (activity.questions ?? 0) > 0),
    );
    if (done.length < planRules.ownTimesAfter) return undefined;
    const minutes = done.reduce((sum, activity) => sum + activity.minutes, 0);
    const count = perQuestion
      ? done.reduce((sum, activity) => sum + (activity.questions ?? 0), 0)
      : done.length;
    return minutes / count;
  };
  return {
    lesson: own(new Set(['lesson']), false) ?? planRules.lessonMinutes,
    check: own(new Set(['check']), false) ?? planRules.checkMinutes,
    question: own(practiceKinds, true) ?? planRules.questionMinutes,
    exam: own(new Set(['exam']), false) ?? format.timeLimitMinutes,
  };
}

/** Whether a moment starts with its lesson rather than its check (SWR-APP-168). */
export function startsWithLesson(level: PlanLevel, state: MomentState | undefined): boolean {
  return level === 'begun' || (state ?? 'not done') !== 'not done';
}

/** The minutes of a step (SWR-APP-188). */
export function stepMinutes(step: PlanStep, times: StepTimes): number {
  switch (step.kind) {
    case 'moment':
      return (
        (step.lesson ? times.lesson : 0) + times.check + planRules.momentQuestions * times.question
      );
    case 'questions':
    case 'warm-up':
    case 'repetition':
      return step.questions * times.question;
    case 'mistakes':
    case 'weak':
      return step.questions.length * times.question;
    case 'checks':
      return step.moments.length * times.check;
    case 'exam':
      return times.exam;
  }
}

export interface MinutesLeftRequest {
  level: PlanLevel;
  moments: readonly PlanMoment[];
  states: ReadonlyMap<string, MomentState>;
  today: number;
  testDay: number;
  times: StepTimes;
  /** How many questions are due for repetition or answered weakly (`weakQuestions`). */
  weak: number;
  /** Whether the learner is in the exam training (`inExamTraining`). */
  examTraining: boolean;
}

/**
 * The minutes left in the plan (SWR-APP-189): the work that the learner's
 * data shows. 35 minutes for each day of the exam training, the last 14 days
 * before the test day; the minutes of each moment whose check has shown a
 * gap, with its lesson; the minutes of the questions due for repetition or
 * answered weakly; and outside the exam training, the minutes of each moment
 * not done.
 */
export function minutesLeft(request: MinutesLeftRequest): number {
  const { level, moments, states, today, testDay, times } = request;
  const daysLeft = Math.max(0, testDay - today);
  const training = planRules.examTrainingMinutes * Math.min(planRules.examTrainingDays, daysLeft);
  let minutes = training + request.weak * times.question;
  for (const moment of moments) {
    const state = states.get(moment.id) ?? 'not done';
    if (state === 'understood' || (state === 'not done' && request.examTraining)) continue;
    minutes += stepMinutes(
      { kind: 'moment', moment: moment.id, lesson: startsWithLesson(level, state) },
      times,
    );
  }
  return minutes;
}

export interface GoalRequest {
  today: number;
  testDay: number | undefined;
  /** The minutes left in the plan (`minutesLeft`). */
  minutesLeft: number;
  provklar: boolean;
}

/** The daily goal (SWR-APP-050). */
export interface DailyGoal {
  /** The minutes of the goal: a multiple of 5 from 10 to 120. */
  minutes: number;
}

/**
 * The daily goal (SWR-APP-050): the minutes left in the plan divided by the
 * days left before the test day, rounded up to a multiple of 5 and kept
 * between 10 and 120. 10 when the learner is provklar, and 15 without a test
 * date. It grows when the data shows more weak spots and shrinks as the
 * learner mends them.
 */
export function dailyGoal(request: GoalRequest): DailyGoal {
  const { today, testDay } = request;
  if (testDay === undefined) return { minutes: planRules.goalWithoutTestDay };
  if (request.provklar) return { minutes: planRules.goalLeast };
  const needed = request.minutesLeft / Math.max(1, testDay - today);
  const rounded = Math.ceil(needed / planRules.goalStep - 1e-9) * planRules.goalStep;
  return { minutes: Math.min(planRules.goalMost, Math.max(planRules.goalLeast, rounded)) };
}

/** The learner's phase (SWR-APP-191): Provdagen, Kom igång, Håll formen, Provträning and Momenten. */
export type PlanPhase =
  'test day' | 'getting started' | 'keeping in form' | 'exam training' | 'moments';

export interface PhaseRequest {
  today: number;
  testDay: number | undefined;
  answers: number;
  provklar: boolean;
  likelyAtPass: boolean;
  /** Whether every moment has been checked. */
  allMomentsDone: boolean;
}

/** The learner's phase (SWR-APP-191). */
export function planPhase(request: PhaseRequest): PlanPhase {
  const { today, testDay, answers, provklar } = request;
  if (testDay === today) return 'test day';
  if (answers < planRules.answersForOrder) return 'getting started';
  if (provklar) return 'keeping in form';
  if (inExamTraining(request)) return 'exam training';
  return 'moments';
}

/**
 * Whether the learner trains with exams (SWR-APP-169, SWR-APP-191): the test
 * day is 14 days away or less, the likely score has reached the pass mark, or
 * every moment has been checked.
 */
export function inExamTraining(request: {
  today: number;
  testDay: number | undefined;
  likelyAtPass: boolean;
  allMomentsDone: boolean;
}): boolean {
  const { today, testDay } = request;
  return (
    (testDay !== undefined && testDay - today <= planRules.examTrainingDays) ||
    request.likelyAtPass ||
    request.allMomentsDone
  );
}

/**
 * Whether the plan is paused (SWR-APP-193): the learner has studied on an
 * earlier day, but not today or on the 3 days before.
 */
export function isPaused(minutesByDay: ReadonlyMap<number, number>, today: number): boolean {
  let before = false;
  for (const [day, minutes] of minutesByDay) {
    if (minutes <= 0) continue;
    if (day >= today - planRules.pauseDays && day <= today) return false;
    if (day < today) before = true;
  }
  return before;
}

/** Whether every moment has been checked. */
export function allChecked(
  moments: readonly PlanMoment[],
  states: ReadonlyMap<string, MomentState>,
): boolean {
  return moments.every((moment) => (states.get(moment.id) ?? 'not done') !== 'not done');
}

// ---------------------------------------------------------------------------
// The next step and today's session

/** The mistakes of the latest exam simulation: the questions answered wrong or left without an answer. */
export interface LatestExam {
  /** When its last answer was given. */
  at: number;
  /** Its mistakes that the learner has not answered since. */
  unpractised: readonly string[];
  /** The moments of all its mistakes, in the plan's order. */
  moments: readonly string[];
}

/**
 * The latest exam simulation's mistakes (SWR-APP-169), wherever the learner
 * started the exam: those that the learner has not answered since, and the
 * moments of their knowledge points. Undefined before the first exam
 * simulation.
 *
 * @param leftOpen The questions left without an answer in each exam, by its session ID, which count as wrong there.
 */
export function latestExam(
  questions: readonly ExamQuestion[],
  moments: readonly PlanMoment[],
  events: readonly AnswerEvent[],
  examSessionIds: ReadonlySet<string>,
  leftOpen: ReadonlyMap<string, readonly string[]>,
): LatestExam | undefined {
  let sessionId: string | undefined;
  let at = Number.NEGATIVE_INFINITY;
  for (const event of events) {
    if (examSessionIds.has(event.sessionId) && event.answeredAt >= at) {
      sessionId = event.sessionId;
      at = event.answeredAt;
    }
  }
  if (sessionId === undefined) return undefined;
  const missed = new Set([
    ...events
      .filter((event) => event.sessionId === sessionId && !event.correct)
      .map((event) => event.questionId),
    ...(leftOpen.get(sessionId) ?? []),
  ]);
  const since = new Set(
    events
      .filter((event) => event.sessionId !== sessionId && event.answeredAt > at)
      .map((event) => event.questionId),
  );
  const points = new Set(
    questions.filter((question) => missed.has(question.id)).map((q) => q.knowledgePoint),
  );
  return {
    at,
    unpractised: [...missed].filter((id) => !since.has(id)),
    moments: [...moments]
      .sort((a, b) => a.plan - b.plan)
      .filter((moment) => moment.knowledgePoints.some((point) => points.has(point)))
      .map((moment) => moment.id),
  };
}

/** What the next step and today's session rest on. */
export interface StepRequest extends MomentOfNowRequest {
  level: PlanLevel;
  today: number;
  /** When today began, in milliseconds since 1970-01-01 UTC. */
  todayStart: number;
  testDay: number | undefined;
  /** Whether the learner has taken the first step that the level gives (SWR-APP-158). */
  firstStepTaken: boolean;
  /**
   * Whether the level asks for a whole exam: the learner has changed it to
   * "test soon", and submitted no exam simulation since (SWR-APP-319).
   */
  examAsked?: boolean;
  examInProgress: boolean;
  /** The latest day with study, today included. */
  lastStudyDay: number | undefined;
  provklar: boolean;
  likelyAtPass: boolean;
  latestExam: LatestExam | undefined;
  /** When the learner last did the check of each moment. */
  checkedAt: ReadonlyMap<string, number>;
  /** The questions answered wrongly or weakly, in that order (`weakQuestions`). */
  weak: readonly string[];
  /** Whether the learner has not studied yet today, so that the step is the first of the day. */
  firstOfDay?: boolean;
}

/**
 * The next step (SWR-APP-158, SWR-APP-169), from the learner's data. Before
 * the first step, the step that the level gives. Then the first of these:
 *
 * 1. the warm-up on the test day;
 * 2. the exam simulation that the level asks for (SWR-APP-319);
 * 3. the warm-up after 14 days without study;
 * 4. the follow-up of the latest exam simulation, wherever the learner took
 *    it: the practice of its wrong answers, and then the checks of their
 *    moments that are not understood and not checked since, as one step;
 * 5. when provklar, 10 questions, those due for repetition first;
 * 6. as the first step of the day, the weakest spot: the first moment in the
 *    plan whose check before today showed that it is not understood, with its
 *    lesson, and else 10 of the questions answered wrongly or weakly;
 * 7. in the exam training, an exam simulation;
 * 8. the moment of now.
 *
 * None while an exam simulation is in progress.
 */
export function nextStep(request: StepRequest): PlanStep | undefined {
  const { level, today, provklar, latestExam: exam, states, todayStart } = request;
  if (request.examInProgress) return undefined;
  const now = momentOfNow(request);
  const moment = (): PlanStep | undefined =>
    now === undefined
      ? undefined
      : { kind: 'moment', moment: now, lesson: startsWithLesson(level, states.get(now)) };
  if (!request.firstStepTaken) {
    if (level === 'some') return { kind: 'questions', questions: planRules.firstStepQuestions };
    if (level === 'soon') return { kind: 'exam' };
    return moment();
  }
  const warmUp: PlanStep = { kind: 'warm-up', questions: planRules.warmUpQuestions };
  if (request.testDay === today) return warmUp;
  if (request.examAsked === true) return { kind: 'exam' };
  const away = request.lastStudyDay === undefined ? 0 : today - request.lastStudyDay;
  if (away >= planRules.breakDays) return warmUp;
  if (exam !== undefined && exam.unpractised.length > 0) {
    return { kind: 'mistakes', questions: exam.unpractised };
  }
  const checks =
    exam?.moments.filter(
      (id) => states.get(id) !== 'understood' && (request.checkedAt.get(id) ?? -1) <= exam.at,
    ) ?? [];
  if (checks.length > 0) return { kind: 'checks', moments: checks };
  if (provklar) return { kind: 'repetition', questions: planRules.repetitionQuestions };
  if (request.firstOfDay === true) {
    const gap = [...request.moments]
      .sort((a, b) => a.plan - b.plan)
      .find(
        (m) =>
          states.get(m.id) === 'not understood' && (request.checkedAt.get(m.id) ?? -1) < todayStart,
      );
    if (gap !== undefined) return { kind: 'moment', moment: gap.id, lesson: true };
    if (request.weak.length >= planRules.weakQuestions) {
      return { kind: 'weak', questions: request.weak.slice(0, planRules.weakQuestions) };
    }
  }
  if (inExamTraining({ ...request, allMomentsDone: allChecked(request.moments, states) })) {
    return { kind: 'exam' };
  }
  return moment();
}

export interface SessionRequest extends StepRequest {
  /** The daily goal in minutes. */
  goal: number;
  /** The study minutes of today so far. */
  studiedToday: number;
  /** Whether the learner has done a warm-up today. */
  warmedUpToday: boolean;
  times: StepTimes;
}

/** Today's session, and the step that would follow it. */
export interface SessionPlan {
  steps: PlanStep[];
  /**
   * The step that would follow the planned steps once they are done and went
   * well, which the session leaves out because it would take the day more
   * than 5 minutes over the goal or past 4 steps (SWR-APP-190): the exam that
   * comes the next day, or once the session is done the next step for a
   * learner who wants more. Undefined when no step would follow, on the test
   * day, and after an exam simulation, whose mistakes are not known before it.
   */
  following: PlanStep | undefined;
}

/**
 * Today's session (SWR-APP-187): at most 4 steps, each the step that
 * `nextStep` proposes once the steps before it are done and their checks and
 * questions have gone well. The first step of a day comes whatever its
 * minutes, and so does the exam simulation that the level asks for; a further
 * step only while the day's minutes are below the goal and it takes them at
 * most 5 minutes over. On the test day, the warm-up alone.
 * An exam simulation ends the planning, since its mistakes are not known
 * before it. Today's session is done when it is empty.
 */
export function sessionPlan(request: SessionRequest): SessionPlan {
  const { goal, studiedToday, times } = request;
  if (request.examInProgress) return { steps: [], following: undefined };
  if (request.testDay === request.today && request.firstStepTaken) {
    return {
      steps: request.warmedUpToday
        ? []
        : [{ kind: 'warm-up', questions: planRules.warmUpQuestions }],
      following: undefined,
    };
  }
  const steps: PlanStep[] = [];
  let state: StepRequest = request;
  let minutes = studiedToday;
  for (;;) {
    const step = nextStep(state);
    if (step === undefined) return { steps, following: undefined };
    const length = stepMinutes(step, times);
    const first = steps.length === 0 && (studiedToday === 0 || request.examAsked === true);
    const fits = minutes < goal && minutes + length <= goal + planRules.sessionOverGoal;
    if (steps.length === planRules.sessionSteps || (!first && !fits)) {
      return { steps, following: step };
    }
    steps.push(step);
    minutes += length;
    if (step.kind === 'exam') return { steps, following: undefined };
    state = afterStep(state, step);
  }
}

/** The steps of today's session (`sessionPlan`). */
export function todaysSession(request: SessionRequest): PlanStep[] {
  return sessionPlan(request).steps;
}

/** The learner as the plan sees them once the step is done and went well. */
function afterStep(request: StepRequest, step: PlanStep): StepRequest {
  const next = {
    ...request,
    firstStepTaken: true,
    lastStudyDay: request.today,
    firstOfDay: false,
  };
  const understood = (ids: readonly string[]): StepRequest => {
    const states = new Map(request.states);
    const checkedAt = new Map(request.checkedAt);
    for (const id of ids) {
      states.set(id, 'understood');
      checkedAt.set(id, Number.POSITIVE_INFINITY);
    }
    return { ...next, states, checkedAt };
  };
  switch (step.kind) {
    case 'moment':
      return understood([step.moment]);
    case 'checks':
      return understood(step.moments);
    case 'mistakes':
      return {
        ...next,
        latestExam: request.latestExam && { ...request.latestExam, unpractised: [] },
      };
    case 'weak': {
      const done = new Set(step.questions);
      return { ...next, weak: request.weak.filter((id) => !done.has(id)) };
    }
    default:
      return next;
  }
}

// ---------------------------------------------------------------------------
// The questions of the steps

export interface FillRequest {
  /** The questions of the package in the installed release. */
  scope: readonly ExamQuestion[];
  events: readonly AnswerEvent[];
  now: number;
}

/**
 * The weak spots among the questions that the learner has answered: those
 * whose latest answer was wrong, the oldest mistake first, and then those
 * whose mastery estimate is below the threshold (SWR-APP-025), the lowest
 * first. A question answered right whose repetition is due is no weak spot;
 * the warm-up and the steps when provklar repeat those. The questions among
 * the learner's latest 20 of this sitting come after the others, so that two
 * steps after each other are not about the same ones (SWR-APP-299).
 */
export function weakQuestions(request: FillRequest): string[] {
  const records = questionRecords(request.events);
  const wrong: QuestionRecord[] = [];
  const unsure: QuestionRecord[] = [];
  for (const { id } of request.scope) {
    const record = records.get(id);
    if (record === undefined) continue;
    if (!record.last.correct) wrong.push(record);
    else if (record.mastery < defaultMasteryThreshold) unsure.push(record);
  }
  wrong.sort((a, b) => a.last.answeredAt - b.last.answeredAt);
  unsure.sort((a, b) => a.mastery - b.mastery);
  const ids = [...wrong, ...unsure].map((record) => record.last.questionId);
  return justAskedLast(ids, (id) => id, request);
}

/** The questions with those among the learner's latest 20 of this sitting last, and otherwise in their order. */
function justAskedLast<Item>(
  items: readonly Item[],
  idOf: (item: Item) => string,
  { events, now }: FillRequest,
): Item[] {
  const latest = sittingOf(events, '', now).slice(-repeatGap);
  const asked = new Set(latest.map((event) => event.questionId));
  return [
    ...items.filter((item) => !asked.has(idOf(item))),
    ...items.filter((item) => asked.has(idOf(item))),
  ];
}

/**
 * The questions of a warm-up (SWR-APP-180): 10 whose latest answer was right,
 * or `count`, those due for repetition first and then those that the learner
 * had longest ago, in the order of the mix.
 */
export function warmUpQuestions(
  request: FillRequest,
  random: Random,
  count: number = planRules.warmUpQuestions,
): string[] {
  const records = questionRecords(request.events);
  const due: ExamQuestion[] = [];
  const other: ExamQuestion[] = [];
  for (const question of request.scope) {
    const record = records.get(question.id);
    if (record?.last.correct !== true) continue;
    const isDue = request.now >= record.last.answeredAt + record.intervalDays * dayMs;
    (isDue ? due : other).push(question);
  }
  return mixOf([...shuffled(due, random), ...byLastHad(other, records)], request, random, count);
}

/**
 * The 10 questions of a step when provklar (SWR-APP-169), or `count` for
 * the steps of repetition that Din plan shows as one (D-168): those due for
 * repetition first, then new ones, and then the others as adaptive practice
 * orders them (SWR-APP-025), in the order of the mix.
 */
export function repetitionQuestions(
  request: FillRequest,
  random: Random,
  count: number = planRules.repetitionQuestions,
): string[] {
  const records = questionRecords(request.events);
  const groups = adaptiveGroups({ ...request, sessionId: '' });
  const first = [
    ...shuffled(groups.missed, random),
    ...shuffled(groups.due, random),
    ...shuffled(groups.unanswered, random),
    ...byLastHad(groups.weak, records),
    ...byLastHad(groups.mastered, records),
  ];
  // What the learner had just now comes only when nothing else fills the step.
  const taken = new Set(first);
  const rest = request.scope.filter((question) => !taken.has(question));
  return mixOf([...first, ...byLastHad(rest, records)], request, random, count);
}

/** The first `count` of the questions, with those that the learner had just now last, in the order of the mix. */
function mixOf(
  questions: readonly ExamQuestion[],
  request: FillRequest,
  random: Random,
  count: number,
): string[] {
  const picked = justAskedLast(questions, (question) => question.id, request).slice(0, count);
  return inMixedOrder(picked, random).map((question) => question.id);
}

/**
 * The questions of the first step of a learner who has studied some
 * (SWR-APP-158): 20 from all test areas, or `count`, taken from each area in
 * turn, so that the areas are as even as their questions allow. Within each
 * area those that the learner has not had come first, at random and one about
 * each rule before a second about any, and then those that they had longest
 * ago. They come in the order of the mix.
 */
export function questionsFromAllAreas(
  questions: readonly ExamQuestion[],
  events: readonly AnswerEvent[],
  random: Random,
  count: number = planRules.firstStepQuestions,
): string[] {
  const records = questionRecords(events);
  const byArea = new Map<string, ExamQuestion[]>();
  for (const question of questions) {
    byArea.set(question.testArea, [...(byArea.get(question.testArea) ?? []), question]);
  }
  const queues = [...byArea.values()].map((inArea) => [
    ...ruleByRule(
      shuffled(
        inArea.filter(({ id }) => !records.has(id)),
        random,
      ),
    ),
    ...byLastHad(
      inArea.filter(({ id }) => records.has(id)),
      records,
    ),
  ]);
  const longest = Math.max(0, ...queues.map((queue) => queue.length));
  const picked: ExamQuestion[] = [];
  for (let round = 0; round < longest; round += 1) {
    for (const queue of queues) {
      const question = queue[round];
      if (question !== undefined && picked.length < count) picked.push(question);
    }
  }
  return inMixedOrder(picked, random).map((question) => question.id);
}

// ---------------------------------------------------------------------------
// The plan of the day, from what the app keeps

export interface PlanRequest {
  level: PlanLevel;
  today: number;
  /** When today began, in milliseconds since 1970-01-01 UTC. */
  todayStart: number;
  /** The time now, in milliseconds since 1970-01-01 UTC. */
  now: number;
  testDay: number | undefined;
  /** The questions of the package in the installed release. */
  questions: readonly ExamQuestion[];
  /** Every answer of the learner, wherever the learner gave it. */
  events: readonly AnswerEvent[];
  examSessionIds: ReadonlySet<string>;
  /** The questions left without an answer in the submitted exam simulations, by session ID. */
  leftOpen: ReadonlyMap<string, readonly string[]>;
  format: ExamFormat;
  moments: readonly PlanMoment[];
  /** The state of each moment that the learner has checked (SWR-APP-163). */
  states: ReadonlyMap<string, MomentState>;
  /** When the learner last did the check of each moment. */
  checkedAt: ReadonlyMap<string, number>;
  /** The study minutes of each day (SWR-APP-173). */
  minutesByDay: ReadonlyMap<number, number>;
  /** The activities of at least the last 14 days, with their minutes. */
  activities: readonly DoneActivity[];
  firstStepTaken: boolean;
  /** Whether the level asks for a whole exam (SWR-APP-319). */
  examAsked?: boolean;
  examInProgress: boolean;
  /** The order kept from earlier today, if any. */
  keptOrder: DayOrder | undefined;
  /** The daily goal kept from the first start of the day, if any. */
  keptGoal: KeptGoal | undefined;
}

/** The daily goal as set at the first start of a day, for a test day. */
export interface KeptGoal {
  day: number;
  testDay: number | undefined;
  goal: DailyGoal;
}

/** Everything that Din plan and Home show of the plan (SWR-APP-050, SWR-APP-166 to SWR-APP-193). */
export interface Plan {
  order: DayOrder;
  momentOfNow: string | undefined;
  answers: number;
  likely: LikelyScore;
  provklar: boolean;
  likelyAtPass: boolean;
  phase: PlanPhase;
  paused: boolean;
  times: StepTimes;
  weak: readonly string[];
  minutesLeft: number | undefined;
  goal: DailyGoal;
  keptGoal: KeptGoal;
  studiedToday: number;
  next: PlanStep | undefined;
  session: PlanStep[];
  /** The step that would follow today's session (`sessionPlan`). */
  following: PlanStep | undefined;
}

/**
 * The plan of the day: the order, the moment of now, provklar, the phase, the
 * daily goal, the next step and today's session, all from the learner's data
 * now. The app calls it at the first start of each day, after each step,
 * wherever the learner took it, and when the learner changes the test date,
 * and keeps the order and the goal that it returns for the day.
 */
export function planOfTheDay(request: PlanRequest): Plan {
  const { today, now, testDay, format, moments, states, minutesByDay, events } = request;
  const likely = estimateLikelyScore({
    questions: request.questions,
    events,
    now,
    format,
    examSessionIds: request.examSessionIds,
  });
  const data = readinessData({ questions: request.questions, events, now, format });
  const provklar = isProvklar(data.needed, likely.probability);
  const atPass = likelyAtPassMark(likely, format, data.answers);
  const allMomentsDone = allChecked(moments, states);
  const order = orderOfTheDay(request.keptOrder, {
    today,
    moments,
    answers: data.answers,
    areaShares: new Map(likely.areas.map((area) => [area.testArea, area.expectedShare])),
  });
  const weak = weakQuestions({
    scope: request.questions,
    events,
    now,
  });
  const times = stepTimes(format, request.activities, today);
  const training = inExamTraining({ today, testDay, likelyAtPass: atPass, allMomentsDone });
  const left =
    testDay === undefined
      ? undefined
      : minutesLeft({
          level: request.level,
          moments,
          states,
          today,
          testDay,
          times,
          weak: weak.length,
          examTraining: training,
        });
  const kept = request.keptGoal;
  const keptGoal: KeptGoal =
    kept?.day === today && kept.testDay === testDay
      ? kept
      : {
          day: today,
          testDay,
          goal: dailyGoal({ today, testDay, minutesLeft: left ?? 0, provklar }),
        };
  const phase = planPhase({
    today,
    testDay,
    answers: data.answers,
    provklar,
    likelyAtPass: atPass,
    allMomentsDone,
  });

  let lastStudyDay: number | undefined;
  for (const [day, minutes] of minutesByDay) {
    if (minutes > 0 && day <= today && (lastStudyDay === undefined || day > lastStudyDay)) {
      lastStudyDay = day;
    }
  }
  const stepRequest: StepRequest = {
    moments,
    states,
    ranking: order.ranking,
    mastery: momentMastery(moments, request.questions, events),
    level: request.level,
    today,
    todayStart: request.todayStart,
    testDay,
    firstStepTaken: request.firstStepTaken,
    examAsked: request.examAsked,
    examInProgress: request.examInProgress,
    lastStudyDay,
    provklar,
    likelyAtPass: atPass,
    latestExam: latestExam(
      request.questions,
      moments,
      events,
      request.examSessionIds,
      request.leftOpen,
    ),
    checkedAt: request.checkedAt,
    weak,
    firstOfDay: (minutesByDay.get(today) ?? 0) === 0,
  };
  const studiedToday = minutesByDay.get(today) ?? 0;
  const session = sessionPlan({
    ...stepRequest,
    goal: keptGoal.goal.minutes,
    studiedToday,
    warmedUpToday: request.activities.some(
      (activity) => activity.activity === 'warm-up' && activity.day === today,
    ),
    times,
  });
  return {
    order,
    momentOfNow: momentOfNow(stepRequest),
    answers: data.answers,
    likely,
    provklar,
    likelyAtPass: atPass,
    phase,
    paused: isPaused(minutesByDay, today),
    times,
    weak,
    minutesLeft: left,
    goal: keptGoal.goal,
    keptGoal,
    studiedToday,
    next: nextStep(stepRequest),
    session: session.steps,
    following: session.following,
  };
}

function mean(values: readonly number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}
