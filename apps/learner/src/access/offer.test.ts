import { describe, expect, it } from '@jest/globals';
import type { FreeTier } from '@kortklar/content-schema';

import type { Access } from './access';
import { freeExamQuestions, offeredPracticeQuestions, offerOf } from './offer';

/** A free tier of 2 practice questions and an exam of 2 other questions. */
const freeTier: FreeTier = {
  practiceQuestions: ['q-2', 'q-4'],
  examQuestions: ['q-1', 'q-5'],
  examFormat: {
    questions: 2,
    scored: 2,
    passMark: 2,
    timeLimitMinutes: 2,
    extendedTimeLimitsMinutes: [],
    questionsPerTestArea: { 'area-1': 2 },
  },
};

const questions = ['q-1', 'q-2', 'q-3', 'q-4', 'q-5', 'q-6'].map((id) => ({ id }));
const ids = (list: readonly { id: string }[]) => list.map((question) => question.id);

describe('what the app offers without access (SWR-APP-096)', () => {
  it('offers the whole package with access, and in a build without the API', () => {
    expect(offerOf('granted', freeTier)).toBe('everything');
    expect(offerOf('open', undefined)).toBe('everything');
  });

  it('offers the free tier without an account and to an account without an entitlement', () => {
    expect(offerOf('signed out', freeTier)).toBe('free tier');
    expect(offerOf('none', freeTier)).toBe('free tier');
  });

  it.each<Access>(['checking', 'other account'])(
    'offers nothing while %s, even with a free tier',
    (access) => {
      expect(offerOf(access, freeTier)).toBe('nothing');
    },
  );

  it('offers nothing without access in a package without a free tier', () => {
    expect(offerOf('signed out', undefined)).toBe('nothing');
    expect(offerOf('none', undefined)).toBe('nothing');
  });

  it("practises all questions with access, and only the free tier's practice questions without", () => {
    expect(ids(offeredPracticeQuestions(questions, 'everything', freeTier))).toEqual(
      ids(questions),
    );
    expect(ids(offeredPracticeQuestions(questions, 'free tier', freeTier))).toEqual(['q-2', 'q-4']);
    expect(offeredPracticeQuestions(questions, 'free tier', undefined)).toEqual([]);
    expect(offeredPracticeQuestions(questions, 'nothing', freeTier)).toEqual([]);
  });

  it("assembles the free exam from the free tier's exam questions alone", () => {
    expect(ids(freeExamQuestions(questions, freeTier))).toEqual(['q-1', 'q-5']);
  });
});
