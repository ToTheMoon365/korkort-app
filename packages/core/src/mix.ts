// The mix (D-202): which question comes among those that may come, so that
// the learner neither gets the same questions nor feels that they do. Two
// questions about the same rule feel like the same question, and so do many
// in a row from one test area. Practice, the steps of Din plan and the exam
// simulations all take their order from here.
import { inAnswerOrder, type AnswerEvent, type QuestionRecord } from './answers.ts';
import type { ExamQuestion } from './exam.ts';
import { pickOne, seededRandom, seedOf, shuffled, type Random } from './random.ts';

/** How many other questions come before a question comes again (SWR-APP-027, SWR-APP-028). */
export const repeatGap = 20;
/** A pause of this long ends a sitting. */
export const sittingPauseMs = 60 * 60 * 1000;
/** How many other questions come between two about the same rule, while there are others (SWR-APP-296). */
const ruleGap = 10;
/** Over how many of the latest questions the test areas are spread (SWR-APP-296). */
const areaWindow = 20;

/**
 * The learner's latest answers without a pause of an hour, the oldest first,
 * whatever sessions they belong to. A learner who leaves a session and starts
 * another at once goes on where they were, so the rules against repeats hold
 * from one to the other. The answers of the session itself belong to the
 * sitting also after a longer pause.
 */
export function sittingOf(
  events: readonly AnswerEvent[],
  sessionId: string,
  now: number,
): AnswerEvent[] {
  const inOrder = inAnswerOrder(events);
  let next = now;
  let from = inOrder.length;
  for (const event of [...inOrder].reverse()) {
    if (event.sessionId !== sessionId && next - event.answeredAt >= sittingPauseMs) break;
    next = event.answeredAt;
    from -= 1;
  }
  return inOrder.slice(from);
}

/**
 * One of the candidates, at random within the rules of the mix: not about the
 * same rule as one of the latest 10 questions, and then from a test area that
 * has had fewer of the latest 20 than its share, but not from the area of the
 * question just before. Each rule gives way when no candidate meets it, so
 * there is always a question while there are candidates.
 *
 * @param latest The questions that came before, the latest last.
 * @param weights The share of each test area, such as its questions in an exam. Without them all areas share alike.
 */
export function pickMixed<Question extends ExamQuestion>(
  candidates: readonly Question[],
  latest: readonly ExamQuestion[],
  random: Random,
  weights: Readonly<Record<string, number>> = {},
): Question | undefined {
  const apart = aboutOtherRules(candidates, latest);
  const open = apart.length > 0 ? apart : candidates;
  const areas = [...new Set(open.map((question) => question.testArea))];
  const area = nextArea(areas, latest, random, weights);
  return pickOne(
    open.filter((question) => question.testArea === area),
    random,
  );
}

/** The questions that are not about the same rule as one of the latest 10 (SWR-APP-296). */
export function aboutOtherRules<Question extends ExamQuestion>(
  questions: readonly Question[],
  latest: readonly ExamQuestion[],
): Question[] {
  const rules = new Set(latest.slice(-ruleGap).map((question) => question.knowledgePoint));
  return questions.filter((question) => !rules.has(question.knowledgePoint));
}

/** The test area that comes next: one that is behind its share, more likely the further behind it is. */
function nextArea(
  areas: readonly string[],
  latest: readonly ExamQuestion[],
  random: Random,
  weights: Readonly<Record<string, number>>,
): string | undefined {
  const weightOf = (area: string) => weights[area] ?? 1;
  const total = areas.reduce((sum, area) => sum + weightOf(area), 0);
  const before = latest
    .slice(-areaWindow)
    .map((question) => question.testArea)
    .filter((area) => areas.includes(area));
  const previous = latest.at(-1)?.testArea;
  const others = areas.filter((area) => area !== previous);
  const behind = (others.length > 0 ? others : areas).map((area) => ({
    area,
    by:
      (weightOf(area) / total) * (before.length + 1) - before.filter((had) => had === area).length,
  }));
  const open = behind.filter(({ by }) => by > 0);
  if (open.length === 0) return [...behind].sort((a, b) => b.by - a.by)[0]?.area;
  let left = random() * open.reduce((sum, { by }) => sum + by, 0);
  for (const { area, by } of open) {
    left -= by;
    if (left < 0) return area;
  }
  return open.at(-1)?.area;
}

/**
 * All of the questions in the order of the mix, such as those of an exam
 * simulation: at random, with the test areas spread over the whole of it and
 * two questions about the same rule apart.
 *
 * @param after The questions that came just before them, the latest last.
 */
export function inMixedOrder<Question extends ExamQuestion>(
  questions: readonly Question[],
  random: Random,
  after: readonly ExamQuestion[] = [],
): Question[] {
  const weights: Record<string, number> = {};
  for (const { testArea } of questions) weights[testArea] = (weights[testArea] ?? 0) + 1;
  const left = new Set(questions);
  const order: Question[] = [];
  while (left.size > 0) {
    const next = pickMixed([...left], [...after, ...order], random, weights);
    if (next === undefined) break;
    left.delete(next);
    order.push(next);
  }
  return order;
}

/**
 * Of questions that the learner has had, those that they had longest ago: a
 * quarter of them, and at least five, so that the choice among them still
 * varies.
 */
export function hadLongestAgo<Question extends { id: string }>(
  questions: readonly Question[],
  records: ReadonlyMap<string, QuestionRecord>,
): Question[] {
  return byLastHad(questions, records).slice(0, Math.max(5, Math.ceil(questions.length / 4)));
}

/** Questions that the learner has had, the one that they had longest ago first. */
export function byLastHad<Question extends { id: string }>(
  questions: readonly Question[],
  records: ReadonlyMap<string, QuestionRecord>,
): Question[] {
  const lastHad = (id: string) => records.get(id)?.last.answeredAt ?? Number.NEGATIVE_INFINITY;
  return [...questions].sort((a, b) => lastHad(a.id) - lastHad(b.id));
}

/**
 * Questions in their order, but one about each rule before a second about any.
 *
 * @param before Questions that come before them, whose rules count too.
 */
export function ruleByRule<Question extends ExamQuestion>(
  questions: readonly Question[],
  before: readonly ExamQuestion[] = [],
): Question[] {
  const times = new Map<string, number>();
  const roundOf = ({ knowledgePoint }: ExamQuestion) => {
    const round = times.get(knowledgePoint) ?? 0;
    times.set(knowledgePoint, round + 1);
    return round;
  };
  for (const question of before) roundOf(question);
  const rounds: Question[][] = [];
  for (const question of questions) (rounds[roundOf(question)] ??= []).push(question);
  return rounds.flat();
}

/**
 * The answer options of a question in the order for its `turn`: how many
 * times the learner has answered the question before (SWR-APP-298). The right
 * option never stands where it stood the time before, so the learner has to
 * know the answer and not its place, and over the questions it stands as often
 * at each place. The same turn always gives the same order, so a question
 * keeps it while it shows, and in the review of its exam.
 */
export function optionsInTurn<Option extends { correct: boolean }>(
  questionId: string,
  options: readonly Option[],
  turn: number,
): Option[] {
  const wrong = shuffled(
    options.filter((option) => !option.correct),
    seededRandom(seedOf(`${questionId} ${String(turn)}`)),
  );
  const place = (seedOf(questionId) + turn) % Math.max(1, options.length);
  return [
    ...wrong.slice(0, place),
    ...options.filter((option) => option.correct),
    ...wrong.slice(place),
  ];
}
