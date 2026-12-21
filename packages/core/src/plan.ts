// The plan follower of Din plan (D-153, D-155, D-165, D-166): the order of
// the moments, the next step, today's session, the daily goal, the phase and
// the plan's status. Days are whole local days counted from any fixed day,
// so that the app decides where a day begins and the core only counts.

import { questionRecords, type AnswerEvent } from './answers.ts';
import type { ExamFormat, ExamQuestion } from './exam.ts';
import type { MomentState } from './moments.ts';
import { adaptiveGroups } from './practice.ts';
import { estimateLikelyScore, readinessData, type LikelyScore } from './progress.ts';
import { shuffled, type Random } from './random.ts';
import type { StudyActivity } from './study-time.ts';

/** The numbers of the plan, in one place so that a change request changes one line. */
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
  /** The questions of a warm-up (SWR-APP-180) and of a step when kortklar (SWR-APP-169). */
  warmUpQuestions: 10,
  repetitionQuestions: 10,
  /** The answers after which the order follows the test areas (SWR-APP-166, SWR-APP-191). */
  answeredForOrder: 20,
  /** Kortklar (SWR-APP-171). */
  kortklarReadiness: 0.9,
  /** A warm-up after this many days without a session (SWR-APP-169). */
  breakDays: 14,
  /** The exam training and its minutes a day (SWR-APP-169, SWR-APP-189). */
  examTrainingDays: 14,
  examTrainingMinutes: 35,
  /** The daily goal (SWR-APP-050). */
  goalStep: 5,
  goalLeast: 10,
  goalMost: 120,
  goalWithoutTestDay: 15,
  averageDays: 14,
  /** Today's session (SWR-APP-187). */
  sessionSteps: 4,
  sessionOverGoal: 5,
  /** The forecast of kortklar (SWR-APP-172). */
  forecastFromDayOfStudy: 3,
  forecastDays: 14,
  /** The plan's status (SWR-APP-193). */
  pauseDays: 3,
  aheadDays: 7,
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
  /** 10 questions, those due for repetition first, when the learner is kortklar. */
  | { kind: 'repetition'; questions: number }
  /** The practice of the wrong answers of the latest exam simulation. */
  | { kind: 'mistakes'; questions: readonly string[] }
  /** The checks of the moments behind those wrong answers, as one step. */
  | { kind: 'checks'; moments: readonly string[] }
  | { kind: 'exam' };

// ---------------------------------------------------------------------------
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
  /** The questions of the package that the learner has answered. */
  answered: number;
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
  const byArea = request.answered >= planRules.answeredForOrder && request.areaShares !== undefined;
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
// Kortklar, the likely score and the forecast

/**
 * Whether the learner is kortklar (SWR-APP-171): the readiness estimate has
 * the answers that it needs (SWR-APP-033) and is at least 0.9.
 */
export function isKortklar(needed: number, probability: number): boolean {
  return needed === 0 && probability >= planRules.kortklarReadiness;
}

/**
 * Whether the likely score has reached the pass mark (SWR-APP-169,
 * SWR-APP-191): the expected score, as Home shows it rounded, is at least the
 * pass mark. The likely score counts from the 20th answer (SWR-APP-175).
 */
export function likelyAtPassMark(
  likely: LikelyScore,
  format: ExamFormat,
  answered: number,
): boolean {
  return answered >= planRules.answeredForOrder && Math.round(likely.expected) >= format.passMark;
}

export interface ForecastRequest {
  /** Which day of study today is: 1 on the first day. */
  dayOfStudy: number;
  /** The lower end of the likely score's range now (SWR-APP-174). */
  low: number;
  /** The same end at the start of the stretch, at most 14 days ago. */
  lowBefore: number;
  /** The days of that stretch. */
  days: number;
  passMark: number;
}

/**
 * The days from today to the forecast of kortklar (SWR-APP-172): when the
 * lower end of the likely score's range reaches the pass mark, if it goes on
 * rising as it rose over the stretch. 0 when it has reached the pass mark,
 * and undefined before the third day of study or when it has not risen.
 */
export function forecastDays(request: ForecastRequest): number | undefined {
  const { dayOfStudy, low, lowBefore, days, passMark } = request;
  if (dayOfStudy < planRules.forecastFromDayOfStudy) return undefined;
  if (low >= passMark) return 0;
  const rise = low - lowBefore;
  if (rise <= 0 || days <= 0) return undefined;
  return Math.ceil(((passMark - low) * days) / rise - 1e-9);
}

