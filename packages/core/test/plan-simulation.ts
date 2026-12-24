// Simulated learners who follow the plan of Din plan, for TC-APP-146. Each
// learner's chance to answer a knowledge point right starts in the range of
// their level and rises with each lesson, check and answer, at a speed that
// differs between learners. Every day the learner takes the steps of today's
// session in order, as the plan plans them again after each step, and on the
// planned test day the plan says whether they are provklar.

import {
  assembleExam,
  lastMet,
  momentState,
  planOfTheDay,
  repetitionQuestions,
  seededRandom,
  warmUpQuestions,
  type AnswerEvent,
  type DayOrder,
  type DoneActivity,
  type ExamFormat,
  type ExamQuestion,
  type KeptGoal,
  type MomentState,
  type Plan,
  type PlanLevel,
  type PlanMoment,
  type PlanStep,
  type Random,
  type StudyActivity,
} from '../src/index.ts';

const testAreas = ['area-1', 'area-2', 'area-3', 'area-4', 'area-5'];
const momentsPerArea = 12;
const pointsPerMoment = 3;
const questionsPerPoint = 4;
const checkQuestions = 4;

/** 60 moments whose test areas take turns in the plan, each with 3 knowledge points. */
const planMoments: PlanMoment[] = Array.from(
  { length: testAreas.length * momentsPerArea },
  (_, index) => {
    const id = `moment-${String(index + 1)}`;
    return {
      id,
      testArea: testAreas[index % testAreas.length] ?? '',
      plan: index + 1,
      knowledgePoints: Array.from(
        { length: pointsPerMoment },
        (_, point) => `${id}-kp${String(point + 1)}`,
      ),
    };
  },
);

/** 4 questions of each knowledge point: 720 in all, 144 in each test area. */
const planQuestions: ExamQuestion[] = planMoments.flatMap((moment) =>
  moment.knowledgePoints.flatMap((knowledgePoint) =>
    Array.from({ length: questionsPerPoint }, (_, index) => ({
      id: `${knowledgePoint}-q${String(index + 1)}`,
      testArea: moment.testArea,
      knowledgePoint,
    })),
  ),
);

/** The car B format of SYS-013, with the 70 questions spread evenly over five test areas. */
const planFormat: ExamFormat = {
  questions: 70,
  scored: 65,
  passMark: 52,
  timeLimitMinutes: 50,
  questionsPerTestArea: Object.fromEntries(testAreas.map((area) => [area, 14])),
};

export interface PlanLearnerSettings {
  learners: number;
  seed: number;
  level: PlanLevel;
  /** The range of the chance to answer a knowledge point right at the start. */
  start: readonly [number, number];
  /** How much a lesson, an answer of a check and an answer of practice or an exam close the gap to 1. */
  lessonGain: number;
  checkGain: number;
  answerGain: number;
  /** The range of the learner's speed, which multiplies the gains. */
  speed: readonly [number, number];
  /** The range of the learner's pace, which multiplies the default minutes. */
  pace: readonly [number, number];
  /** The range of the days to the planned test day. */
  testDays: readonly [number, number];
  /** Called with the plan at the first start of each day, to look into a run. */
  onDay?: (day: number, plan: Plan, minutesBefore: number) => void;
}

const levelStarts: Readonly<Record<PlanLevel, readonly [number, number]>> = {
  begun: [0.3, 0.5],
  some: [0.5, 0.75],
  soon: [0.65, 0.85],
};

export function planLearnerSettings(level: PlanLevel, learners = 1000): PlanLearnerSettings {
  return {
    learners,
    seed: 2026 + ['begun', 'some', 'soon'].indexOf(level),
    level,
    start: levelStarts[level],
    lessonGain: 0.3,
    checkGain: 0.1,
    answerGain: 0.12,
    speed: [0.6, 1.4],
    pace: [0.7, 1.4],
    testDays: [10, 90],
  };
}

/** What happened to one simulated learner. */
export interface PlanLearnerResult {
  testDay: number;
  /** Whether the plan counted the learner provklar at the first start of the test day. */
  provklarOnTestDay: boolean;
  /** The true chance to pass on the test day. */
  truePassChance: number;
  /** The readiness estimate at the first start of the test day. */
  estimateOnTestDay: number;
  /** The first day on whose first start the learner was provklar. */
  provklarDay: number | undefined;
  /** The study minutes of each day. */
  minutes: number[];
  /** The daily goal of each day. */
  goals: number[];
}

