import { describe, expect, it } from '@jest/globals';

import { questionWithImage } from '../test/questions';

import { switchLanguages } from './QuestionLanguageSwitch';

const swedishOnly = { ...questionWithImage, text: { sv: questionWithImage.text.sv } };

describe('the languages of the switch on a question (SWR-APP-062, D-117)', () => {
  it('offers the primary and the secondary language', () => {
    expect(switchLanguages(questionWithImage, 'sv', 'so')).toEqual(['sv', 'so']);
    expect(switchLanguages(questionWithImage, 'ar', 'en')).toEqual(['ar', 'en']);
  });

  it('offers nothing without a secondary language', () => {
    expect(switchLanguages(questionWithImage, 'sv', undefined)).toEqual([]);
  });

  it('offers nothing when both languages would show the Swedish original', () => {
    expect(switchLanguages(swedishOnly, 'sv', 'so')).toEqual([]);
    expect(switchLanguages(swedishOnly, 'en', 'so')).toEqual([]);
  });

  it('offers Swedish in place of a primary language that the question lacks', () => {
    expect(switchLanguages(swedishOnly, 'en', undefined)).toEqual([]);
    expect(
      switchLanguages({ ...swedishOnly, text: { sv: 'Fråga', so: 'Su’aal' } }, 'en', 'so'),
    ).toEqual(['sv', 'so']);
  });
});
