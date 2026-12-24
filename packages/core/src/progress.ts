import { inAnswerOrder, masteryAfter, type AnswerEvent } from './answers.ts';
import { metAgain, type ExamFormat, type ExamQuestion } from './exam.ts';

/** SWR-APP-033: the readiness estimate needs 150 answers to questions of the package. */
export const readinessMinimumAnswers = 150;
/** SWR-APP-033: and 10 of them in each test area of the exam format. */
export const readinessMinimumPerArea = 10;

/** SWR-APP-031 uses the exam simulations of the last 30 days. */
const windowDays = 30;
const dayMs = 24 * 60 * 60 * 1000;

/**
 * The lower edges of the ranges of mastery estimates, and of days since a
 * question's previous answer, in which the learner's own answers calibrate
 * the mastery estimates.
 */
const masteryEdges = [0.4, 0.7, 0.85, 0.95];
const elapsedDayEdges = [2, 7, 21];
/** How many answers the mastery estimates themselves count as in a mastery range. */
const masteryRangeWeight = 10;
/** How many answers the calibration of a mastery range counts as in each of its time ranges. */
const elapsedRangeWeight = 10;
/** First answers lose half their weight in this many days, so recent learning counts most. */
const firstAnswerHalfLifeDays = 14;
/** How many first answers the accuracy in all areas counts as in one area. */
const areaPriorWeight = 5;
/**
 * How many first answers an accuracy of one half counts as in all areas, so
 * that a learner whose first answers happen to go well is not told too much.
 */
const overallPriorWeight = 6;
/** How many exam answers the estimate from practice counts as against the exam simulations of the last 30 days. */
const examPriorWeight = 35;
/**
 * How much of the variance of the exam correction and of the accuracy on new
 * questions the estimate averages over. With all of it the range of the likely
 * score held 9 scores in 10 instead of 8, because the variances count no
 * practice answers. At these shares the simulations of TC-APP-024 and
 * TC-APP-137 hold both the readiness estimate and the range.
 */
const examVarianceShare = 0.15;
const newVarianceShare = 0.6;
/** The chance of answering a question right by a guess, with three or four options. */
const guessShare = 0.3;
/** The share of what a learner knows beyond a guess that they forget in a day. Their own answers correct it. */
const forgottenPerDay = 0.005;
/**
 * How far what the learner knows about a rule carries over to a new question
 * about it: halfway from their accuracy on new questions up to the mastery of
 * a rule that they last had right, or down to that of one they last had wrong.
 * Their own answers correct it.
 */
const ruleCarriesOver = 0.5;
/**
 * Gauss–Hermite nodes and weights, with which the probability of passing is
 * averaged over the uncertainty of the expected shares.
 */
const uncertaintyNodes = [
  [-2.020182870456086, 0.01995324205904591],
  [-0.9585724646138185, 0.3936193231522412],
  [0, 0.9453087204829419],
  [0.9585724646138185, 0.3936193231522412],
  [2.020182870456086, 0.01995324205904591],
] as const;
const uncertaintyWeight = uncertaintyNodes.reduce((sum, [, weight]) => sum + weight, 0);

/** The questions of the package that the learner can get, and the learner's answers. */
export interface ProgressRequest {
  /** The questions of the package in the installed release. Answers to other questions do not count (SWR-APP-113). */
  questions: readonly ExamQuestion[];
  /** All the learner's answer events of the package. */
  events: readonly AnswerEvent[];
  /** The time now, in milliseconds since 1970-01-01 UTC. */
  now: number;
}

/** The learner's answers so far, and what the readiness estimate still needs (SWR-APP-033). */
export interface ReadinessData {
  /**
   * The answers to questions of the package. Every answer counts, also a new
   * one to a question that the learner has answered before, so the count
   * grows with everything that the learner does (D-201).
   */
  answers: number;
  /** Of them, the answers per test area of the exam format. */
  answersPerArea: Readonly<Record<string, number>>;
  /** The questions of the package with an answer, each counted once. */
  answered: number;
  /** Of them, the questions per test area of the exam format. */
  answeredPerArea: Readonly<Record<string, number>>;
  /**
   * The fewest further answers before the estimate can be shown: 0 when
   * there are enough.
   */
  needed: number;
}

