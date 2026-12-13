import { answerExamQuestion, submitExam, type StoredExam } from '@kortklar/local-store';
import { getRandomBytes } from 'expo-crypto';
import { useState } from 'react';

import { useStore } from '../store/StoreProvider';
import { noteChange } from '../sync/changes';

import { useCountdown } from './useCountdown';

export interface ExamSession {
  /** The exam with the answers so far. It has a submission time once it is submitted. */
  exam: StoredExam;
  /** The time left, in milliseconds, renewed every second. */
  remainingMs: number;
  /** Stores the answer to a question at once, in place of an earlier answer to it. */
  answer: (questionId: string, optionId: string) => void;
  submit: () => void;
}

/**
 * An exam in progress (WP-008). Each answer is stored when it is given, so
 * that the exam survives a restart of the app (SWR-APP-018). The exam is
 * submitted when the learner submits it or when its time runs out, also
 * when that happened while the app was in the background or closed
 * (SWR-APP-017). Nothing here tells whether an answer is correct
 * (SWR-APP-015).
 */
export function useExamSession(initial: StoredExam): ExamSession {
  const db = useStore();
  const [exam, setExam] = useState(initial);

  function submit() {
    if (exam.submittedAt !== undefined) return;
    setExam(submitExam(db, exam.id, { now: Date.now(), randomBytes: getRandomBytes }));
    noteChange();
  }

  const now = useCountdown(exam.endsAt, submit);

  function answer(questionId: string, optionId: string) {
    if (exam.submittedAt !== undefined) return;
    const at = Date.now();
    if (at >= exam.endsAt) {
      submit();
      return;
    }
    answerExamQuestion(db, exam.id, { questionId, answer: optionId }, at);
    setExam({ ...exam, answers: { ...exam.answers, [questionId]: optionId } });
  }

  return { exam, remainingMs: Math.max(0, exam.endsAt - now), answer, submit };
}
