import { describe, expect, it } from '@jest/globals';

import { questionWithImage, questionWithTwoOptions } from '../test/questions';

import { explanationOf } from './explanation';

describe('the explanation of an answer (SWR-APP-009, SWR-APP-021)', () => {
  it('is that of the option that the learner chose', () => {
    expect(explanationOf(questionWithImage, 'a', 'sv')).toEqual({
      text: 'Fel. Du ska släppa fram den som kommer från höger.',
      language: 'sv',
    });
    expect(explanationOf(questionWithImage, 'b', 'sv')?.text).toBe(
      'Rätt. Den som har den andra till höger har väjningsplikt.',
    );
  });

  it('is that of the right option without an answer, and does not say that the learner was right', () => {
    const texts = (['sv', 'en', 'ar', 'so'] as const).map(
      (language) => explanationOf(questionWithImage, undefined, language)?.text,
    );
    expect(texts[0]).toBe('Den som har den andra till höger har väjningsplikt.');
    for (const text of texts) expect(text).not.toMatch(/^\S+\.\s/u);
  });

  it('is missing when the option has none', () => {
    const [option] = questionWithTwoOptions.options;
    if (option === undefined) throw new Error('The question has no options.');
    const bare = { ...questionWithTwoOptions, options: [{ ...option, explanation: undefined }] };
    expect(explanationOf(bare, option.id, 'sv')).toBeUndefined();
  });
});