/**
 * Counts the answers in all and per test area of the format, and how many
 * more the learner needs: at least 150, and 10 in each test area. A new
 * answer counts towards both, so the learner needs the larger of the two
 * shortfalls. Practice brings so many new questions that the estimate is as
 * well calibrated after 150 answers as the simulation of TC-APP-024 asks.
 */
export function readinessData(request: ProgressRequest & { format: ExamFormat }): ReadinessData {
  const areaOf = new Map(request.questions.map((question) => [question.id, question.testArea]));
  const areas = Object.keys(request.format.questionsPerTestArea);
  const answersPerArea: Record<string, number> = Object.fromEntries(areas.map((area) => [area, 0]));
  const answeredPerArea = { ...answersPerArea };
  const answered = new Set<string>();
  let answers = 0;
  for (const { questionId } of request.events) {
    const area = areaOf.get(questionId);
    if (area === undefined) continue;
    answers += 1;
    answersPerArea[area] = (answersPerArea[area] ?? 0) + 1;
    if (answered.has(questionId)) continue;
    answered.add(questionId);
    answeredPerArea[area] = (answeredPerArea[area] ?? 0) + 1;
  }
  const areaShortfall = areas.reduce(
    (sum, area) => sum + Math.max(0, readinessMinimumPerArea - (answersPerArea[area] ?? 0)),
    0,
  );
  const needed = Math.max(0, readinessMinimumAnswers - answers, areaShortfall);
  return { answers, answersPerArea, answered: answered.size, answeredPerArea, needed };
}

export interface ReadinessRequest extends ProgressRequest {
  /** The exam format of the installed release. */
  format: ExamFormat;
  /** The study sessions that were exam simulations. */
  examSessionIds: ReadonlySet<string>;
}

/** The expected share of correct answers in one test area of an exam simulation (SWR-APP-032). */
export interface AreaReadiness {
  testArea: string;
  /** Between 0 and 1. */
  expectedShare: number;
}

/** The readiness estimate (SWR-APP-031, SWR-APP-032). */
export interface Readiness {
  /** The probability of passing an exam simulation assembled by the format, between 0 and 1. */
  probability: number;
  /** The test areas that the format draws questions from, in the format's order. */
  areas: AreaReadiness[];
}

/**
 * Estimates the probability that the learner passes an exam simulation that
 * the format assembles from the package's questions (SWR-APP-031), and the
 * expected share of correct answers in each test area (SWR-APP-032).
 *
 * 1. A question not yet answered counts with the learner's accuracy on new
 *    questions of its area: the share of first answers that were correct.
 *    Recent first answers weigh most, because the learner learns, and an area
 *    with few first answers leans on the accuracy in all areas. When the
 *    learner has answered other questions about its rule, the question counts
 *    halfway towards what they know about that rule by now, so a mistake put
 *    right or a rule forgotten moves the estimate too. Their first answers to
 *    such questions show how far that beats or falls short, and count towards
 *    the accuracy without it, because an exam asks about rules that the
 *    learner has never met too.
 * 2. A question that the learner has answered counts with its mastery
 *    estimate (SWR-APP-024), which fades with the days since and is calibrated
 *    by the learner's own answers. Every answer to a question answered before
 *    shows how far the learner's answers beat or fell short of the estimate,
 *    by range of estimates and by the days since the question's previous
 *    answer, so that forgetting counts.
 * 3. The exam simulations of the last 30 days correct the estimate. Each exam
 *    answer is compared with what steps 1 and 2 expected just before it, and
 *    the mean difference moves every area. Without exam simulations the
 *    estimate rests on practice alone.
 * 4. The expected share of an area is the mean over the questions that an exam
 *    now would draw from: those that the learner has never had, and when they
 *    are too few, those had longest ago (SWR-APP-297). The real test asks
 *    about new questions too, so knowing the practised ones by heart does not
 *    flatter the estimate. The probability of passing counts the answers as
 *    independent answers at the areas' shares, with the unscored questions
 *    chosen at random (`passProbability`).
 * 5. The estimate allows for its own uncertainty. The fewer answers it rests
 *    on, the wider the range of shares around the expected ones over which it
 *    averages the probability of passing.
 *
 * The simulation of TC-APP-024 checks the calibration. Show the estimate only
 * when `readinessData` needs no more answers (SWR-APP-033).
 */
