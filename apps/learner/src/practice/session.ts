// The rules of a practice session (WP-007): which questions it practises,
// which question comes next, and how a scope travels in the route. The
// screens hold no rules of their own, so the unit tests check these.
import {
  mistakes,
  nextAdaptiveQuestion,
  type AnswerEvent,
  type ExamQuestion,
  type Random,
  type StudyActivity,
} from '@teoriproffs/core';

/**
 * The steps of Din plan that practise questions (SWR-APP-187): the first
 * step of a learner who has studied some, the warm-up, the repetition of a
 * learner who is provklar, the weak questions and the wrong answers of the
 * latest exam simulation.
 */
const practiceSteps = ['questions', 'warm-up', 'repetition', 'weak', 'mistakes'] as const;
export type PracticeStep = (typeof practiceSteps)[number];

/** What a practice session practises (SWR-APP-001, SWR-APP-007, SWR-APP-008). */
export type PracticeScope =
  | { kind: 'all' }
  | { kind: 'area'; testArea: string }
  | { kind: 'mistakes' }
  | { kind: 'saved' }
  /** A step of Din plan: the questions that the plan chose for it, each once (S32). */
  | { kind: 'step'; step: PracticeStep; questions: readonly string[] }
  /** The questions that the learner missed in an exam and has not answered since, each once (SWR-APP-245). */
  | { kind: 'exam'; questions: readonly string[] };

/** Whether a session of the scope brings new questions, and not those that the learner missed, saved or should repeat. */
export function bringsNew(scope: PracticeScope): boolean {
  return (
    scope.kind === 'all' ||
    scope.kind === 'area' ||
    (scope.kind === 'step' && scope.step === 'questions')
  );
}

/**
 * The questions of a new session, from the release on the device
 * (SWR-APP-002): all the package's questions, those of one test area
 * (SWR-APP-001), those whose most recent answer was wrong (SWR-APP-008), or
 * those that the learner saved (SWR-APP-007), those that Din plan chose for
 * a step, in the plan's order, or those that the learner missed in an exam,
 * in the exam's order (SWR-APP-245).
 *
 * @param saved The IDs of the package's saved questions.
 */
export function sessionQuestions<Question extends ExamQuestion>(
  scope: PracticeScope,
  questions: readonly Question[],
  events: readonly AnswerEvent[],
  saved: readonly string[] = [],
): Question[] {
  switch (scope.kind) {
    case 'step':
    case 'exam':
      return withIds(questions, scope.questions);
    case 'saved': {
      const kept = new Set(saved);
      return questions.filter((question) => kept.has(question.id));
    }
    case 'area':
      return questions.filter((question) => question.testArea === scope.testArea);
    case 'mistakes':
      return missedOf(questions, events);
    default:
      return [...questions];
  }
}

/** The questions with the IDs, in the order of the IDs. */
function withIds<Question extends { id: string }>(
  questions: readonly Question[],
  ids: readonly string[],
): Question[] {
  const byId = new Map(questions.map((question) => [question.id, question]));
  return ids.flatMap((id) => byId.get(id) ?? []);
}

/** The questions whose most recent answer was wrong, the oldest mistake first (SWR-APP-008). */
function missedOf<Question extends { id: string }>(
  questions: readonly Question[],
  events: readonly AnswerEvent[],
): Question[] {
  return withIds(
    questions,
    mistakes(
      events,
      questions.map((question) => question.id),
    ),
  );
}

/** The questions that the learner has not answered, or all of them once each has an answer. */
export function leftToAnswer<Question extends { id: string }>(
  questions: readonly Question[],
  events: readonly AnswerEvent[],
): Question[] {
  const answered = new Set(events.map((event) => event.questionId));
  const left = questions.filter((question) => !answered.has(question.id));
  return left.length > 0 ? left : [...questions];
}

