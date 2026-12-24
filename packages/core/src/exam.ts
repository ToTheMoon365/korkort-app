import type { AnswerEvent } from './answers.ts';
import { inMixedOrder, ruleByRule } from './mix.ts';
import { shuffled, type Random } from './random.ts';

/** What the core needs of a question in the installed content release. */
export interface ExamQuestion {
  id: string;
  testArea: string;
  knowledgePoint: string;
}

/** The exam format of the installed content release. */
export interface ExamFormat {
  questions: number;
  scored: number;
  passMark: number;
  timeLimitMinutes: number;
  questionsPerTestArea: Readonly<Record<string, number>>;
}

/**
 * What the exam screens get: the questions in their order and the time limit,
 * but not which questions are scored (SWR-APP-013).
 */
export interface ExamPaper {
  questionIds: readonly string[];
  timeLimitMinutes: number;
}

/** What the core keeps to score the exam. The screens never get it. */
export interface ExamKey {
  scoredIds: readonly string[];
  passMark: number;
}

export interface AssembledExam {
  paper: ExamPaper;
  key: ExamKey;
}

export interface ExamResult {
  scored: number;
  correctScored: number;
  passMark: number;
  passed: boolean;
}

/**
 * When the learner last met each question that they have met, in practice or
 * in an exam simulation, whether they answered it or not (SWR-APP-297).
 *
 * @param shown The questions that came up without an answer event, with when.
 */
export function lastMet(
  events: readonly AnswerEvent[],
  shown: readonly { questionId: string; at: number }[] = [],
): Map<string, number> {
  const met = new Map<string, number>();
  const note = (questionId: string, at: number) => {
    met.set(questionId, Math.max(at, met.get(questionId) ?? at));
  };
  for (const { questionId, answeredAt } of events) note(questionId, answeredAt);
  for (const { questionId, at } of shown) note(questionId, at);
  return met;
}

/**
 * Assembles an exam simulation from the questions of the installed content
 * release, which are all published:
 *
 * - exactly the number of questions per test area that the format defines
 *   (SWR-APP-012), in random order with the test areas spread (SWR-APP-296);
 * - questions that the learner has never met, as far as they last, and then
 *   those met longest ago (`metAgain`). So an exam is as new to the learner as
 *   the real test, and it does not repeat the one before it (SWR-APP-297);
 * - each knowledge point once. A second question about one comes only when the
 *   test area has too few knowledge points among the questions that come first
 *   (SWR-APP-023);
 * - the scored questions chosen at random (SWR-APP-013).
 *
 * Every number comes from the format, so a new format needs only a new content
 * release (SWR-APP-117).
 *
 * @param met The questions that the learner has met, with when they last did (`lastMet`).
 */
export function assembleExam(
  questions: readonly ExamQuestion[],
  format: ExamFormat,
  random: Random,
  met: ReadonlyMap<string, number> = new Map(),
): AssembledExam {
  checkFormat(format);
  const chosen: ExamQuestion[] = [];
  for (const [area, count] of Object.entries(format.questionsPerTestArea)) {
    const inArea = shuffled(
      questions.filter((question) => question.testArea === area),
      random,
    );
    if (inArea.length < count) {
      throw new Error(
        `Test area ${area} has ${String(inArea.length)} questions, but the exam format needs ${String(count)}.`,
      );
    }
    const unmet = inArea.filter(({ id }) => !met.has(id));
    const metBefore = inArea.filter(({ id }) => met.has(id));
    chosen.push(
      ...ruleByRule(unmet, chosen).slice(0, count),
      ...metAgain(metBefore, ({ id }) => met.get(id) ?? 0, unmet, count),
    );
  }
  const questionIds = inMixedOrder(chosen, random).map(({ id }) => id);
  const scoredIds = shuffled(questionIds, random).slice(0, format.scored);
  return {
    paper: { questionIds, timeLimitMinutes: format.timeLimitMinutes },
    key: { scoredIds, passMark: format.passMark },
  };
}

/**
 * The questions of a test area that come again in an exam simulation, when the
 * area has fewer new ones than the exam asks for there (SWR-APP-297): those
 * that the learner met longest ago, as far as possible about other knowledge
 * points than the new ones and each other. The latest ones, as many as the
 * exam asks for, stay out while there are others, so two exams in a row do not
 * share a question of an area that has twice as many. The likely score rests
 * on the same questions (SWR-APP-031).
 *
 * @param met The questions of the area that the learner has met, and `metAt` when.
 * @param unmet Those that the learner has never met. All of them come first.
 * @param count How many questions of the area the exam has.
 */
export function metAgain<Question extends ExamQuestion>(
  met: readonly Question[],
  metAt: (question: Question) => number,
  unmet: readonly ExamQuestion[],
  count: number,
): Question[] {
  const missing = count - unmet.length;
  if (missing <= 0) return [];
  const longestAgo = [...met].sort((a, b) => metAt(a) - metAt(b));
  const others = longestAgo.slice(0, Math.max(missing, longestAgo.length - count));
  return ruleByRule(others, unmet).slice(0, missing);
}

/** A test area in which the release has fewer questions than the exam format needs. */
export interface ExamShortfall {
  testArea: string;
  needed: number;
  available: number;
}

/**
 * The test areas in which the release has fewer questions than the exam
 * format needs, in the order of the format. An exam can be assembled only
 * when there are none, so the app checks this before it offers an exam.
 */
export function examShortfalls(
  questions: readonly ExamQuestion[],
  format: ExamFormat,
): ExamShortfall[] {
  return Object.entries(format.questionsPerTestArea).flatMap(([testArea, needed]) => {
    const available = questions.filter((question) => question.testArea === testArea).length;
    return available < needed ? [{ testArea, needed, available }] : [];
  });
}

/** Passed when the correct scored answers reach the pass mark. Unscored questions never count (SWR-APP-014). */
export function scoreExam(key: ExamKey, isCorrect: (questionId: string) => boolean): ExamResult {
  const correctScored = key.scoredIds.filter((id) => isCorrect(id)).length;
  return {
    scored: key.scoredIds.length,
    correctScored,
    passMark: key.passMark,
    passed: correctScored >= key.passMark,
  };
}

function checkFormat(format: ExamFormat): void {
  const total = Object.values(format.questionsPerTestArea).reduce((sum, count) => sum + count, 0);
  if (total !== format.questions) {
    throw new Error(
      `The exam format has ${String(format.questions)} questions, but its test areas add up to ${String(total)}.`,
    );
  }
  if (format.scored > format.questions || format.passMark > format.scored) {
    throw new Error(
      `The exam format needs scored questions (${String(format.scored)}) and a pass mark (${String(format.passMark)}) within its ${String(format.questions)} questions.`,
    );
  }
}
