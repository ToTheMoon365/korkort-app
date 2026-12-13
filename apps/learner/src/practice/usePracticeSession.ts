import {
  answerEvents,
  publishedQuestions,
  recordAnswer,
  savedQuestionIds,
  type StoredAnswer,
  type StoredQuestion,
  storedQuestion,
  uuidV7,
} from '@kortklar/local-store';
import { getRandomBytes } from 'expo-crypto';
import { useState } from 'react';

import { useStore } from '../store/StoreProvider';
import { noteChange } from '../sync/changes';

import { nextQuestion, sessionCounts, sessionQuestions, type PracticeScope } from './session';

/** The random bytes that a UUID version 7 needs. */
const idBytes = 10;

export interface PracticeSession {
  /** The number of questions that the session practises. */
  size: number;
  /** The question on the screen, or undefined when no question is left. */
  question: StoredQuestion | undefined;
  /** The option that the learner has selected and not yet answered with. */
  selected: string | undefined;
  /** The stored answer to the question on the screen, once the learner has answered. */
  answer: StoredAnswer | undefined;
  answered: number;
  correct: number;
  select: (optionId: string) => void;
  /** Stores the answer with the selected option. The feedback comes from the stored event. */
  submit: () => StoredAnswer | undefined;
  next: () => void;
}

/**
 * A practice session in a package (WP-007). It chooses its questions when it
 * starts and stores each answer as an event before the feedback appears
 * (SWR-APP-077), so the feedback shows what the store holds.
 */
export function usePracticeSession(packageId: string, scope: PracticeScope): PracticeSession {
  const db = useStore();
  const [start] = useState(() => {
    const now = Date.now();
    const events = answerEvents(db, packageId);
    const questions = sessionQuestions(
      scope,
      publishedQuestions(db, packageId),
      events,
      savedQuestionIds(db, packageId),
    );
    const sessionId = uuidV7(now, getRandomBytes(idBytes));
    const first = nextQuestion({ scope, questions, events, sessionId, now }, Math.random);
    return { sessionId, questions, first };
  });
  const [questionId, setQuestionId] = useState(start.first);
  const [selected, setSelected] = useState<string>();
  const [answer, setAnswer] = useState<StoredAnswer>();
  const [counts, setCounts] = useState({ answered: 0, correct: 0 });

  const question = questionId === undefined ? undefined : storedQuestion(db, packageId, questionId);

  function select(optionId: string) {
    if (answer === undefined) setSelected(optionId);
  }

  function submit(): StoredAnswer | undefined {
    if (questionId === undefined || selected === undefined || answer !== undefined)
      return undefined;
    const event = recordAnswer(
      db,
      { package: packageId, questionId, answer: selected, sessionId: start.sessionId },
      { now: Date.now(), random: getRandomBytes(idBytes) },
    );
    setAnswer(event);
    setSelected(undefined);
    noteChange();
    setCounts(sessionCounts(answerEvents(db, packageId), start.sessionId));
    return event;
  }

  function next() {
    const events = answerEvents(db, packageId);
    setQuestionId(
      nextQuestion(
        {
          scope,
          questions: start.questions,
          events,
          sessionId: start.sessionId,
          now: Date.now(),
        },
        Math.random,
      ),
    );
    setSelected(undefined);
    setAnswer(undefined);
  }

  return {
    size: start.questions.length,
    question,
    selected,
    answer,
    answered: counts.answered,
    correct: counts.correct,
    select,
    submit,
    next,
  };
}
