import { describe, expect, it } from '@jest/globals';
import type { AnswerEvent } from '@kortklar/core';
import type { QuestionOutcome } from '@kortklar/local-store';

import { examMinutes, foldExams, leftToPractise, missedQuestions } from './exams';

const submittedAt = Date.UTC(2026, 11, 20, 15);

/** An answer that many minutes after the submission of the exam. */
function answer(questionId: string, minutes: number, sessionId = 'practice'): AnswerEvent {
  return { questionId, correct: false, sessionId, answeredAt: submittedAt + minutes * 60_000 };
}

describe('the minutes of an exam (SWR-APP-241)', () => {
  it('are whole minutes, at least one and at most the time of the exam', () => {
    expect(examMinutes({ tookMs: 41 * 60_000 + 20_000, timeLimitMinutes: 50 })).toBe(41);
    expect(examMinutes({ tookMs: 5_000, timeLimitMinutes: 50 })).toBe(1);
    expect(examMinutes({ tookMs: 50 * 60_000 + 40_000, timeLimitMinutes: 50 })).toBe(50);
  });
});

describe('Dina prov (SWR-APP-242)', () => {
  it('TC-APP-199 shows up to four exams whole, and folds all but the three newest from the fifth', () => {
    expect(foldExams([])).toEqual({ shown: [], folded: [] });
    expect(foldExams([4, 3, 2, 1])).toEqual({ shown: [4, 3, 2, 1], folded: [] });
    expect(foldExams([5, 4, 3, 2, 1])).toEqual({ shown: [5, 4, 3], folded: [2, 1] });
  });
});

describe('the questions missed in an exam (SWR-APP-245)', () => {
  const outcomes = new Map<string, QuestionOutcome>([
    ['q1', 'wrong'],
    ['q2', 'right'],
    ['q3', 'no answer'],
    ['q4', 'wrong'],
  ]);
  const missed = missedQuestions(outcomes);
  const exam = { id: 'exam', submittedAt };
  const all = new Set(['q1', 'q2', 'q3', 'q4']);

  it('are those answered wrong or not at all, in the order of the exam', () => {
    expect(missed).toEqual(['q1', 'q3', 'q4']);
  });

  it('TC-APP-201 are left to practise until the learner answers them after the exam, right or wrong', () => {
    // The answers of the exam itself carry the time of the submission.
    const own = [answer('q1', 0, 'exam'), answer('q4', 0, 'exam')];
    expect(leftToPractise(missed, exam, own, all)).toEqual(['q1', 'q3', 'q4']);
    // An answer from before the exam does not count either.
    expect(leftToPractise(missed, exam, [...own, answer('q3', -5)], all)).toEqual([
      'q1',
      'q3',
      'q4',
    ]);
    expect(leftToPractise(missed, exam, [...own, answer('q3', 5)], all)).toEqual(['q1', 'q4']);
  });

  it('leave out the questions that the learner may not practise', () => {
    expect(leftToPractise(missed, exam, [], new Set(['q1', 'q2']))).toEqual(['q1']);
  });
});
