// Simulated learners for the readiness calibration of TC-APP-024. Each
// learner knows a share of each test area and learns, forgets and slips at
// random. They practise with the rules of adaptive practice and take an exam
// simulation every seventh day, for 14 to 40 days and at least until the
// estimate can be shown (SWR-APP-033). At the end, the truth that the app
// cannot see gives their chance to pass an exam assembled then.

import { masteryAfter } from '../src/answers.ts';
import {
  assembleExam,
  defaultMasteryThreshold,
  readinessMinimumAnswered,
  readinessMinimumPerArea,
  seededRandom,
  type AnswerEvent,
  type ExamFormat,
  type ExamQuestion,
  type Random,
} from '../src/index.ts';

/** How the simulated learners learn, forget and answer. */
export interface LearnerSettings {
  /** How many learners. */
  learners: number;
  seed: number;
  /** The chance that a known question is answered wrongly in practice. */
  slip: number;
  /** The same in exam simulations, where time pressure adds mistakes. */
  examSlip: number;
  /** The chance that an unknown question is answered correctly. */
  guess: number;
  /** The chance that the learner learns a question they did not know, from its answer and explanation. */
  learn: number;
  /** How much each answer raises the share of a test area that the learner knows without practice. */
  transfer: number;
  /** The chance that the learner forgets a known question on a given day. */
  forget: number;
  /**
   * When given, the learner stops after this many answers in practice,
   * without exam simulations, as a new learner does (TC-APP-137).
   */
  answers?: number;
}

export const defaultLearnerSettings: LearnerSettings = {
  learners: 1000,
  seed: 2024,
  slip: 0.05,
  examSlip: 0.07,
  guess: 0.3,
  learn: 0.3,
  transfer: 0.001,
  forget: 0.007,
};

/** One simulated learner: what the app records, and the truth that the app cannot see. */
export interface SimulatedLearner {
  events: AnswerEvent[];
  examSessionIds: Set<string>;
  now: number;
  /** The true chance to pass an exam simulation assembled now, averaged over 20 exams. */
  passRate: number;
  /** The true chances of each score of such an exam, averaged over the same 20 exams. */
  scoreChances: number[];
}

const testAreas = ['area-1', 'area-2', 'area-3', 'area-4', 'area-5'];
const perArea = 60;

/** A bank of 300 questions in five test areas, each question with its own knowledge point. */
export const simulatedQuestions: ExamQuestion[] = testAreas.flatMap((testArea) =>
  Array.from({ length: perArea }, (_, index) => {
    const id = `${testArea}-q${String(index + 1)}`;
    return { id, testArea, knowledgePoint: id };
  }),
);

/** The car B format of SYS-013, with the 70 questions spread evenly over five test areas (RISK-002). */
export const simulatedFormat: ExamFormat = {
  questions: 70,
  scored: 65,
  passMark: 52,
  timeLimitMinutes: 50,
  questionsPerTestArea: Object.fromEntries(testAreas.map((testArea) => [testArea, 14])),
};

const dayMs = 24 * 60 * 60 * 1000;
const start = Date.UTC(2027, 0, 4);
/** SWR-APP-027 and SWR-APP-028, as adaptive practice applies them. */
const repeatGap = 20;
const examEveryDays = 7;
const truthExams = 20;

export function simulateLearners(settings: LearnerSettings): SimulatedLearner[] {
  const random = seededRandom(settings.seed);
  return Array.from({ length: settings.learners }, () => simulateLearner(settings, random));
}

