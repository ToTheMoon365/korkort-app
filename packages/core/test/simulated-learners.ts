// Simulated learners for the readiness calibration of TC-APP-024. Each
// learner knows a share of each test area and learns, forgets and slips at
// random. They practise with the rules of adaptive practice and take an exam
// simulation every seventh day, for 14 to 40 days or until the first day on
// which the estimate can be shown (SWR-APP-033). At the end, the truth that
// the app cannot see gives their chance to pass an exam assembled then.

import { masteryAfter } from '../src/answers.ts';
import {
  assembleExam,
  defaultMasteryThreshold,
  lastMet,
  readinessMinimumAnswers,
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
  /** The questions of the bank in each of the five test areas. */
  perArea: number;
  /** How many of them ask about the same rule. */
  perRule: number;
  /**
   * How much of what the learner knows about a rule, from the latest question
   * about it, carries over to its other questions: 0 for nothing, 1 for all.
   */
  carriesOver: number;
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
  /** When true, the learner stops on the first day on which the estimate can be shown. */
  untilShown?: boolean;
}

export const defaultLearnerSettings: LearnerSettings = {
  learners: 1000,
  perArea: 300,
  perRule: 1,
  carriesOver: 0,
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
  /** The true chance to pass an exam simulation assembled now, averaged over four exams. */
  passRate: number;
  /** The true chances of each score of such an exam, averaged over the same four exams. */
  scoreChances: number[];
}

const testAreas = ['area-1', 'area-2', 'area-3', 'area-4', 'area-5'];

/** A bank of questions in five test areas, with the questions of a rule after each other. */
export function simulatedBank({ perArea, perRule }: LearnerSettings): ExamQuestion[] {
  return testAreas.flatMap((testArea) =>
    Array.from({ length: perArea }, (_, index) => ({
      id: `${testArea}-q${String(index + 1)}`,
      testArea,
      knowledgePoint: `${testArea}-rule${String(Math.floor(index / perRule) + 1)}`,
    })),
  );
}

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
/** SWR-APP-025 to SWR-APP-028, as adaptive practice applies them. Each day is one sitting. */
const repeatGap = 20;
const newBetweenRepeats = 2;
const knownAtOnceDays = 7;
const examEveryDays = 7;
// The exams of a learner differ little: their new questions are alike, and those had longest ago are the same.
const truthExams = 4;

export function simulateLearners(settings: LearnerSettings): SimulatedLearner[] {
  const random = seededRandom(settings.seed);
  const questions = simulatedBank(settings);
  return Array.from({ length: settings.learners }, () =>
    simulateLearner(questions, settings, random),
  );
}