export interface NextQuestionRequest {
  scope: PracticeScope;
  /** The questions of the session, as `sessionQuestions` gave them at its start. */
  questions: readonly ExamQuestion[];
  /** All the learner's answer events in the package, those of this session included. */
  events: readonly AnswerEvent[];
  sessionId: string;
  /** The time now, in milliseconds since 1970-01-01 UTC. */
  now: number;
  /** The questions of each test area in the package's exam, so that mixed practice has them alike (SWR-APP-296). */
  weights?: Readonly<Record<string, number>>;
  /** Whether each question comes once, as in the free version, whose few questions would come again at once. */
  once?: boolean;
}

/**
 * The next question of the session, which the core chooses adaptively
 * (SWR-APP-025) and mixes over all of the learner's sessions, so that a new
 * session does not begin with what the last one ended with (SWR-APP-027,
 * SWR-APP-028, SWR-APP-296). A session of mistakes practises only the
 * questions whose most recent answer is still wrong, so it ends when the
 * learner has answered each of them right. A step of Din plan and the missed
 * questions of an exam come once each, in their order, and so does each
 * question of the free version (SWR-APP-264). Undefined when no question is
 * left.
 */
export function nextQuestion(request: NextQuestionRequest, random: Random): string | undefined {
  const { scope, questions, events, sessionId, now, weights = {}, once = false } = request;
  const answered = new Set(
    events.filter((event) => event.sessionId === sessionId).map((event) => event.questionId),
  );
  if (scope.kind === 'step' || scope.kind === 'exam') {
    return questions.find((question) => !answered.has(question.id))?.id;
  }
  const open =
    scope.kind === 'mistakes'
      ? missedOf(questions, events)
      : once
        ? questions.filter((question) => !answered.has(question.id))
        : questions;
  return nextAdaptiveQuestion({ scope: open, events, sessionId, now, weights }, random);
}

/**
 * What Öva vidare starts after a session: one of the same kind, the questions
 * of an exam that are left when the learner ended that session early, or
 * mixed questions after a step of Din plan and once no mistake is left.
 *
 * @param left The questions of the session that the learner has not answered in it.
 */
export function scopeAfter(scope: PracticeScope, left: readonly string[]): PracticeScope {
  if (scope.kind === 'exam' && left.length > 0) return { kind: 'exam', questions: left };
  return scope.kind === 'area' || scope.kind === 'saved' ? scope : { kind: 'all' };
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
 * of mistakes or of saved questions, the warm-up, or otherwise practice. The
 * missed questions of an exam are mistakes.
 */
export function studyActivityOf(scope: PracticeScope): StudyActivity {
  if (scope.kind === 'step') {
    return scope.step === 'warm-up' || scope.step === 'mistakes' ? scope.step : 'practice';
  }
  if (scope.kind === 'exam') return 'mistakes';
  return scope.kind === 'mistakes' || scope.kind === 'saved' ? scope.kind : 'practice';
}

/** The route parameters that carry a scope to the session screen. */
export function scopeParams(scope: PracticeScope): Record<string, string> {
  switch (scope.kind) {
    case 'area':
      return { scope: 'area', area: scope.testArea };
    case 'step':
      return { scope: 'step', step: scope.step, questions: scope.questions.join(',') };
    case 'exam':
      return { scope: 'exam', questions: scope.questions.join(',') };
    default:
      return { scope: scope.kind };
  }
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
  const step = practiceSteps.find((candidate) => candidate === first(params.step));
  const questions = (first(params.questions) ?? '').split(',').filter((id) => id !== '');
  if (kind === 'step' && step !== undefined && questions.length > 0) {
    return { kind: 'step', step, questions };
  }
  if (kind === 'exam' && questions.length > 0) return { kind: 'exam', questions };
  if (kind === 'mistakes') return { kind: 'mistakes' };
  if (kind === 'saved') return { kind: 'saved' };
  if (kind === 'area' && area !== undefined && area !== '') return { kind: 'area', testArea: area };
  return { kind: 'all' };
}