export function estimateReadiness(request: ReadinessRequest): Readiness {
  const { areas, chances } = scoreEstimate(request);
  return { probability: atLeast(chances, request.format.passMark), areas };
}

/** The likely score of an exam simulation (SWR-APP-174). */
export interface LikelyScore {
  /** The expected number of correct answers of the scored questions. */
  expected: number;
  /** The lowest score of the range in which the score falls with 80 % probability. */
  low: number;
  /** The highest score of that range. */
  high: number;
  /** The probability of passing, the share of the scores at or above the pass mark (SWR-APP-031). */
  probability: number;
  /**
   * The expected share of each test area of the format, which the score rests
   * on, so that Home can name the area where the learner is weakest (D-163).
   */
  areas: AreaReadiness[];
}

/** The likely score at one time (SWR-APP-288). */
export interface ScoreAt {
  /** The time, in milliseconds since 1970-01-01 UTC. */
  at: number;
  /** The expected number of correct answers of the scored questions, as in `LikelyScore`. */
  expected: number;
  /** The expected share of each test area of the format, in the format's order. */
  areas: AreaReadiness[];
}

/**
 * Estimates the score of an exam simulation that the format assembles now
 * (SWR-APP-174), from the same mastery estimates and exam simulations as
 * `estimateReadiness`: the expected score, and the range from the 10th to the
 * 90th percentile of the scores, in which the score falls 8 times in 10. The
 * range is wide after few answers and narrows as the learner answers. Show it
 * from the 20th answer (SWR-APP-175).
 */
export function estimateLikelyScore(request: ReadinessRequest): LikelyScore {
  const { areas, expected, chances } = scoreEstimate(request);
  return {
    expected,
    // The whole scores whose half points lie within the 10th and 90th
    // percentiles, so that the range holds close to 8 scores in 10, where
    // whole percentiles would hold their ends' chances in full.
    low: Math.min(request.format.scored, Math.max(0, Math.round(percentile(chances, 0.1) + 0.5))),
    high: Math.max(0, Math.min(request.format.scored, Math.round(percentile(chances, 0.9) - 0.5))),
    probability: atLeast(chances, request.format.passMark),
    areas,
  };
}

/**
 * The likely score at each of `times`, from the answers given until then, in
 * the order of time (SWR-APP-288). Each is the score that `estimateLikelyScore`
 * gave at that time, so the app can draw the score over time without having
 * stored it. One pass over the answers gives them all, because ten estimates of
 * their own would keep a phone waiting.
 */
export function likelyScoresAt(
  request: Omit<ReadinessRequest, 'now'>,
  times: readonly number[],
): ScoreAt[] {
  const model = learnerModel(request);
  const events = inAnswerOrder(request.events);
  let taken = 0;
  return [...times]
    .sort((a, b) => a - b)
    .map((at) => {
      for (let event = events[taken]; event !== undefined; event = events[taken]) {
        if (event.answeredAt > at) break;
        model.add(event);
        taken += 1;
      }
      const outlook = model.at(at);
      return { at, expected: expectedScore(request.format, outlook), areas: outlook.areas };
    });
}

/**
 * Steps 1 to 5 of `estimateReadiness`: the expected share of each test area,
 * the expected score, and the chances of each score of the scored questions,
 * averaged over the uncertainty of the shares.
 */
function scoreEstimate(request: ReadinessRequest): {
  areas: AreaReadiness[];
  expected: number;
  chances: number[];
} {
  const model = learnerModel(request);
  for (const event of inAnswerOrder(request.events)) model.add(event);
  const outlook = model.at(request.now);
  const chances = new Array<number>(request.format.scored + 1).fill(0);
  for (const { weight, areas } of uncertainShares(outlook)) {
    scoreChances(request.format, areas).forEach((chance, score) => {
      chances[score] = (chances[score] ?? 0) + weight * chance;
    });
  }
  return { areas: outlook.areas, expected: expectedScore(request.format, outlook), chances };
}

