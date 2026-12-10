import { describe, expect, it } from 'vitest';

import { checkCoachQuestion, maxQuestionLength, type CoachQuestion } from '../src/index.ts';

import { testRelease } from './releases.ts';

const release = testRelease(3);

function coachQuestion(changes: Partial<CoachQuestion> = {}): CoachQuestion {
  return {
    packageId: 'test',
    release: 3,
    questionId: 'test-q-1-01',
    language: 'sv',
    text: 'Varför är svar A rätt?',
    ...changes,
  };
}

describe('the coach question check (SWR-AI-001)', () => {
  it('TC-AI-001 accepts only a published question with at most 500 characters', () => {
    const published = checkCoachQuestion(release, coachQuestion());
    expect(published).toEqual({
      ok: true,
      release,
      question: release.questions.find(({ id }) => id === 'test-q-1-01'),
    });

    expect(checkCoachQuestion(release, coachQuestion({ questionId: 'no-such-question' }))).toEqual({
      ok: false,
      problem: 'unknown-question',
    });

    // A question of a newer release than the one the app states is not in that version.
    const withoutQuestion = {
      ...release,
      questions: release.questions.filter(({ id }) => id !== 'test-q-1-01'),
    };
    expect(checkCoachQuestion(withoutQuestion, coachQuestion())).toEqual({
      ok: false,
      problem: 'unknown-question',
    });

    const text500 = 'å'.repeat(maxQuestionLength);
    expect(checkCoachQuestion(release, coachQuestion({ text: text500 })).ok).toBe(true);
    expect(checkCoachQuestion(release, coachQuestion({ text: `${text500}å` }))).toEqual({
      ok: false,
      problem: 'too-long',
    });
  });

  it('counts characters as the learner sees them, so an emoji is one character', () => {
    const emoji = '🚗'.repeat(maxQuestionLength);
    expect(emoji.length).toBe(2 * maxQuestionLength);
    expect(checkCoachQuestion(release, coachQuestion({ text: emoji })).ok).toBe(true);
  });

  it('refuses a release that the gateway does not have or that does not match', () => {
    const refused = { ok: false, problem: 'unknown-release' };
    expect(checkCoachQuestion(undefined, coachQuestion())).toEqual(refused);
    expect(checkCoachQuestion(release, coachQuestion({ release: 2 }))).toEqual(refused);
    expect(checkCoachQuestion(release, coachQuestion({ packageId: 'other' }))).toEqual(refused);
  });

  it('refuses a language that the package does not have, and an empty question', () => {
    const swedishOnly = {
      ...release,
      package: { ...release.package, contentLanguages: ['sv' as const] },
    };
    expect(checkCoachQuestion(swedishOnly, coachQuestion({ language: 'ar' }))).toEqual({
      ok: false,
      problem: 'unknown-language',
    });
    expect(checkCoachQuestion(release, coachQuestion({ text: ' \n ' }))).toEqual({
      ok: false,
      problem: 'empty',
    });
  });
});
