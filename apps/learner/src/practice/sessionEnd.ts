// What the end of a practice session (S44) shows, from the answer events
// (D-175): the session's answers in the order they came, where its mistakes
// went, and the expected share before and after it. The screen holds no
// rules of its own, so the unit tests check these.
import { mistakes, type AnswerEvent } from '@teoriproffs/core';

import { answersTowards, likelyScoreFrom } from '../home/home';

import type { PracticeScope } from './session';

export interface SessionEnd {
  /** Each answer of the session in the order given: true when it was right (SWR-APP-217). */
  answers: boolean[];
  /** The right answers of the session. */
  right: number;
  /** How many of the session's questions are now in Dina fel. */
  inMistakes: number;
  /** How many of those the session added to Dina fel (SWR-APP-219). */
  added: number;
  /** The questions in Dina fel now, of those that the learner may answer again. */
  mistakes: number;
  /** Whether a session of mistakes left no mistake (SWR-APP-220). */
  noMistakesLeft: boolean;
  /**
   * The test area whose expected share the end compares before and after the
   * session, or undefined for all test areas together (SWR-APP-218).
   */
  gainArea: string | undefined;
  /** Whether the learner had a likely score before the session, from 20 answers, so that the end shows the gain. */
  showsGain: boolean;
  /** Whether the session gave the last of the questions that the learner may practise its first answer (SWR-APP-264). */
  usedUp: boolean;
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
  /** The IDs of the questions that the learner may answer again, which Dina fel counts. */
  open: readonly string[];
  /** The IDs of the package's published questions, whose answers count towards the 20. */
  published: readonly string[];
  /** Whether the learner has the free version, where each question counts once. */
  free: boolean;
}

export function sessionEndOf(facts: SessionEndFacts): SessionEnd {
  const own = facts.events.filter((event) => event.sessionId === facts.sessionId);
  const before = facts.events.filter((event) => event.sessionId !== facts.sessionId);
  const asked = new Set(own.map((event) => event.questionId));
  const earlier = new Set(mistakes(before, facts.open));
  const now = mistakes(facts.events, facts.open);
  const ofSession = now.filter((id) => asked.has(id));
  const published = new Set(facts.published);
  const counted = before.filter((event) => published.has(event.questionId));
  const answeredBefore = new Set(counted.map((event) => event.questionId));
  const answered = (id: string) => answeredBefore.has(id) || asked.has(id);
  return {
    answers: own.map((event) => event.correct),
    right: own.filter((event) => event.correct).length,
    inMistakes: ofSession.length,
    added: ofSession.filter((id) => !earlier.has(id)).length,
    mistakes: now.length,
    noMistakesLeft:
      facts.scope.kind === 'mistakes' && !now.some((id) => facts.questions.includes(id)),
    gainArea: facts.scope.kind === 'area' ? facts.scope.testArea : undefined,
    showsGain:
      answersTowards({ answers: counted.length, answered: answeredBefore.size }, facts.free) >=
      likelyScoreFrom,
    usedUp: facts.offered.every(answered) && facts.offered.some((id) => !answeredBefore.has(id)),
  };
}

/** The events before the session, from which the end estimates the share before it. */
export function eventsBefore(events: readonly AnswerEvent[], sessionId: string): AnswerEvent[] {
  return events.filter((event) => event.sessionId !== sessionId);
}
