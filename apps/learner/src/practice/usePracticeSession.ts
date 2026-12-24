import {
  answerEvents,
  installedRelease,
  recordAnswer,
  savedQuestionIds,
  type StoredAnswer,
  type StoredQuestion,
  uuidV7,
} from '@teoriproffs/local-store';
import { getRandomBytes } from 'expo-crypto';
import { useState } from 'react';

import { useOffer, useWithoutAccount } from '../access/useAccess';
import { useStore } from '../store/StoreProvider';
import { noteChange } from '../sync/changes';

import { openQuestionsOf, practiceQuestionsOf } from './offeredQuestions';
import { questionInTurn, turnsOf } from './optionOrder';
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

/** A question as it comes up now: its options keep the order of this turn also when the answer shows (SWR-APP-298). */
function shownNow(id: string, events: readonly StoredAnswer[]): { id: string; turn: number } {
  return { id, turn: turnsOf(events).get(id) ?? 0 };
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
    const weights = installedRelease(db, packageId)?.definition.examFormat.questionsPerTestArea;
    const session = { scope, questions, sessionId, once, ...(weights && { weights }) };
    const first = nextQuestion({ ...session, events, now }, Math.random);
    return { session, first: first === undefined ? undefined : shownNow(first, events) };
  });
  const { sessionId, questions } = start.session;
  const [shown, setShown] = useState(start.first);
  const [selected, setSelected] = useState<string>();
  const [answer, setAnswer] = useState<StoredAnswer>();
  const [last, setLast] = useState(false);
  const questionIds = questions.map(({ id }) => id);
  const [counts, setCounts] = useState({ answered: 0, correct: 0 });

  const question =
    shown === undefined ? undefined : questionInTurn(db, packageId, shown.id, shown.turn);

  /** The question that follows after these answers, or undefined when the session has none left. */
  function following(events: readonly StoredAnswer[]): string | undefined {
    return nextQuestion({ ...start.session, events, now: Date.now() }, Math.random);
  }

  function select(optionId: string) {
    if (answer === undefined) setSelected(optionId);
  }

  function submit(): StoredAnswer | undefined {
    if (shown === undefined || selected === undefined || answer !== undefined) return undefined;
    const event = recordAnswer(
      db,
      {
        package: packageId,
        questionId: shown.id,
        answer: selected,
        sessionId,
        withoutAccount,
      },
      { now: Date.now(), random: getRandomBytes(idBytes) },
    );
    setAnswer(event);
    setSelected(undefined);
    noteChange();
    const events = answerEvents(db, packageId);
    setCounts(sessionCounts(events, sessionId));
    setLast(following(events) === undefined);
    return event;
  }

  function next() {
    const events = answerEvents(db, packageId);
    const id = following(events);
    setShown(id === undefined ? undefined : shownNow(id, events));
    setSelected(undefined);
    setAnswer(undefined);
  }

  function left(): string[] {
    const answered = new Set(
      answerEvents(db, packageId)
        .filter((event) => event.sessionId === sessionId)
        .map((event) => event.questionId),
    );
    return questionIds.filter((id) => !answered.has(id));
  }

  return {
    sessionId,
    size: questionIds.length,
    questions: questionIds,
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
