import {
  inAnswerOrder,
  questionRecords,
  type AnswerEvent,
  type QuestionRecord,
} from './answers.ts';
import { pickOne, type Random } from './random.ts';

/** The mastery below which a question counts as weak, unless configured otherwise (SWR-APP-025). */
export const defaultMasteryThreshold = 0.8;

/** SWR-APP-027 and SWR-APP-028 both count 20 questions. */
const repeatGap = 20;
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
    .toSorted((a, b) => a.last.answeredAt - b.last.answeredAt)
    .map((record) => record.last.questionId);
}

export interface AdaptiveRequest {
  /** The questions that the session practises, such as a package or a test area. */
  scope: readonly string[];
  /** All the learner's answer events, those of this session included. */
  events: readonly AnswerEvent[];
  /** The session that asks for its next question. */
  sessionId: string;
  /** The time now, in milliseconds since 1970-01-01 UTC. */
  now: number;
  /** Below this mastery a question counts as weak. The default is 0.8. */
  threshold?: number;
}

/** The questions that may come next, by priority. */
export interface AdaptiveGroups {
  /** Due for repetition (SWR-APP-026, SWR-APP-027). */
  due: string[];
  /** Answered, not due, and with a mastery below the threshold. */
  weak: string[];
  /** Not yet answered. */
  unanswered: string[];
  /** Answered, not due, and with a mastery at or above the threshold. */
  mastered: string[];
}

/**
 * Sorts the questions of the scope that may come next into due, weak,
 * unanswered and mastered questions.
 *
 * A question shown among the previous 20 questions of the session may not
 * come next (SWR-APP-028). In a scope of 20 questions or fewer, the gap is
 * one less than the size of the scope, so that every question comes once
 * before any comes again.
 *
 * A question whose last answer was wrong is due after 20 further questions of
 * the same session, or at once in any later session (SWR-APP-027). A
 * question whose last answer was correct is due when its interval has passed
 * (SWR-APP-026).
 */
export function adaptiveGroups(request: AdaptiveRequest): AdaptiveGroups {
  const { scope, events, sessionId, now, threshold = defaultMasteryThreshold } = request;
  const records = questionRecords(events);
  const shown = inAnswerOrder(events)
    .filter((event) => event.sessionId === sessionId)
    .map((event) => event.questionId);
  const gap = Math.min(repeatGap, scope.length - 1);
  const recent = new Set(gap > 0 ? shown.slice(-gap) : []);

  const groups: AdaptiveGroups = { due: [], weak: [], unanswered: [], mastered: [] };
  for (const id of scope) {
    if (recent.has(id)) continue;
    const record = records.get(id);
    if (record === undefined) groups.unanswered.push(id);
    else if (isDue(record, sessionId, shown.length, now)) groups.due.push(id);
    else if (record.mastery < threshold) groups.weak.push(id);
    else groups.mastered.push(id);
  }
  return groups;
}

/**
 * The next question of an adaptive practice session: a due question if there
 * is one, otherwise a weak question, and only otherwise another question
 * (SWR-APP-025). Of the other questions, those not yet answered come before
 * the mastered ones, so the learner sees the whole scope before questions
 * that they know come back early. Within a group the choice is random, so
 * practice varies (D-009). Undefined when the scope is empty.
 */
export function nextAdaptiveQuestion(request: AdaptiveRequest, random: Random): string | undefined {
  const { due, weak, unanswered, mastered } = adaptiveGroups(request);
  const first = [due, weak, unanswered, mastered].find((group) => group.length > 0);
  return pickOne(first ?? [], random);
}

function isDue(
  record: QuestionRecord,
  sessionId: string,
  sessionLength: number,
  now: number,
): boolean {
  if (record.last.correct) return now >= record.last.answeredAt + record.intervalDays * dayMs;
  if (record.last.sessionId !== sessionId) return true;
  const further = sessionLength - 1 - record.positionInSession;
  return further >= repeatGap;
}