const dayMs = 24 * 60 * 60 * 1000;
const start = Date.UTC(2027, 0, 4);
const pointIndex = new Map(
  planMoments.flatMap((moment) => moment.knowledgePoints).map((point, index) => [point, index]),
);
const questionIndex = new Map(planQuestions.map((question, index) => [question.id, index]));
const questionPoint = planQuestions.map((question) => pointIndex.get(question.knowledgePoint) ?? 0);
const momentById = new Map(planMoments.map((moment) => [moment.id, moment]));

/**
 * Each learner has a random source of their own, so that the same seed gives
 * the same learners whatever the plan makes them do.
 */
export function simulatePlanLearners(settings: PlanLearnerSettings): PlanLearnerResult[] {
  return Array.from({ length: settings.learners }, (_, index) =>
    simulatePlanLearner(settings, seededRandom(settings.seed * 100_003 + index)),
  );
}

function between(range: readonly [number, number], random: Random): number {
  return range[0] + (range[1] - range[0]) * random();
}

function simulatePlanLearner(settings: PlanLearnerSettings, random: Random): PlanLearnerResult {
  const base = between(settings.start, random);
  const speed = between(settings.speed, random);
  const pace = between(settings.pace, random);
  const testDay =
    settings.testDays[0] + Math.floor((settings.testDays[1] - settings.testDays[0] + 1) * random());
  // The truth: the chance to answer each knowledge point right.
  const chance = Float64Array.from(pointIndex.keys(), () =>
    Math.min(0.97, Math.max(0.05, base + 0.2 * (random() - 0.5))),
  );
  const learn = (point: number, gain: number): void => {
    const now = chance[point] ?? 0;
    chance[point] = Math.min(0.97, now + speed * gain * (1 - now));
  };

  // What the app keeps.
  const events: AnswerEvent[] = [];
  const examSessionIds = new Set<string>();
  const states = new Map<string, MomentState>();
  const checkedAt = new Map<string, number>();
  const minutesByDay = new Map<number, number>();
  const activities: DoneActivity[] = [];
  const lastAnswered = new Float64Array(planQuestions.length).fill(-1);
  const lastRight = new Uint8Array(planQuestions.length);
  let firstStepTaken = false;
  let keptOrder: DayOrder | undefined;
  let keptGoal: KeptGoal | undefined;
  let time = start;
  let day = 0;
  let session = 0;

  const spend = (activity: StudyActivity, minutes: number, questions?: number): void => {
    activities.push({ activity, day, minutes, ...(questions === undefined ? {} : { questions }) });
    minutesByDay.set(day, (minutesByDay.get(day) ?? 0) + minutes);
    time += minutes * 60 * 1000;
  };
  const answer = (index: number, sessionId: string): void => {
    const point = questionPoint[index] ?? 0;
    const correct = random() < (chance[point] ?? 0);
    const question = planQuestions[index];
    if (question === undefined) return;
    events.push({ questionId: question.id, correct, sessionId, answeredAt: time });
    lastAnswered[index] = time;
    lastRight[index] = correct ? 1 : 0;
    learn(point, settings.answerGain);
    time += 1000;
  };
  const practise = (
    ids: readonly string[],
    activity: StudyActivity,
    sessionId = `s${String(session)}`,
  ): void => {
    for (const id of ids) answer(questionIndex.get(id) ?? 0, sessionId);
    spend(activity, ids.length * 0.5 * pace, ids.length);
  };
  const check = (moment: PlanMoment): void => {
    const answers = Array.from({ length: checkQuestions }, (_, index) => {
      const point = pointIndex.get(moment.knowledgePoints[index % pointsPerMoment] ?? '') ?? 0;
      const correct = random() < (chance[point] ?? 0);
      learn(point, settings.checkGain);
      return { correct };
    });
    states.set(moment.id, momentState(answers));
    checkedAt.set(moment.id, time);
    spend('check', 2 * pace);
  };
  /** The moment's questions not answered yet first, then the wrong ones, then the oldest. */
  const momentQuestions = (moment: PlanMoment): string[] => {
    const ids = moment.knowledgePoints.flatMap((point) =>
      Array.from({ length: questionsPerPoint }, (_, index) => `${point}-q${String(index + 1)}`),
    );
    const rank = (id: string): number => {
      const index = questionIndex.get(id) ?? 0;
      const at = lastAnswered[index] ?? -1;
      if (at < 0) return -2 + random();
      if (lastRight[index] === 0) return -1 + random();
      return at;
    };
    return ids
      .map((id) => ({ id, rank: rank(id) }))
      .sort((a, b) => a.rank - b.rank)
      .slice(0, 10)
      .map((item) => item.id);
  };
  const take = (step: PlanStep): void => {
    session += 1;
    switch (step.kind) {
      case 'moment': {
        const moment = momentById.get(step.moment);
        if (moment === undefined) return;
        if (step.lesson) {
          for (const point of moment.knowledgePoints) {
            learn(pointIndex.get(point) ?? 0, settings.lessonGain);
          }
          spend('lesson', 6 * pace);
        }
        check(moment);
        practise(momentQuestions(moment), 'practice');
        break;
      }
      case 'questions': {
        const perArea = Math.ceil(step.questions / testAreas.length);
        const ids = testAreas.flatMap((area) =>
          shuffle(
            planQuestions.filter((question) => question.testArea === area),
            random,
          )
            .slice(0, perArea)
            .map((question) => question.id),
        );
        practise(ids.slice(0, step.questions), 'practice');
        break;
      }
      case 'warm-up':
        practise(warmUpQuestions({ scope: planQuestions, events, now: time }, random), 'warm-up');
        break;
      case 'repetition':
        practise(
          repetitionQuestions({ scope: planQuestions, events, now: time }, random),
          'practice',
        );
        break;
      case 'mistakes':
        practise(step.questions, 'mistakes');
        break;
      case 'weak':
        practise(step.questions, 'practice');
        break;
      case 'checks':
        for (const id of step.moments) {
          const moment = momentById.get(id);
          if (moment !== undefined) check(moment);
        }
        break;
      case 'exam': {
        const exam = assembleExam(planQuestions, planFormat, random, lastMet(events));
        const sessionId = `exam-${String(session)}`;
        examSessionIds.add(sessionId);
        for (const id of exam.paper.questionIds) answer(questionIndex.get(id) ?? 0, sessionId);
        spend(
          'exam',
          Math.min(planFormat.timeLimitMinutes, 35 * pace),
          exam.paper.questionIds.length,
        );
        break;
      }
    }
    firstStepTaken = true;
  };

  const result: PlanLearnerResult = {
    testDay,
    provklarOnTestDay: false,
    truePassChance: 0,
    estimateOnTestDay: 0,
    provklarDay: undefined,
    minutes: [],
    goals: [],
  };
  const plan = () =>
    planOfTheDay({
      level: settings.level,
      today: day,
      todayStart: start + day * dayMs,
      now: time,
      testDay,
      questions: planQuestions,
      events,
      examSessionIds,
      leftOpen: new Map(),
      format: planFormat,
      moments: planMoments,
      states,
      checkedAt,
      minutesByDay,
      activities,
      firstStepTaken,
      examInProgress: false,
      keptOrder,
      keptGoal,
    });

  for (day = 0; day <= testDay; day += 1) {
    time = start + day * dayMs + 17 * 60 * 60 * 1000;
    let today = plan();
    keptOrder = today.order;
    keptGoal = today.keptGoal;
    result.goals.push(today.goal.minutes);
    settings.onDay?.(day, today, minutesByDay.get(day - 1) ?? 0);
    if (today.provklar && result.provklarDay === undefined) result.provklarDay = day;
    if (day === testDay) {
      result.provklarOnTestDay = today.provklar;
      result.estimateOnTestDay = today.likely.probability;
      break;
    }
    for (let steps = 0; steps < 8; steps += 1) {
      const step = today.session[0];
      if (step === undefined) break;
      take(step);
      today = plan();
      keptOrder = today.order;
    }
    result.minutes.push(minutesByDay.get(day) ?? 0);
  }
  result.truePassChance = truePassChance(chance, lastMet(events), random);
  return result;
}

