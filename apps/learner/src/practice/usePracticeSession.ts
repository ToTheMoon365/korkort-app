import {
  answerEvents,
  recordAnswer,
  savedQuestionIds,
  type StoredAnswer,
  type StoredQuestion,
  storedQuestion,
  uuidV7,
} from '@teoriproffs/local-store';
import { getRandomBytes } from 'expo-crypto';
import { useState } from 'react';

import { useOffer, useWithoutAccount } from '../access/useAccess';
import { useStore } from '../store/StoreProvider';
import { noteChange } from '../sync/changes';

import { openQuestionsOf, practiceQuestionsOf } from './offeredQuestions';
import {
  bringsNew,
  leftToAnswer,
  nextQuestion,
  sessionCounts,
  sessionQuestions,
  type PracticeScope,
} from './session';

/** The random bytes that a UUID version 7 needs. */
const idBytes = 10;

export interface PracticeSession {
  /** The ID of the session, which its answer events carry. */
  sessionId: string;
  /** The number of questions that the session practises. */
  size: number;
  /** The questions that the session practises, as it chose them at its start. */
  questions: readonly string[];
  /** The question on the screen, or undefined when no question is left. */
  question: StoredQuestion | undefined;
  /** The option that the learner has selected and not yet answered with. */
  selected: string | undefined;
  /** The stored answer to the question on the screen, once the learner has answered. */
  answer: StoredAnswer | undefined;
  /** Whether no question follows the answered one, so that the end comes next. */
  last: boolean;
  answered: number;
  correct: number;
  select: (optionId: string) => void;
  /** Stores the answer with the selected option. The feedback comes from the stored event. */
  submit: () => StoredAnswer | undefined;
  next: () => void;
  /** The questions of the session that the learner has not answered in it. */
  left: () => string[];
}

/**
 * A practice session in a package (WP-007). It chooses its questions when it
 * starts, from the questions that the learner may practise (SWR-APP-096),
 * and stores each answer as an event before the feedback appears
 * (SWR-APP-077), so the feedback shows what the store holds. An answer given
 * without an account is marked for the sync at the sign-in (SWR-APP-097).
 */
export function usePracticeSession(packageId: string, scope: PracticeScope): PracticeSession {
  const db = useStore();
  const offer = useOffer();
  const withoutAccount = useWithoutAccount();
  const [start] = useState(() => {
    const now = Date.now();
    const events = answerEvents(db, packageId);
    const chosen = sessionQuestions(
      scope,
      (bringsNew(scope) ? practiceQuestionsOf : openQuestionsOf)(db, packageId, offer),
      events,
      savedQuestionIds(db, packageId),
    );
    const sessionId = uuidV7(now, getRandomBytes(idBytes));
    // Each of the free version's few questions comes once, and those that are left come first (SWR-APP-264).
    const once = offer === 'free tier';
    const questions = once && bringsNew(scope) ? leftToAnswer(chosen, events) : chosen;
    const first = nextQuestion({ scope, questions, events, sessionId, now, once }, Math.random);
    return { sessionId, questions, once, first };
  });
  const [questionId, setQuestionId] = useState(start.first);
  const [selected, setSelected] = useState<string>();
  const [answer, setAnswer] = useState<StoredAnswer>();
  const [last, setLast] = useState(false);
  const [counts, setCounts] = useState({ answered: 0, correct: 0 });

  const question = questionId === undefined ? undefined : storedQuestion(db, packageId, questionId);

  /** The question that follows after these answers, or undefined when the session has none left. */
  function following(events: readonly StoredAnswer[]): string | undefined {
    return nextQuestion(
      {
        scope,
        questions: start.questions,
        events,
        sessionId: start.sessionId,
        now: Date.now(),
        once: start.once,
      },
      Math.random,
    );
  }

  function select(optionId: string) {
    if (answer === undefined) setSelected(optionId);
  }

  function submit(): StoredAnswer | undefined {
    if (questionId === undefined || selected === undefined || answer !== undefined)
      return undefined;
    const event = recordAnswer(
      db,
      {
        package: packageId,
        questionId,
        answer: selected,
        sessionId: start.sessionId,
        withoutAccount,
      },
      { now: Date.now(), random: getRandomBytes(idBytes) },
    );
    setAnswer(event);
    setSelected(undefined);
    noteChange();
    const events = answerEvents(db, packageId);
    setCounts(sessionCounts(events, start.sessionId));
    setLast(following(events) === undefined);
    return event;
  }

  function next() {
    setQuestionId(following(answerEvents(db, packageId)));
    setSelected(undefined);
    setAnswer(undefined);
  }

  function left(): string[] {
    const answered = new Set(
      answerEvents(db, packageId)
        .filter((event) => event.sessionId === start.sessionId)
        .map((event) => event.questionId),
    );
    return start.questions.filter((id) => !answered.has(id));
  }

  return {
    sessionId: start.sessionId,
    size: start.questions.length,
    questions: start.questions,
    question,
    selected,
    answer,
    last,
    answered: counts.answered,
    correct: counts.correct,
    select,
    submit,
    next,
    left,
  };
}
