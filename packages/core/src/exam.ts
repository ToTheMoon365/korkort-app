import type { AnswerEvent } from './answers.ts';
import { inMixedOrder } from './mix.ts';
import { pickOne, shuffled, type Random } from './random.ts';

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
 * - each knowledge point at most once (SWR-APP-023). When a test area has too
 *   few knowledge points, the exact number of questions wins, because it is a
 *   must and this a should. The content checks prevent that case (SWR-CMS-009);
 * - questions that the learner has never met, as far as they last, and then
 *   those met longest ago. So an exam is as new to the learner as the real
 *   test, and it does not repeat the one before it (SWR-APP-297);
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
  const usedPoints = new Set<string>();
  const chosen: ExamQuestion[] = [];
  for (const [area, count] of Object.entries(format.questionsPerTestArea)) {
    const inArea = questions.filter((question) => question.testArea === area);
    chosen.push(...pickFromArea(area, inArea, count, usedPoints, random, met));
  }
  const questionIds = inMixedOrder(chosen, random).map(({ id }) => id);
  const scoredIds = shuffled(questionIds, random).slice(0, format.scored);
  return {
    paper: { questionIds, timeLimitMinutes: format.timeLimitMinutes },
    key: { scoredIds, passMark: format.passMark },
  };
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

function pickFromArea(
  area: string,
  inArea: readonly ExamQuestion[],
  count: number,
  usedPoints: Set<string>,
  random: Random,
  met: ReadonlyMap<string, number>,
): ExamQuestion[] {
  const byPoint = new Map<string, ExamQuestion[]>();
  for (const question of inArea) {
    if (met.has(question.id)) continue;
    const group = byPoint.get(question.knowledgePoint) ?? [];
    group.push(question);
    byPoint.set(question.knowledgePoint, group);
  }
  const unmet = shuffled([...byPoint.values()], random).map((group) => pickOne(group, random));
  const longestAgo = inArea
    .filter((question) => met.has(question.id))
    .sort((a, b) => (met.get(a.id) ?? 0) - (met.get(b.id) ?? 0));

  const picked: ExamQuestion[] = [];
  for (const question of [...unmet, ...longestAgo]) {
    if (picked.length === count) break;
    if (question === undefined || usedPoints.has(question.knowledgePoint)) continue;
    picked.push(question);
    usedPoints.add(question.knowledgePoint);
  }

  if (picked.length < count) {
    const rest = shuffled(
      inArea.filter((question) => !picked.includes(question)),
      random,
    );
    picked.push(...rest.slice(0, count - picked.length));
  }
  if (picked.length < count) {
    throw new Error(
      `Test area ${area} has ${String(inArea.length)} questions, but the exam format needs ${String(count)}.`,
    );
  }
  return picked;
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