/** Step 5 of `estimateReadiness`: the shares around the expected ones, each with its weight of 1 in all. */
function uncertainShares({ areas, spread }: Outlook): { weight: number; areas: AreaReadiness[] }[] {
  return uncertaintyNodes.map(([node, weight]) => {
    const offset = node * Math.SQRT2 * spread;
    return {
      weight: weight / uncertaintyWeight,
      areas: areas.map((area) => ({ ...area, expectedShare: clamp(area.expectedShare + offset) })),
    };
  });
}

/**
 * The mean of the scores by their chances. The unscored questions are a random
 * choice, so the scored ones hold the same share of correct answers as all, and
 * the mean needs no chances.
 */
function expectedScore(format: ExamFormat, outlook: Outlook): number {
  let correct = 0;
  let questions = 0;
  for (const { weight, areas } of uncertainShares(outlook)) {
    for (const { testArea, expectedShare } of areas) {
      const count = format.questionsPerTestArea[testArea] ?? 0;
      correct += weight * count * expectedShare;
      questions += weight * count;
    }
  }
  return questions === 0 ? 0 : (correct / questions) * format.scored;
}

/**
 * The chance that the correct scored answers reach the pass mark, when every
 * answer is independent and correct with its area's expected share.
 */
export function passProbability(format: ExamFormat, areas: readonly AreaReadiness[]): number {
  return atLeast(scoreChances(format, areas), format.passMark);
}

/**
 * The chances of each score from 0 to the number of scored questions, when
 * every answer is independent and correct with its area's expected share.
 *
 * The exam leaves a random choice of its questions unscored, and that choice
 * does not depend on the answers. With c correct answers among all the exam's
 * questions, the correct answers among the unscored ones therefore follow the
 * hypergeometric distribution, and the score is c minus them.
 */
function scoreChances(format: ExamFormat, areas: readonly AreaReadiness[]): number[] {
  let correctInAll = [1];
  let questions = 0;
  for (const testArea of examAreas(format)) {
    const share = areas.find((area) => area.testArea === testArea)?.expectedShare;
    if (share === undefined) throw new Error(`Test area ${testArea} has no expected share.`);
    const count = format.questionsPerTestArea[testArea] ?? 0;
    correctInAll = convolve(correctInAll, binomial(count, share));
    questions += count;
  }
  const unscored = questions - format.scored;
  const allWays = choose(questions, unscored);
  const chances = new Array<number>(format.scored + 1).fill(0);
  correctInAll.forEach((chance, correct) => {
    for (let inUnscored = 0; inUnscored <= Math.min(correct, unscored); inUnscored += 1) {
      const score = correct - inUnscored;
      if (score > format.scored) continue;
      const ways = choose(correct, inUnscored) * choose(questions - correct, unscored - inUnscored);
      chances[score] = (chances[score] ?? 0) + (chance * ways) / allWays;
    }
  });
  return chances;
}

/** The chance of a score at or above `mark`. */
function atLeast(chances: readonly number[], mark: number): number {
  return clamp(chances.slice(mark).reduce((sum, chance) => sum + chance, 0));
}

/**
 * Where the scores reach the probability `share`, when each score's chance is
 * spread evenly over the half points on its sides, so that score k covers
 * k - 0.5 to k + 0.5.
 */
function percentile(chances: readonly number[], share: number): number {
  let below = 0;
  for (let score = 0; score < chances.length; score += 1) {
    const chance = chances[score] ?? 0;
    if (chance > 0 && below + chance >= share) return score - 0.5 + (share - below) / chance;
    below += chance;
  }
  return chances.length - 0.5;
}

/** The test areas that the format draws questions from, in its order. */
function examAreas(format: ExamFormat): string[] {
  return Object.entries(format.questionsPerTestArea)
    .filter(([, count]) => count > 0)
    .map(([testArea]) => testArea);
}

/** Answers that calibrate the mastery estimates: how many, how many correct, and the sum of the estimates before them. */
interface Tally {
  answers: number;
  correct: number;
  expected: number;
}

/** What the answers until a time say about an exam simulation then: steps 1 to 4 of `estimateReadiness`. */
interface Outlook {
  /** The expected share of each test area of the format, in the format's order. */
  areas: AreaReadiness[];
  /**
   * The standard deviation of the expected shares, from three variances: that
   * of the exam correction, from the exam answers and the 35 that practice
   * counts as; and, by their shares of the questions that the exam would draw
   * from, that of the accuracy on new questions, and that of the questions
   * answered before, each known by about one answer.
   */
  spread: number;
}

