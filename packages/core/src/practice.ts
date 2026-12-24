import {
  inAnswerOrder,
  questionRecords,
  type AnswerEvent,
  type QuestionRecord,
} from './answers.ts';
import type { ExamQuestion } from './exam.ts';
import { aboutOtherRules, hadLongestAgo, pickMixed, repeatGap, sittingOf } from './mix.ts';
import type { Random } from './random.ts';

/** The mastery below which a question counts as weak, unless configured otherwise (SWR-APP-025). */
export const defaultMasteryThreshold = 0.8;

/** How many new questions come between two that the learner has had, while there are new ones (SWR-APP-025). */
const newBetweenRepeats = 2;
const dayMs = 24 * 60 * 60 * 1000;

/**
 * The questions of `scope` whose most recent answer was wrong, in any mode,
 * the oldest mistake first (SWR-APP-008). `scope` is the package's questions
 * in the installed release, so questions that a release removed stay out.
 */
export function mistakes(events: readonly AnswerEvent[], scope: readonly string[]): string[] {
  const records = questionRecords(events);
  const wrong = scope.flatMap((id) => {
    const record = records.get(id);
    return record !== undefined && !record.last.correct ? [record] : [];
  });
  return wrong
    .sort((a, b) => a.last.answeredAt - b.last.answeredAt)
    .map((record) => record.last.questionId);
}

export interface AdaptiveRequest {
  /** The questions that the session practises, such as a package or a test area. */
  scope: readonly ExamQuestion[];
  /** All the learner's answer events, those of this session included. */
  events: readonly AnswerEvent[];
  /** The session that asks for its next question. */
  sessionId: string;
  /** The time now, in milliseconds since 1970-01-01 UTC. */
  now: number;
  /** Below this mastery a question counts as weak. The default is 0.8. */
  threshold?: number;
  /** The share of each test area in the mix, such as its questions in an exam. Without it all areas share alike. */
  weights?: Readonly<Record<string, number>>;
}

/** The questions that may come next, by why they come. */
export interface AdaptiveGroups {
  /** Due again after a wrong answer (SWR-APP-027). */
  missed: ExamQuestion[];
  /** Answered right, and due for repetition (SWR-APP-026). */
  due: ExamQuestion[];
  /** Not yet answered. */
  unanswered: ExamQuestion[];
  /** Answered, not due, and with a mastery below the threshold. */
  weak: ExamQuestion[];
  /** Answered, not due, and with a mastery at or above the threshold. */
  mastered: ExamQuestion[];
}

/**
 * Sorts the questions of the scope that may come next by why they come.
 *
 * A question among the learner's latest 20 of this sitting may not come next
 * (SWR-APP-028). In a scope of 20 questions or fewer, the gap is one less
 * than the size of the scope, so that every question comes once before any
 * comes again. A sitting goes on over the sessions until the learner makes a
 * pause of an hour (`sittingOf`), so a learner who leaves a session and
 * starts another at once does not get the same questions again.
 *
 * A question whose last answer was wrong is due after 20 further questions,
 * or at once in the next sitting (SWR-APP-027). A question whose last answer
 * was right is due when its interval has passed (SWR-APP-026).
 */
export function adaptiveGroups(request: AdaptiveRequest): AdaptiveGroups {
  const { scope, events, sessionId, now, threshold = defaultMasteryThreshold } = request;
  const records = questionRecords(events);
  const sitting = sittingOf(events, sessionId, now).map((event) => event.questionId);
  const place = new Map(sitting.map((id, index) => [id, index]));
  const gap = Math.min(repeatGap, scope.length - 1);
  const recent = new Set(gap > 0 ? sitting.slice(-gap) : []);

  const isDue = (record: QuestionRecord): boolean => {
    if (record.last.correct) return now >= record.last.answeredAt + record.intervalDays * dayMs;
    const at = place.get(record.last.questionId);
    return at === undefined || sitting.length - 1 - at >= repeatGap;
  };
  const groups: AdaptiveGroups = { missed: [], due: [], unanswered: [], weak: [], mastered: [] };
  for (const question of scope) {
    if (recent.has(question.id)) continue;
    const record = records.get(question.id);
    if (record === undefined) groups.unanswered.push(question);
    else if (isDue(record)) groups[record.last.correct ? 'due' : 'missed'].push(question);
    else if (record.mastery < threshold) groups.weak.push(question);
    else groups.mastered.push(question);
  }
  return groups;
}

/**
 * The next question of an adaptive practice session (SWR-APP-025). While the
 * scope has questions that the learner has not had, at least two of three are
 * new, and a session begins with a new one. The third is one that is due: one
 * that the learner answered wrongly, or else one to repeat. Once nothing is
 * new, the missed ones come first, then the due ones, the weak ones and the
 * others, each time one of those that the learner had longest ago.
 *
 * Among the questions that may come, the mix keeps two about the same rule
 * apart and spreads the test areas (`pickMixed`), and otherwise the choice is
 * random, so practice varies (D-009, D-202). A mistake about a rule that has
 * just come up waits, and so does one of the same test area as the question
 * before it, as long as there is something else to ask. Undefined when the
 * scope is empty.
 */
export function nextAdaptiveQuestion(request: AdaptiveRequest, random: Random): string | undefined {
  const { scope, events, sessionId, now, weights } = request;
  const { missed, due, unanswered, weak, mastered } = adaptiveGroups(request);
  const inOrder =
    unanswered.length === 0
      ? [missed, due, weak, mastered]
      : repeatMayCome(events, sessionId)
        ? [missed, due, unanswered]
        : [unanswered];
  const inScope = new Map(scope.map((question) => [question.id, question]));
  const latest = sittingOf(events, sessionId, now).flatMap(
    (event) => inScope.get(event.questionId) ?? [],
  );
  const otherRules = inOrder.map((group) => aboutOtherRules(group, latest));
  const otherAreas = otherRules.map((group) =>
    group.filter((question) => question.testArea !== latest.at(-1)?.testArea),
  );
  const candidates =
    [...otherAreas, ...otherRules, ...inOrder].find((group) => group.length > 0) ?? [];
  const records = questionRecords(events);
  const isNew = candidates.some((question) => !records.has(question.id));
  return pickMixed(isNew ? candidates : hadLongestAgo(candidates, records), latest, random, weights)
    ?.id;
}

/** Whether the learner has just had enough new questions, one of them in this session, for one that they have had before. */
function repeatMayCome(events: readonly AnswerEvent[], sessionId: string): boolean {
  if (!events.some((event) => event.sessionId === sessionId)) return false;
  const had = new Set<string>();
  let newInRow = 0;
  for (const { questionId } of inAnswerOrder(events)) {
    newInRow = had.has(questionId) ? 0 : newInRow + 1;
    had.add(questionId);
  }
  return newInRow >= newBetweenRepeats;
}