// ---------------------------------------------------------------------------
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
}

/**
 * The minutes left in the plan (SWR-APP-189): 35 for each day of the exam
 * training, the last 14 days before the test day, and when more than 14 days
 * are left, the minutes of every moment that is not understood.
 */
export function minutesLeft(request: MinutesLeftRequest): number {
  const { level, moments, states, today, testDay, times } = request;
  const daysLeft = Math.max(0, testDay - today);
  let minutes = planRules.examTrainingMinutes * Math.min(planRules.examTrainingDays, daysLeft);
  if (daysLeft > planRules.examTrainingDays) {
    for (const moment of moments) {
      const state = states.get(moment.id);
      if (state === 'understood') continue;
      minutes += stepMinutes(
        { kind: 'moment', moment: moment.id, lesson: startsWithLesson(level, state) },
        times,
      );
    }
  }
  return minutes;
}

/**
 * The learner's mean study minutes a day over the 14 days before today, or
 * over the days since the first day of study when that came later. 0 before
 * a day of study has passed.
 */
export function averageStudyMinutes(
  minutesByDay: ReadonlyMap<number, number>,
  today: number,
): number {
  let first: number | undefined;
  for (const [day, minutes] of minutesByDay) {
    if (minutes > 0 && day < today && (first === undefined || day < first)) first = day;
  }
  if (first === undefined) return 0;
  const from = Math.max(first, today - planRules.averageDays);
  let sum = 0;
  for (let day = from; day < today; day += 1) sum += minutesByDay.get(day) ?? 0;
  return sum / (today - from);
}

export interface GoalRequest {
  today: number;
  testDay: number | undefined;
  /** The day of the forecast of kortklar, if there is one. */
  forecastDay: number | undefined;
  averageMinutes: number;
  /** The minutes left in the plan, used without a forecast. */
  minutesLeft: number;
}

/** The daily goal (SWR-APP-050). */
export interface DailyGoal {
  /** The minutes of the goal: a multiple of 5 from 10 to 120. */
  minutes: number;
  /** The minutes a day that the test day needs, before rounding and limits; none without a test date. */
  needed: number | undefined;
}

/**
 * The daily goal (SWR-APP-050): the mean minutes a day of the last 14 days
 * times the days to the forecast of kortklar, divided by the days left before
 * the test day, or without a forecast the minutes left in the plan divided by
 * the days left; rounded up to a multiple of 5 and kept between 10 and 120.
 * 15 without a test date.
 */
export function dailyGoal(request: GoalRequest): DailyGoal {
  const { today, testDay, forecastDay, averageMinutes } = request;
  if (testDay === undefined) return { minutes: planRules.goalWithoutTestDay, needed: undefined };
  const daysLeft = Math.max(1, testDay - today);
  const needed =
    forecastDay === undefined
      ? request.minutesLeft / daysLeft
      : (averageMinutes * Math.max(0, forecastDay - today)) / daysLeft;
  const rounded = Math.ceil(needed / planRules.goalStep - 1e-9) * planRules.goalStep;
  return {
    minutes: Math.min(planRules.goalMost, Math.max(planRules.goalLeast, rounded)),
    needed,
  };
}

/** The learner's phase (SWR-APP-191): Provdagen, Kom igång, Håll formen, Provträning and Momenten. */
export type PlanPhase =
  'test day' | 'getting started' | 'keeping in form' | 'exam training' | 'moments';

export interface PhaseRequest {
  today: number;
  testDay: number | undefined;
  answered: number;
  kortklar: boolean;
  likelyAtPass: boolean;
}

/** The learner's phase (SWR-APP-191). */
export function planPhase(request: PhaseRequest): PlanPhase {
  const { today, testDay, answered, kortklar, likelyAtPass } = request;
  if (testDay === today) return 'test day';
  if (answered < planRules.answeredForOrder) return 'getting started';
  if (kortklar) return 'keeping in form';
  if (inExamTraining(today, testDay, likelyAtPass)) return 'exam training';
  return 'moments';
}

function inExamTraining(
  today: number,
  testDay: number | undefined,
  likelyAtPass: boolean,
): boolean {
  return (testDay !== undefined && testDay - today <= planRules.examTrainingDays) || likelyAtPass;
}