function simulateLearner(settings: LearnerSettings, random: Random): SimulatedLearner {
  const questions = simulatedQuestions;
  const count = questions.length;
  const areaIndex = questions.map((question) => testAreas.indexOf(question.testArea));
  const skill = 0.15 + 0.7 * random();
  const knownShare = testAreas.map(() => clamp(skill + 0.3 * (random() - 0.5), 0.02, 0.95));
  const days = 14 + Math.floor(27 * random());
  const perDay = 15 + Math.floor(26 * random());

  // The truth: 1 known, 0 not known, -1 not met yet.
  const known = new Int8Array(count).fill(-1);
  // What the app keeps per question (SWR-APP-024, SWR-APP-026, SWR-APP-027).
  const mastery = new Float64Array(count).fill(Number.NaN);
  const intervalDays = new Float64Array(count);
  const lastAt = new Float64Array(count);
  const lastCorrect = new Uint8Array(count);
  const lastSession = new Int32Array(count).fill(-1);
  const lastPosition = new Int32Array(count);

  const events: AnswerEvent[] = [];
  const examSessionIds = new Set<string>();
  const answeredPerArea = testAreas.map(() => 0);
  let time = start;

  const answer = (index: number, session: number, position: number, inExam: boolean): void => {
    const area = areaIndex[index] ?? 0;
    if (known[index] === -1) known[index] = random() < (knownShare[area] ?? 0) ? 1 : 0;
    const knew = known[index] === 1;
    const correct = knew
      ? random() >= (inExam ? settings.examSlip : settings.slip)
      : random() < settings.guess;
    const question = questions[index];
    if (question === undefined) return;
    events.push({
      questionId: question.id,
      correct,
      sessionId: sessionId(session, inExam),
      answeredAt: time,
    });
    if (!knew && random() < settings.learn) known[index] = 1;
    knownShare[area] = (knownShare[area] ?? 0) + settings.transfer * (1 - (knownShare[area] ?? 0));

    const before = mastery[index] ?? Number.NaN;
    if (Number.isNaN(before)) answeredPerArea[area] = (answeredPerArea[area] ?? 0) + 1;
    mastery[index] = masteryAfter(Number.isNaN(before) ? undefined : before, correct);
    // 1 day after the first correct answer, then 2.5 times longer (SWR-APP-026).
    const interval = intervalDays[index] ?? 0;
    intervalDays[index] = correct ? (interval === 0 ? 1 : Math.ceil(interval * 2.5)) : 0;
    lastAt[index] = time;
    lastCorrect[index] = correct ? 1 : 0;
    lastSession[index] = inExam ? -2 - session : session;
    lastPosition[index] = position;
    time += 20_000;
  };

  const groups = {
    due: [] as number[],
    weak: [] as number[],
    fresh: [] as number[],
    mastered: [] as number[],
  };
  const nextQuestion = (session: number, position: number, shownAt: Int32Array): number => {
    groups.due.length = 0;
    groups.weak.length = 0;
    groups.fresh.length = 0;
    groups.mastered.length = 0;
    for (let index = 0; index < count; index += 1) {
      const shown = shownAt[index] ?? -1;
      if (shown >= 0 && position - shown <= repeatGap) continue;
      const m = mastery[index] ?? Number.NaN;
      if (Number.isNaN(m)) {
        groups.fresh.push(index);
      } else if (isDue(index, session, position)) {
        groups.due.push(index);
      } else if (m < defaultMasteryThreshold) {
        groups.weak.push(index);
      } else {
        groups.mastered.push(index);
      }
    }
    const group =
      [groups.due, groups.weak, groups.fresh, groups.mastered].find((list) => list.length > 0) ??
      [];
    return group[Math.floor(random() * group.length)] ?? 0;
  };
  const isDue = (index: number, session: number, position: number): boolean => {
    if (lastCorrect[index] === 1)
      return time >= (lastAt[index] ?? 0) + (intervalDays[index] ?? 0) * dayMs;
    if (lastSession[index] !== session) return true;
    return position - 1 - (lastPosition[index] ?? 0) >= repeatGap;
  };

  const canEstimate = (): boolean =>
    answeredPerArea.reduce((sum, answered) => sum + answered, 0) >= readinessMinimumAnswered &&
    answeredPerArea.every((answered) => answered >= readinessMinimumPerArea);

  const stopAfter = settings.answers;
  const done = (day: number): boolean =>
    stopAfter === undefined ? day >= days && canEstimate() : events.length >= stopAfter;
  let day = 0;
  for (; !done(day); day += 1) {
    time = start + day * dayMs + 17 * 60 * 60 * 1000;
    for (let index = 0; index < count; index += 1) {
      if (known[index] === 1 && random() < settings.forget) known[index] = 0;
    }
    if (stopAfter === undefined && day % examEveryDays === examEveryDays - 1) {
      const exam = assembleExam(questions, simulatedFormat, random);
      examSessionIds.add(sessionId(day, true));
      exam.paper.questionIds.forEach((id, position) => {
        answer(indexOf(id), day, position, true);
      });
    }
    const shownAt = new Int32Array(count).fill(-1);
    for (let position = 0; position < perDay; position += 1) {
      if (stopAfter !== undefined && events.length >= stopAfter) break;
      const index = nextQuestion(day, position, shownAt);
      answer(index, day, position, false);
      shownAt[index] = position;
    }
  }

  const now = start + day * dayMs;
  const chance = (index: number): number => {
    const state = known[index];
    const area = knownShare[areaIndex[index] ?? 0] ?? 0;
    if (state === 1) return 1 - settings.examSlip;
    if (state === 0) return settings.guess;
    return area * (1 - settings.examSlip) + (1 - area) * settings.guess;
  };
  let passRate = 0;
  const scoreChances = new Array<number>(simulatedFormat.scored + 1).fill(0);
  for (let exam = 0; exam < truthExams; exam += 1) {
    const { key } = assembleExam(questions, simulatedFormat, random);
    let scores = [1];
    for (const id of key.scoredIds) {
      const p = chance(indexOf(id));
      const next = new Array<number>(scores.length + 1).fill(0);
      scores.forEach((chanceOf, correct) => {
        next[correct] = (next[correct] ?? 0) + chanceOf * (1 - p);
        next[correct + 1] = (next[correct + 1] ?? 0) + chanceOf * p;
      });
      scores = next;
    }
    passRate += scores.slice(key.passMark).reduce((sum, value) => sum + value, 0) / truthExams;
    scores.forEach((chance, score) => {
      scoreChances[score] = (scoreChances[score] ?? 0) + chance / truthExams;
    });
  }
  return { events, examSessionIds, now, passRate, scoreChances };
}

const indexById = new Map(simulatedQuestions.map((question, index) => [question.id, index]));

function indexOf(id: string): number {
  return indexById.get(id) ?? 0;
}

function sessionId(day: number, inExam: boolean): string {
  return `${inExam ? 'exam' : 'practice'}-${String(day)}`;
}

function clamp(value: number, low: number, high: number): number {
  return Math.min(high, Math.max(low, value));
}
