import { describe, expect, it } from '@jest/globals';
import type { AnswerEvent } from '@teoriproffs/core';
import type { QuestionOutcome } from '@teoriproffs/local-store';

import {
  areaShare,
  examMinutes,
  foldList,
  gainOf,
  leftToPractise,
  missedQuestions,
  momentsBehind,
  weakestFirst,
} from './exams';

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
    expect(foldList([])).toEqual({ shown: [], folded: [] });
    expect(foldList([4, 3, 2, 1])).toEqual({ shown: [4, 3, 2, 1], folded: [] });
    expect(foldList([5, 4, 3, 2, 1])).toEqual({ shown: [5, 4, 3], folded: [2, 1] });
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

describe('the gain since the exam before (SWR-APP-252)', () => {
  const exam = (id: string, correctScored: number, scored = 10) => ({ id, correctScored, scored });

  it('TC-APP-207 counts the right answers more than in the exam before, and says nothing otherwise', () => {
    const exams = [exam('third', 7), exam('second', 8), exam('first', 5)];
    expect(gainOf(exams, 'second')).toBe(3);
    expect(gainOf(exams, 'third')).toBe(0);
    expect(gainOf(exams, 'first')).toBe(0);
    expect(gainOf(exams, 'unknown')).toBe(0);
  });

  it('compares only exams that count as many questions', () => {
    expect(gainOf([exam('new', 60, 65), exam('old', 8, 10)], 'new')).toBe(0);
  });
});

describe('the test areas of a result (SWR-APP-020)', () => {
  it('come with the weakest first, and in the order of the package when they are alike', () => {
    const area = (testArea: string, correct: number, questions = 4) => ({
      testArea,
      questions,
      correct,
    });
    const areas = [area('a', 3), area('b', 1), area('c', 3), area('d', 4)];
    expect(weakestFirst(areas, ['c', 'b', 'a', 'd']).map(({ testArea }) => testArea)).toEqual([
      'b',
      'c',
      'a',
      'd',
    ]);
    expect(areaShare(area('a', 3))).toBe(0.75);
    expect(areaShare(area('a', 0, 0))).toBe(0);
  });
});

describe('the moments behind the mistakes (SWR-APP-253)', () => {
  const moment = (id: string, plan: number, ...knowledgePoints: string[]) => ({
    id,
    plan,
    knowledgePoints,
  });
  const questions = [
    { id: 'q1', knowledgePoint: 'k1' },
    { id: 'q2', knowledgePoint: 'k2' },
    { id: 'q3', knowledgePoint: 'k3' },
    { id: 'q4', knowledgePoint: 'k3' },
    { id: 'q5', knowledgePoint: 'k5' },
  ];
  const moments = [moment('late', 9, 'k1'), moment('early', 2, 'k2'), moment('most', 5, 'k3')];

  it('TC-APP-208 come with the most missed questions first, and then in the order of the plan', () => {
    expect(
      momentsBehind(['q1', 'q2', 'q3', 'q4'], questions, moments).map((behind) => [
        behind.moment.id,
        behind.missed,
      ]),
    ).toEqual([
      ['most', 2],
      ['early', 1],
      ['late', 1],
    ]);
  });

  it('leave out moments without a missed question, and questions without a moment', () => {
    expect(momentsBehind(['q5'], questions, moments)).toEqual([]);
    expect(momentsBehind(['gone'], questions, moments)).toEqual([]);
  });
});