/** The true chance to pass an exam assembled now, averaged over 20 exams. */
function truePassChance(
  chance: Float64Array,
  met: ReadonlyMap<string, number>,
  random: Random,
): number {
  let sum = 0;
  for (let exam = 0; exam < 20; exam += 1) {
    const { key } = assembleExam(planQuestions, planFormat, random, met);
    let scores = [1];
    for (const id of key.scoredIds) {
      const p = chance[questionPoint[questionIndex.get(id) ?? 0] ?? 0] ?? 0;
      const next = new Array<number>(scores.length + 1).fill(0);
      scores.forEach((chanceOf, correct) => {
        next[correct] = (next[correct] ?? 0) + chanceOf * (1 - p);
        next[correct + 1] = (next[correct + 1] ?? 0) + chanceOf * p;
      });
      scores = next;
    }
    sum += scores.slice(key.passMark).reduce((total, value) => total + value, 0);
  }
  return sum / 20;
}

function shuffle<T>(items: readonly T[], random: Random): T[] {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const other = Math.floor(random() * (index + 1));
    const item = copy[index] as T;
    copy[index] = copy[other] as T;
    copy[other] = item;
  }
  return copy;
}

/** How many of the learners in a group are provklar on their test day. */
interface ProvklarShare {
  learners: number;
  share: number;
}

