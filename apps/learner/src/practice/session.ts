// The rules of a practice session (WP-007): which questions it practises,
// which question comes next, and how a scope travels in the route. The
// screens hold no rules of their own, so the unit tests check these.
import {
  mistakes,
  nextAdaptiveQuestion,
  type AnswerEvent,
  type Random,
  type StudyActivity,
} from '@kortklar/core';

/** What a practice session practises (SWR-APP-001, SWR-APP-007, SWR-APP-008). */
export type PracticeScope =
  { kind: 'all' } | { kind: 'area'; testArea: string } | { kind: 'mistakes' } | { kind: 'saved' };

/** The part of a question that the choice of a scope needs. */
interface ScopedQuestion {
  id: string;
  testArea: string;
}

/**
 * The questions of a new session, from the release on the device
 * (SWR-APP-002): all the package's questions, those of one test area
 * (SWR-APP-001), those whose most recent answer was wrong (SWR-APP-008), or
 * those that the learner saved (SWR-APP-007).
 *
 * @param saved The IDs of the package's saved questions.
 */
export function sessionQuestions(
  scope: PracticeScope,
  questions: readonly ScopedQuestion[],
  events: readonly AnswerEvent[],
  saved: readonly string[] = [],
): string[] {
  if (scope.kind === 'saved') {
    const kept = new Set(saved);
    return questions.filter((question) => kept.has(question.id)).map((question) => question.id);
  }
  if (scope.kind === 'area') {
    return questions
      .filter((question) => question.testArea === scope.testArea)
      .map((question) => question.id);
  }
  const ids = questions.map((question) => question.id);
  return scope.kind === 'mistakes' ? mistakes(events, ids) : ids;
}

export interface NextQuestionRequest {
  scope: PracticeScope;
  /** The questions of the session, as `sessionQuestions` gave them at its start. */
  questions: readonly string[];
  /** All the learner's answer events in the package, those of this session included. */
  events: readonly AnswerEvent[];
  sessionId: string;
  /** The time now, in milliseconds since 1970-01-01 UTC. */
  now: number;
}

/**
 * The next question of the session, which the core chooses adaptively
 * (SWR-APP-025). A session of mistakes practises only the questions whose
 * most recent answer is still wrong, so it ends when the learner has
 * answered each of them right. Undefined when no question is left.
 */
export function nextQuestion(request: NextQuestionRequest, random: Random): string | undefined {
  const { scope, questions, events, sessionId, now } = request;
  const open = scope.kind === 'mistakes' ? mistakes(events, questions) : questions;
  return nextAdaptiveQuestion({ scope: open, events, sessionId, now }, random);
}

/** The answers and the correct answers of one session, for the counter on the screen. */
export function sessionCounts(
  events: readonly AnswerEvent[],
  sessionId: string,
): { answered: number; correct: number } {
  const own = events.filter((event) => event.sessionId === sessionId);
  return { answered: own.length, correct: own.filter((event) => event.correct).length };
}

/**
 * The activity whose study time a session counts (SWR-APP-173): the practice
 * of mistakes or of saved questions, or otherwise practice.
 */
export function studyActivityOf(scope: PracticeScope): StudyActivity {
  return scope.kind === 'mistakes' || scope.kind === 'saved' ? scope.kind : 'practice';
}

/** The route parameters that carry a scope to the session screen. */
export function scopeParams(scope: PracticeScope): Record<string, string> {
  return scope.kind === 'area' ? { scope: 'area', area: scope.testArea } : { scope: scope.kind };
}

/**
 * The scope that route parameters describe. Anything else, such as an old
 * link, practises all test areas.
 */
export function scopeFromParams(
  params: Record<string, string | string[] | undefined>,
): PracticeScope {
  const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);
  const kind = first(params.scope);
  const area = first(params.area);
  if (kind === 'mistakes') return { kind: 'mistakes' };
  if (kind === 'saved') return { kind: 'saved' };
  if (kind === 'area' && area !== undefined && area !== '') return { kind: 'area', testArea: area };
  return { kind: 'all' };
}