interface LearnerModel {
  /** Takes the learner's next answer. The answers come in the order the learner gave them. */
  add(event: AnswerEvent): void;
  /** The outlook at the time `now`, from the answers taken so far. The times never go backwards. */
  at(now: number): Outlook;
}

/** What the learner knows about a question or a rule, from the answers about it: the mastery estimate, and when the last answer came. */
interface Known {
  mastery: number;
  answeredAt: number;
}

/** A rule that the learner has answered a question about, and whether the last answer about it was right. */
interface KnownRule extends Known {
  right: boolean;
}

/** A question that the learner has answered, as the model keeps it. */
interface AnsweredQuestion extends Known, ExamQuestion {}

/** The chance of answering a question right after `days` without it, from its mastery estimate then. */
function faded(mastery: number, days: number): number {
  return guessShare + (mastery - guessShare) * (1 - forgottenPerDay) ** Math.max(0, days);
}

/** Steps 1 to 4 of `estimateReadiness`, in one pass over the answers. */
function learnerModel(request: Omit<ReadinessRequest, 'events' | 'now'>): LearnerModel {
  const { questions, format, examSessionIds } = request;
  const questionOf = new Map(questions.map((question) => [question.id, question]));
  const questionsIn = new Map<string, ExamQuestion[]>();
  for (const question of questionOf.values()) {
    const inArea = questionsIn.get(question.testArea);
    if (inArea === undefined) questionsIn.set(question.testArea, [question]);
    else inArea.push(question);
  }
  const records = new Map<string, AnsweredQuestion>();
  const byMastery = masteryEdges.map(emptyTally).concat(emptyTally());
  const byElapsed = byMastery.map(() => elapsedDayEdges.map(emptyTally).concat(emptyTally()));
  /** What the learner knows about each rule, from every answer to a question about it. */
  const rules = new Map<string, KnownRule>();
  /** The first answers to questions about a rule that the learner had met, by the mastery of the rule. */
  const byRule = masteryEdges.map(emptyTally).concat(emptyTally());
  const firstAnswers = new FirstAnswers();
  const examAnswers: { answeredAt: number; difference: number }[] = [];

  const correction = (mastery: number, days: number): number => {
    const range = rangeOf(mastery, masteryEdges);
    const own = byMastery[range] ?? emptyTally();
    const ownCorrection = (own.correct - own.expected) / (own.answers + masteryRangeWeight);
    const cell = byElapsed[range]?.[rangeOf(days, elapsedDayEdges)] ?? emptyTally();
    return (
      (cell.correct - cell.expected + elapsedRangeWeight * ownCorrection) /
      (cell.answers + elapsedRangeWeight)
    );
  };
  /** The chance that the learner answers a question that they have had correctly at the time `at`, before the exam correction. */
  const expectedOf = (record: Known, at: number): number => {
    const days = Math.max(0, (at - record.answeredAt) / dayMs);
    return clamp(faded(record.mastery, days) + correction(record.mastery, days));
  };
  /**
   * The same for a new question about a rule that the learner has met, before
   * their own answers correct it. A right answer never lowers what a new
   * question about the rule is expected to give, and a wrong one never raises it.
   */
  const carriedOver = (rule: KnownRule, accuracy: number, at: number): number => {
    const beyond = faded(rule.mastery, (at - rule.answeredAt) / dayMs) - accuracy;
    return accuracy + ruleCarriesOver * (rule.right ? Math.max(0, beyond) : Math.min(0, beyond));
  };
  /** The same for a new question about any rule, from the accuracy on new questions of its area. */
  const expectedOfNew = (knowledgePoint: string, accuracy: number, at: number): number => {
    const rule = rules.get(knowledgePoint);
    if (rule === undefined) return accuracy;
    const own = byRule[rangeOf(rule.mastery, masteryEdges)] ?? emptyTally();
    const ownCorrection = (own.correct - own.expected) / (own.answers + masteryRangeWeight);
    return clamp(carriedOver(rule, accuracy, at) + ownCorrection);
  };

  return {
    add: ({ questionId, correct, sessionId, answeredAt }) => {
      const question = questionOf.get(questionId);
      if (question === undefined) return;
      const { testArea, knowledgePoint } = question;
      firstAnswers.ageTo(answeredAt);
      const accuracy = firstAnswers.accuracy(testArea);
      const record = records.get(questionId);
      const rule = rules.get(knowledgePoint);
      if (examSessionIds.has(sessionId)) {
        const expected =
          record === undefined
            ? expectedOfNew(knowledgePoint, accuracy, answeredAt)
            : expectedOf(record, answeredAt);
        examAnswers.push({ answeredAt, difference: Number(correct) - expected });
      }
      if (record === undefined) {
        const fromRule = expectedOfNew(knowledgePoint, accuracy, answeredAt) - accuracy;
        firstAnswers.add(testArea, Number(correct) - fromRule);
        if (rule !== undefined) {
          const expected = carriedOver(rule, accuracy, answeredAt);
          count(byRule[rangeOf(rule.mastery, masteryEdges)], correct, expected);
        }
      } else {
        const range = rangeOf(record.mastery, masteryEdges);
        const days = (answeredAt - record.answeredAt) / dayMs;
        const expected = faded(record.mastery, days);
        count(byMastery[range], correct, expected);
        count(byElapsed[range]?.[rangeOf(days, elapsedDayEdges)], correct, expected);
      }
      const mastery = masteryAfter(record?.mastery, correct);
      records.set(questionId, { id: questionId, testArea, knowledgePoint, mastery, answeredAt });
      rules.set(knowledgePoint, {
        mastery: masteryAfter(rule?.mastery, correct),
        answeredAt,
        right: correct,
      });
    },
    at: (now) => {
      firstAnswers.ageTo(now);
      const recent = examAnswers.filter(({ answeredAt }) => answeredAt >= now - windowDays * dayMs);
      const examWeight = recent.length + examPriorWeight;
      const examShift = recent.reduce((sum, { difference }) => sum + difference, 0) / examWeight;

      const answered = new Map<string, AnsweredQuestion[]>();
      for (const record of records.values()) {
        answered.set(record.testArea, [...(answered.get(record.testArea) ?? []), record]);
      }
      let unansweredShare = 0;
      let answeredInDraw = 0;
      const areas = examAreas(format).map((testArea, _, all) => {
        const ofArea = questionsIn.get(testArea) ?? [];
        if (ofArea.length === 0) {
          throw new Error(`Test area ${testArea} of the exam format has no questions.`);
        }
        const unanswered = ofArea.filter(({ id }) => !records.has(id));
        const comeAgain = metAgain(
          answered.get(testArea) ?? [],
          (record) => record.answeredAt,
          unanswered,
          format.questionsPerTestArea[testArea] ?? 0,
        );
        const accuracy = firstAnswers.accuracy(testArea);
        const expected =
          comeAgain.reduce((sum, record) => sum + expectedOf(record, now), 0) +
          unanswered.reduce(
            (sum, { knowledgePoint }) => sum + expectedOfNew(knowledgePoint, accuracy, now),
            0,
          );
        const inDraw = unanswered.length + comeAgain.length;
        unansweredShare += unanswered.length / inDraw / all.length;
        answeredInDraw += comeAgain.length;
        return { testArea, expectedShare: clamp(expected / inDraw + examShift) };
      });

      const share =
        areas.reduce((sum, area) => sum + area.expectedShare, 0) / Math.max(1, areas.length);
      const ofOneAnswer = share * (1 - share);
      const spread = Math.sqrt(
        (examVarianceShare * ofOneAnswer) / examWeight +
          newVarianceShare * unansweredShare ** 2 * firstAnswers.variance() +
          ((1 - unansweredShare) ** 2 * ofOneAnswer) / Math.max(1, answeredInDraw),
      );
      return { areas, spread };
    },
  };
}