/** The report of TC-APP-146 for one level. */
export interface PlanSimulationReport {
  level: PlanLevel;
  learners: number;
  /** Provklar on the test day, by the days from the start to the test day. */
  days10to20: ProvklarShare;
  days21to41: ProvklarShare;
  days42to90: ProvklarShare;
  /** The target group: the learners whose test day is 21 days or more ahead. */
  target: ProvklarShare;
  meanGoal: number;
  highestGoal: number;
  meanMinutes: number;
  /** The mean true chance to pass on the test day. */
  meanTrueChance: number;
  /** The share of the learners whose true chance to pass is 9 in 10 or more on the test day. */
  trueChanceAtNine: number;
}

function provklarShare(results: readonly PlanLearnerResult[], from: number, to: number) {
  const group = results.filter((result) => result.testDay >= from && result.testDay <= to);
  const provklar = group.filter((result) => result.provklarOnTestDay).length;
  return { learners: group.length, share: provklar / Math.max(1, group.length) };
}

function mean(values: readonly number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / Math.max(1, values.length);
}

export function simulationReport(
  level: PlanLevel,
  results: readonly PlanLearnerResult[],
): PlanSimulationReport {
  const goals = results.flatMap((result) => result.goals);
  return {
    level,
    learners: results.length,
    days10to20: provklarShare(results, 10, 20),
    days21to41: provklarShare(results, 21, 41),
    days42to90: provklarShare(results, 42, 90),
    target: provklarShare(results, 21, Infinity),
    meanGoal: mean(goals),
    highestGoal: Math.max(...goals),
    meanMinutes: mean(results.flatMap((result) => result.minutes)),
    meanTrueChance: mean(results.map((result) => result.truePassChance)),
    trueChanceAtNine:
      results.filter((result) => result.truePassChance >= 0.9).length / results.length,
  };
}

/** The reports as a Markdown table, for the record of the analysis. */
export function reportTable(reports: readonly PlanSimulationReport[]): string {
  const percent = (value: number) => `${(100 * value).toFixed(1)} %`;
  const share = ({ share: value, learners }: ProvklarShare) =>
    `${percent(value)} of ${String(learners)}`;
  return [
    '| Level | Learners | Test 10 to 20 days ahead | 21 to 41 days | 42 to 90 days | 21 days or more (target 90 %) | Daily goal, mean and highest | Minutes a day, mean | True chance to pass, mean | True chance 9 in 10 or more |',
    '|---|---|---|---|---|---|---|---|---|---|',
    ...reports
      .map((report) =>
        [
          report.level,
          String(report.learners),
          share(report.days10to20),
          share(report.days21to41),
          share(report.days42to90),
          share(report.target),
          `${report.meanGoal.toFixed(0)} and ${String(report.highestGoal)} min`,
          `${report.meanMinutes.toFixed(0)} min`,
          percent(report.meanTrueChance),
          percent(report.trueChanceAtNine),
        ].join(' | '),
      )
      .map((row) => `| ${row} |`),
  ].join('\n');
}