/** The plan's status (SWR-APP-193): Paus, none, Före, Hinner inte, Efter and I fas. */
export type PlanStatus = 'paused' | 'none' | 'ahead' | 'out of reach' | 'behind' | 'on track';

export interface StatusRequest {
  today: number;
  testDay: number | undefined;
  /** The study minutes of each day. */
  minutesByDay: ReadonlyMap<number, number>;
  kortklar: boolean;
  forecastDay: number | undefined;
  goal: DailyGoal;
}

/** Which day of study today is: the days studied before today, plus 1. */
export function dayOfStudy(minutesByDay: ReadonlyMap<number, number>, today: number): number {
  let days = 1;
  for (const [day, minutes] of minutesByDay) if (minutes > 0 && day < today) days += 1;
  return days;
}

/** The plan's status (SWR-APP-193). */
export function planStatus(request: StatusRequest): PlanStatus {
  const { today, testDay, minutesByDay, kortklar, forecastDay, goal } = request;
  const studied = (day: number): boolean => (minutesByDay.get(day) ?? 0) > 0;
  const studiedBefore = [...minutesByDay].some(([day, minutes]) => minutes > 0 && day < today);
  let recently = false;
  for (let day = today - planRules.pauseDays; day <= today; day += 1) {
    if (studied(day)) recently = true;
  }
  if (studiedBefore && !recently) return 'paused';
  if (testDay === undefined || dayOfStudy(minutesByDay, today) < planRules.forecastFromDayOfStudy) {
    return 'none';
  }
  if (kortklar || (forecastDay !== undefined && testDay - forecastDay >= planRules.aheadDays)) {
    return 'ahead';
  }
  if (goal.needed !== undefined && goal.needed > planRules.goalMost) return 'out of reach';
  if (forecastDay === undefined || forecastDay > testDay) return 'behind';
  return 'on track';
}

// ---------------------------------------------------------------------------
// The next step and today's session

/** The wrong answers of the latest exam simulation. */
export interface LatestExam {
  /** When its last answer was given. */
  at: number;
  /** The questions answered wrongly that the learner has not answered since. */
  unpractised: readonly string[];
  /** The moments of all its wrong answers, in the plan's order. */
  moments: readonly string[];
}

/**
 * The latest exam simulation's wrong answers (SWR-APP-169): those that the
 * learner has not answered again since, and the moments of their knowledge
 * points. Undefined before the first exam simulation.
 */