/** The first answer to each question, weighted by age: an answer `age` days old weighs 0.5^(age / 14). */
class FirstAnswers {
  private readonly byArea = new Map<string, { correct: number; weight: number }>();
  private correct = 0;
  private weight = 0;
  private agedTo = Number.NEGATIVE_INFINITY;

  /** Ages every weight to the time `at`. Earlier times change nothing. */
  ageTo(at: number): void {
    if (at <= this.agedTo) return;
    const factor = Number.isFinite(this.agedTo)
      ? 0.5 ** ((at - this.agedTo) / dayMs / firstAnswerHalfLifeDays)
      : 1;
    for (const sum of this.byArea.values()) {
      sum.correct *= factor;
      sum.weight *= factor;
    }
    this.correct *= factor;
    this.weight *= factor;
    this.agedTo = at;
  }

  /**
   * Adds the first answer to a question: 1 for a right one and 0 for a wrong
   * one, without what the learner knew about its rule from other questions
   * (`fromRule` above). A right answer to a question about a known rule says
   * less about a rule that the learner has never met.
   */
  add(testArea: string, correct: number): void {
    const sum = this.byArea.get(testArea) ?? { correct: 0, weight: 0 };
    sum.correct += correct;
    sum.weight += 1;
    this.byArea.set(testArea, sum);
    this.correct += correct;
    this.weight += 1;
  }

