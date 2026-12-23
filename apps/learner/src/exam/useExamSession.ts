import {
  answerExamQuestion,
  endExamWithoutResult,
  markExamQuestion,
  submitExam,
  type StoredExam,
} from '@kortklar/local-store';
import { getRandomBytes } from 'expo-crypto';
import { useState } from 'react';

import { useStore } from '../store/StoreProvider';
import { noteChange } from '../sync/changes';

import { useCountdown } from './useCountdown';

export interface ExamSession {
  /** The exam with the answers and the marks so far. It has a submission time once it is submitted. */
  exam: StoredExam;
  /** Whether the learner ended the exam without a result, after which the device no longer holds it. */
  ended: boolean;
  /** The time left, in milliseconds, renewed every second. */
  remainingMs: number;
  /** Stores the answer to a question at once, in place of an earlier answer to it. */
  answer: (questionId: string, optionId: string) => void;
  /** Marks a question to see it again, or takes the mark away. */
  mark: (questionId: string, marked: boolean) => void;
  submit: () => void;
  /** Ends the exam without a result: its answers count as answers in practice (SWR-APP-249). */
  end: () => void;
}

/**
 * An exam in progress (WP-008, WP-126). Each answer and each mark is stored
 * when it is given, so that the exam survives a restart of the app
 * (SWR-APP-018, SWR-APP-247). The exam is submitted when the learner submits
 * it or when its time runs out, also when that happened while the app was in
 * the background or closed (SWR-APP-017). Nothing here tells whether an
 * answer is correct (SWR-APP-015).
 */
export function useExamSession(initial: StoredExam): ExamSession {
  const db = useStore();
  const [exam, setExam] = useState(initial);
  const [ended, setEnded] = useState(false);
  const done = ended || exam.submittedAt !== undefined;

  function submit() {
    if (done) return;
    setExam(submitExam(db, exam.id, { now: Date.now(), randomBytes: getRandomBytes }));
    noteChange();
  }

  const now = useCountdown(exam.endsAt, submit);

  function answer(questionId: string, optionId: string) {
    if (done) return;
    const at = Date.now();
    if (at >= exam.endsAt) {
      submit();
      return;
    }
    answerExamQuestion(db, exam.id, { questionId, answer: optionId }, at);
    // Each change builds on the one before it, so that two quick taps both show.
    setExam((current) => ({
      ...current,
      answers: { ...current.answers, [questionId]: optionId },
    }));
  }

  function mark(questionId: string, marked: boolean) {
    if (done) return;
    markExamQuestion(db, exam.id, { questionId, marked });
    setExam((current) => {
      const others = current.marked.filter((id) => id !== questionId);
      return { ...current, marked: marked ? [...others, questionId] : others };
    });
  }

  function end() {
    if (done) return;
    endExamWithoutResult(db, exam.id, { now: Date.now(), randomBytes: getRandomBytes });
    noteChange();
    setEnded(true);
  }

  return {
    exam,
    ended,
    remainingMs: Math.max(0, exam.endsAt - now),
    answer,
    mark,
    submit,
    end,
  };
}
