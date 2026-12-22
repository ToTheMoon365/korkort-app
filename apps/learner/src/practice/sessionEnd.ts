// What the end of a practice session (S44) shows, from the answer events
// (D-175): the session's answers in the order they came, where its mistakes
// went, and the expected share before and after it. The screen holds no
// rules of its own, so the unit tests check these.
import { mistakes, type AnswerEvent } from '@kortklar/core';

import { likelyScoreFrom } from '../home/home';

import type { PracticeScope } from './session';

export interface SessionEnd {
  /** Each answer of the session in the order given: true when it was right (SWR-APP-217). */
  answers: boolean[];
  /** The right answers of the session. */
  right: number;
  /** How many of the session's questions are now in Mina fel. */
  inMistakes: number;
  /** How many of those the session added to Mina fel (SWR-APP-219). */
  added: number;
  /** The questions in Mina fel now, of those that the learner may practise. */
  mistakes: number;
  /** Whether a session of mistakes left no mistake (SWR-APP-220). */
  noMistakesLeft: boolean;
  /**
   * The test area whose expected share the end compares before and after the
   * session, or undefined for all test areas together (SWR-APP-218).
   */
  gainArea: string | undefined;
  /** Whether the learner had answered 20 questions of the package before the session, so that the end shows the gain. */
  showsGain: boolean;
}

export interface SessionEndFacts {
  scope: PracticeScope;
  sessionId: string;
  /** The questions of the session, as it chose them at its start. */
  questions: readonly string[];
  /** All the learner's answer events in the package, those of the session included, oldest first. */
  events: readonly AnswerEvent[];
  /** The IDs of the questions that the learner may practise. */
  offered: readonly string[];
  /** The IDs of the package's published questions, whose answers count towards the 20. */
  published: readonly string[];
}

export function sessionEndOf(facts: SessionEndFacts): SessionEnd {
  const own = facts.events.filter((event) => event.sessionId === facts.sessionId);
  const before = facts.events.filter((event) => event.sessionId !== facts.sessionId);
  const asked = new Set(own.map((event) => event.questionId));
  const earlier = new Set(mistakes(before, facts.offered));
  const now = mistakes(facts.events, facts.offered);
  const ofSession = now.filter((id) => asked.has(id));
  const published = new Set(facts.published);
  const answeredBefore = new Set(
    before.filter((event) => published.has(event.questionId)).map((event) => event.questionId),
  );
  return {
    answers: own.map((event) => event.correct),
    right: own.filter((event) => event.correct).length,
    inMistakes: ofSession.length,
    added: ofSession.filter((id) => !earlier.has(id)).length,
    mistakes: now.length,
    noMistakesLeft:
      facts.scope.kind === 'mistakes' && !now.some((id) => facts.questions.includes(id)),
    gainArea: facts.scope.kind === 'area' ? facts.scope.testArea : undefined,
    showsGain: answeredBefore.size >= likelyScoreFrom,
  };
}

/** The events before the session, from which the end estimates the share before it. */
export function eventsBefore(events: readonly AnswerEvent[], sessionId: string): AnswerEvent[] {
  return events.filter((event) => event.sessionId !== sessionId);
}