  /**
   * The accuracy on questions of the area about rules that the learner has
   * never met. An area with few answers leans on all areas, and all areas
   * together lean on one half.
   */
  accuracy(testArea: string): number {
    const sum = this.byArea.get(testArea) ?? { correct: 0, weight: 0 };
    const inAll = this.weight === 0 ? 0.5 : this.correct / this.weight;
    const inArea = (sum.correct + areaPriorWeight * inAll) / (sum.weight + areaPriorWeight);
    return clamp(inArea + this.overall() - inAll);
  }

  /** The variance of the accuracy in all areas, as an estimate from the weighted first answers. */
  variance(): number {
    const overall = this.overall();
    return (overall * (1 - overall)) / (this.weight + overallPriorWeight);
  }

  private overall(): number {
    return (this.correct + overallPriorWeight * 0.5) / (this.weight + overallPriorWeight);
  }
}

function emptyTally(): Tally {
  return { answers: 0, correct: 0, expected: 0 };
}

/** Counts an answer in the tally of its range, with the chance that the estimate gave it before. */
function count(tally: Tally | undefined, correct: boolean, expected: number): void {
  if (tally === undefined) return;
  tally.answers += 1;
  tally.correct += Number(correct);
  tally.expected += expected;
}

/** The index of the range that `value` falls in: the number of lower edges at or below it. */
function rangeOf(value: number, edges: readonly number[]): number {
  let range = 0;
  for (const edge of edges) if (value >= edge) range += 1;
  return range;
}

function clamp(value: number): number {
  return Math.min(1, Math.max(0, value));
}

function choose(n: number, k: number): number {
  if (k < 0 || k > n) return 0;
  let result = 1;
  for (let index = 1; index <= k; index += 1) result = (result * (n - k + index)) / index;
  return result;
}

/** The chances of 0 to n correct answers out of n, each correct with probability p. */
function binomial(n: number, p: number): number[] {
  let distribution = [1];
  for (let index = 0; index < n; index += 1) distribution = convolve(distribution, [1 - p, p]);
  return distribution;
}

function convolve(a: readonly number[], b: readonly number[]): number[] {
  const result = new Array<number>(a.length + b.length - 1).fill(0);
  a.forEach((x, i) => {
    b.forEach((y, j) => {
      result[i + j] = (result[i + j] ?? 0) + x * y;
    });
  });
  return result;
}

/**
 * The number of rules that the learner answers unevenly: the knowledge points
 * whose questions have both a right and a wrong latest answer (SWR-APP-182,
 * D-172). A question counts by its latest answer only, so a rule that the
 * learner has since answered rightly throughout no longer counts.
 */
export function unevenRules(
  questions: readonly Pick<ExamQuestion, 'id' | 'knowledgePoint'>[],
  events: readonly AnswerEvent[],
): number {
  const latest = new Map<string, boolean>();
  for (const event of inAnswerOrder(events)) latest.set(event.questionId, event.correct);
  const points = new Map<string, { right: boolean; wrong: boolean }>();
  for (const question of questions) {
    const correct = latest.get(question.id);
    if (correct === undefined) continue;
    const point = points.get(question.knowledgePoint) ?? { right: false, wrong: false };
    if (correct) point.right = true;
    else point.wrong = true;
    points.set(question.knowledgePoint, point);
  }
  return [...points.values()].filter((point) => point.right && point.wrong).length;
}