function simulateLearner(
  questions: readonly ExamQuestion[],
  settings: LearnerSettings,
  random: Random,
): SimulatedLearner {
  const count = questions.length;
  const indexById = new Map(questions.map((question, index) => [question.id, index]));
  const indexOf = (id: string): number => indexById.get(id) ?? 0;
  const areaIndex = questions.map((question) => testAreas.indexOf(question.testArea));
  const skill = 0.15 + 0.7 * random();
  const knownShare = testAreas.map(() => clamp(skill + 0.3 * (random() - 0.5), 0.02, 0.95));
  const days = 14 + Math.floor(27 * random());
  const perDay = 15 + Math.floor(26 * random());

  // The truth: 1 known, 0 not known, -1 not met yet, for each question and for each rule.
  const known = new Int8Array(count).fill(-1);
  const knownRule = new Map<string, number>();
  /** The chance that the learner knows a question that they have not met. */
  const chanceToKnow = (index: number): number => {
    const share = knownShare[areaIndex[index] ?? 0] ?? 0;
    const rule = knownRule.get(questions[index]?.knowledgePoint ?? '');
    return rule === undefined
      ? share
      : settings.carriesOver * rule + (1 - settings.carriesOver) * share;
  };
  // What the app keeps per question (SWR-APP-024, SWR-APP-026, SWR-APP-027).
  const mastery = new Float64Array(count).fill(Number.NaN);
  const intervalDays = new Float64Array(count);
  const lastAt = new Float64Array(count);
  const lastCorrect = new Uint8Array(count);
  const lastSession = new Int32Array(count).fill(-1);
  const lastPosition = new Int32Array(count);
  /** The questions not answered yet, and those answered, so that a large bank takes no longer. */
  const fresh = questions.map((_, index) => index);
  const had: number[] = [];

  const events: AnswerEvent[] = [];
  const examSessionIds = new Set<string>();
  const answersPerArea = testAreas.map(() => 0);
  let newInRow = 0;
  let time = start;

  const answer = (index: number, session: number, position: number, inExam: boolean): void => {
    const area = areaIndex[index] ?? 0;
    if (known[index] === -1) known[index] = random() < chanceToKnow(index) ? 1 : 0;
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
    knownRule.set(question.knowledgePoint, known[index] ?? 0);
    knownShare[area] = (knownShare[area] ?? 0) + settings.transfer * (1 - (knownShare[area] ?? 0));

    const before = mastery[index] ?? Number.NaN;
    const isNew = Number.isNaN(before);
    newInRow = isNew ? newInRow + 1 : 0;
    if (isNew) {
      fresh.splice(fresh.indexOf(index), 1);
      had.push(index);
    }
    answersPerArea[area] = (answersPerArea[area] ?? 0) + 1;
    mastery[index] = masteryAfter(isNew ? undefined : before, correct);
    // A week after a correct answer at the first try, 1 day after the first correct one to
    // what was wrong, and then 2.5 times longer (SWR-APP-026).
    const interval = intervalDays[index] ?? 0;
    const nextDays = isNew ? knownAtOnceDays : interval === 0 ? 1 : Math.ceil(interval * 2.5);
    intervalDays[index] = correct ? nextDays : 0;
    lastAt[index] = time;
    lastCorrect[index] = correct ? 1 : 0;
    lastSession[index] = inExam ? -2 - session : session;
    lastPosition[index] = position;
    time += 20_000;
  };

  const nextQuestion = (session: number, position: number, shownAt: Int32Array): number => {
    const mayRepeat = position > 0 && newInRow >= newBetweenRepeats;
    if (fresh.length > 0 && !mayRepeat) return oneOf(fresh);
    const missed: number[] = [];
    const due: number[] = [];
    const weak: number[] = [];
    const mastered: number[] = [];
    for (const index of had) {
      const shown = shownAt[index] ?? -1;
      if (shown >= 0 && position - shown <= repeatGap) continue;
      if (isDue(index, session, position)) (lastCorrect[index] === 1 ? due : missed).push(index);
      else if ((mastery[index] ?? 0) < defaultMasteryThreshold) weak.push(index);
      else mastered.push(index);
    }
    const again = missed.length > 0 ? missed : due;
    if (fresh.length > 0 && again.length === 0) return oneOf(fresh);
    const repeats = [again, weak, mastered].find((list) => list.length > 0) ?? [];
    repeats.sort((a, b) => (lastAt[a] ?? 0) - (lastAt[b] ?? 0));
    return oneOf(repeats.slice(0, Math.max(5, Math.ceil(repeats.length / 4))));
  };
  const oneOf = (group: readonly number[]): number =>
    group[Math.floor(random() * group.length)] ?? 0;
  const isDue = (index: number, session: number, position: number): boolean => {
    if (lastCorrect[index] === 1)
      return time >= (lastAt[index] ?? 0) + (intervalDays[index] ?? 0) * dayMs;
    if (lastSession[index] !== session) return true;
    return position - 1 - (lastPosition[index] ?? 0) >= repeatGap;
  };

  const canEstimate = (): boolean =>
    events.length >= readinessMinimumAnswers &&
    answersPerArea.every((answers) => answers >= readinessMinimumPerArea);

  const stopAfter = settings.answers;
  const done = (day: number): boolean =>
    stopAfter === undefined
      ? canEstimate() && (settings.untilShown === true || day >= days)
      : events.length >= stopAfter;
  let day = 0;
  for (; !done(day); day += 1) {
    time = start + day * dayMs + 17 * 60 * 60 * 1000;
    for (let index = 0; index < count; index += 1) {
      if (known[index] === 1 && random() < settings.forget) known[index] = 0;
    }
    if (stopAfter === undefined && day % examEveryDays === examEveryDays - 1) {
      const exam = assembleExam(questions, simulatedFormat, random, lastMet(events));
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
    if (state === 1) return 1 - settings.examSlip;
    if (state === 0) return settings.guess;
    const share = chanceToKnow(index);
    return share * (1 - settings.examSlip) + (1 - share) * settings.guess;
  };
  let passRate = 0;
  const met = lastMet(events);
  const scoreChances = new Array<number>(simulatedFormat.scored + 1).fill(0);
  for (let exam = 0; exam < truthExams; exam += 1) {
    const { key } = assembleExam(questions, simulatedFormat, random, met);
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

function sessionId(day: number, inExam: boolean): string {
  return `${inExam ? 'exam' : 'practice'}-${String(day)}`;
}

function clamp(value: number, low: number, high: number): number {
  return Math.min(high, Math.max(low, value));
}