export function latestExam(
  questions: readonly ExamQuestion[],
  moments: readonly PlanMoment[],
  events: readonly AnswerEvent[],
  examSessionIds: ReadonlySet<string>,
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
  const examAnswers = events.filter((event) => event.sessionId === sessionId);
  const wrong = new Set(examAnswers.filter((event) => !event.correct).map((e) => e.questionId));
  const since = new Set(
    events
      .filter((event) => event.sessionId !== sessionId && event.answeredAt > at)
      .map((event) => event.questionId),
  );
  const points = new Set(
    questions.filter((question) => wrong.has(question.id)).map((q) => q.knowledgePoint),
  );
  return {
    at,
    unpractised: [...wrong].filter((id) => !since.has(id)),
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
  testDay: number | undefined;
  /** Whether the learner has taken the first step that the level gives (SWR-APP-158). */
  firstStepTaken: boolean;
  examInProgress: boolean;
  /** The latest day with study, today included. */
  lastStudyDay: number | undefined;
  kortklar: boolean;
  likelyAtPass: boolean;
  latestExam: LatestExam | undefined;
  /** When the learner last did the check of each moment. */
  checkedAt: ReadonlyMap<string, number>;
}

/**
 * The next step (SWR-APP-158, SWR-APP-169). Before the first step, the step
 * that the level gives. Then the first of: the warm-up on the test day or
 * after 14 days without study; 10 questions when kortklar; in the exam
 * training, the practice of the latest exam's wrong answers, then the checks
 * of their moments that are not understood and not checked since, and else an
 * exam simulation; and otherwise the moment of now. None while an exam
 * simulation is in progress.
 */
export function nextStep(request: StepRequest): PlanStep | undefined {
  const { level, today, testDay, kortklar, latestExam: exam, states } = request;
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
  const away = request.lastStudyDay === undefined ? 0 : today - request.lastStudyDay;
  if (testDay === today || away >= planRules.breakDays) {
    return { kind: 'warm-up', questions: planRules.warmUpQuestions };
  }
  if (kortklar) return { kind: 'repetition', questions: planRules.repetitionQuestions };
  if (inExamTraining(today, testDay, request.likelyAtPass)) {
    if (exam !== undefined && exam.unpractised.length > 0) {
      return { kind: 'mistakes', questions: exam.unpractised };
    }
    if (exam !== undefined) {
      const checks = exam.moments.filter(
        (id) => states.get(id) !== 'understood' && (request.checkedAt.get(id) ?? -1) <= exam.at,
      );
      if (checks.length > 0) return { kind: 'checks', moments: checks };
    }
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

/**
 * Today's session (SWR-APP-187): at most 4 steps, each the step that
 * `nextStep` proposes once the steps before it are done and their checks have
 * shown their moments understood. The first step of a day comes whatever its
 * minutes; a further step only while the day's minutes are below the goal and
 * it takes them at most 5 minutes over. On the test day, the warm-up alone.
 * An exam simulation ends the planning, since its mistakes are not known
 * before it. Today's session is done when it is empty.
 */
export function todaysSession(request: SessionRequest): PlanStep[] {
  const { goal, studiedToday, times } = request;
  if (request.examInProgress) return [];
  if (request.testDay === request.today && request.firstStepTaken) {
    return request.warmedUpToday ? [] : [{ kind: 'warm-up', questions: planRules.warmUpQuestions }];
  }
  const steps: PlanStep[] = [];
  let state: StepRequest = request;
  let minutes = studiedToday;
  while (steps.length < planRules.sessionSteps) {
    const step = nextStep(state);
    if (step === undefined) break;
    const length = stepMinutes(step, times);
    const first = steps.length === 0 && studiedToday === 0;
    if (!first && !(minutes < goal && minutes + length <= goal + planRules.sessionOverGoal)) break;
    steps.push(step);
    minutes += length;
    if (step.kind === 'exam') break;
    state = afterStep(state, step);
  }
  return steps;
}

/** The learner as the plan sees them once the step is done and its checks went well. */
function afterStep(request: StepRequest, step: PlanStep): StepRequest {
  const next = { ...request, firstStepTaken: true, lastStudyDay: request.today };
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
    default:
      return next;
  }
}

// ---------------------------------------------------------------------------
// The questions of a warm-up and of a step when kortklar

export interface FillRequest {
  /** The questions of the package in the installed release. */
  scope: readonly string[];
  events: readonly AnswerEvent[];
  now: number;
}

/**
 * The questions of a warm-up (SWR-APP-180): 10 whose latest answer was right,
 * those due for repetition first, at random within each group.
 */
export function warmUpQuestions(request: FillRequest, random: Random): string[] {
  const records = questionRecords(request.events);
  const due: string[] = [];
  const other: string[] = [];
  for (const id of request.scope) {
    const record = records.get(id);
    if (record?.last.correct !== true) continue;
    const isDue = request.now >= record.last.answeredAt + record.intervalDays * dayMs;
    (isDue ? due : other).push(id);
  }
  return [...shuffled(due, random), ...shuffled(other, random)].slice(0, planRules.warmUpQuestions);
}

/**
 * The 10 questions of a step when kortklar (SWR-APP-169): those due for
 * repetition first, then as adaptive practice orders them (SWR-APP-025).
 */
export function repetitionQuestions(request: FillRequest, random: Random): string[] {
  const groups = adaptiveGroups({ ...request, sessionId: '' });
  return [groups.due, groups.weak, groups.unanswered, groups.mastered]
    .flatMap((group) => shuffled(group, random))
    .slice(0, planRules.repetitionQuestions);
}

// ---------------------------------------------------------------------------
// The plan of the day, from what the app keeps

export interface PlanRequest {
  level: PlanLevel;
  today: number;
  /** The time now, in milliseconds since 1970-01-01 UTC. */
  now: number;
  testDay: number | undefined;
  /** The questions of the package in the installed release. */
  questions: readonly ExamQuestion[];
  events: readonly AnswerEvent[];
  examSessionIds: ReadonlySet<string>;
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
  examInProgress: boolean;
  /** The order kept from earlier today, if any. */
  keptOrder: DayOrder | undefined;
  /**
   * The lower ends of the likely score computed before, by the time they were
   * computed for, which the forecast reuses. The plan adds the ones it computes.
   */
  lows?: Map<number, number>;
}

/** Everything that Din plan and Home show of the plan (SWR-APP-050, SWR-APP-166 to SWR-APP-193). */
export interface Plan {
  order: DayOrder;
  momentOfNow: string | undefined;
  answered: number;
  likely: LikelyScore;
  kortklar: boolean;
  likelyAtPass: boolean;
  phase: PlanPhase;
  forecastDay: number | undefined;
  times: StepTimes;
  minutesLeft: number | undefined;
  goal: DailyGoal;
  status: PlanStatus;
  studiedToday: number;
  next: PlanStep | undefined;
  session: PlanStep[];
}

/**
 * The plan of the day: the order, the moment of now, kortklar, the phase, the
 * forecast, the daily goal, the status, the next step and today's session.
 * The app calls it at the first start of each day, after each step and when
 * the learner changes the test date.
 */
export function planOfTheDay(request: PlanRequest): Plan {
  const { today, now, testDay, format, moments, states, minutesByDay, events } = request;
  const scope = { questions: request.questions, format, examSessionIds: request.examSessionIds };
  const likely = estimateLikelyScore({ ...scope, events, now });
  const data = readinessData({ questions: request.questions, events, now, format });
  const kortklar = isKortklar(data.needed, likely.probability);
  const atPass = likelyAtPassMark(likely, format, data.answered);
  const order = orderOfTheDay(request.keptOrder, {
    today,
    moments,
    answered: data.answered,
    areaShares: new Map(likely.areas.map((area) => [area.testArea, area.expectedShare])),
  });
  const mastery = momentMastery(moments, request.questions, events);

  const lows = request.lows ?? new Map<number, number>();
  lows.set(now, likely.low);
  const studyDay = dayOfStudy(minutesByDay, today);
  let forecast: number | undefined;
  const firstAt = events.reduce((first, event) => Math.min(first, event.answeredAt), now);
  const from = Math.max(now - planRules.forecastDays * dayMs, firstAt + dayMs);
  if (from < now) {
    let lowBefore = lows.get(from);
    if (lowBefore === undefined) {
      lowBefore = estimateLikelyScore({
        ...scope,
        events: events.filter((event) => event.answeredAt < from),
        now: from,
      }).low;
      lows.set(from, lowBefore);
    }
    forecast = forecastDays({
      dayOfStudy: studyDay,
      low: likely.low,
      lowBefore,
      days: (now - from) / dayMs,
      passMark: format.passMark,
    });
  }
  const forecastDay = forecast === undefined ? undefined : today + forecast;

  const times = stepTimes(format, request.activities, today);
  const left =
    testDay === undefined
      ? undefined
      : minutesLeft({ level: request.level, moments, states, today, testDay, times });
  const goal = dailyGoal({
    today,
    testDay,
    forecastDay,
    averageMinutes: averageStudyMinutes(minutesByDay, today),
    minutesLeft: left ?? 0,
  });
  const status = planStatus({ today, testDay, minutesByDay, kortklar, forecastDay, goal });
  const phase = planPhase({
    today,
    testDay,
    answered: data.answered,
    kortklar,
    likelyAtPass: atPass,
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
    mastery,
    level: request.level,
    today,
    testDay,
    firstStepTaken: request.firstStepTaken,
    examInProgress: request.examInProgress,
    lastStudyDay,
    kortklar,
    likelyAtPass: atPass,
    latestExam: latestExam(request.questions, moments, events, request.examSessionIds),
    checkedAt: request.checkedAt,
  };
  const studiedToday = minutesByDay.get(today) ?? 0;
  return {
    order,
    momentOfNow: momentOfNow(stepRequest),
    answered: data.answered,
    likely,
    kortklar,
    likelyAtPass: atPass,
    phase,
    forecastDay,
    times,
    minutesLeft: left,
    goal,
    status,
    studiedToday,
    next: nextStep(stepRequest),
    session: todaysSession({
      ...stepRequest,
      goal: goal.minutes,
      studiedToday,
      warmedUpToday: request.activities.some(
        (activity) => activity.activity === 'warm-up' && activity.day === today,
      ),
      times,
    }),
  };
}

function mean(values: readonly number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}
