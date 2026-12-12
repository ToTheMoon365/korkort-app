import { describe, expect, it } from '@jest/globals';

import { directionOf, secondaryLanguage, startLanguage } from './languages';

describe('the interface language at start (SWR-APP-058)', () => {
  it('is the device language when it is one of the four', () => {
    expect(startLanguage(null, 'so')).toBe('so');
    expect(startLanguage(null, 'ar')).toBe('ar');
    expect(startLanguage(null, 'en')).toBe('en');
  });

  it('is Swedish when the device language is another one or unknown', () => {
    expect(startLanguage(null, 'de')).toBe('sv');
    expect(startLanguage(null, null)).toBe('sv');
  });

  it("is the learner's own choice once there is one", () => {
    expect(startLanguage('ar', 'so')).toBe('ar');
  });

  it('ignores a stored choice that is not one of the four', () => {
    expect(startLanguage('de', 'so')).toBe('so');
  });
});

describe('the reading direction (SWR-APP-060)', () => {
  it('is right to left for Arabic only', () => {
    expect(directionOf('ar')).toBe('rtl');
    expect(directionOf('sv')).toBe('ltr');
    expect(directionOf('en')).toBe('ltr');
    expect(directionOf('so')).toBe('ltr');
  });
});

describe('the secondary language (SWR-APP-145, D-117)', () => {
  it('is the stored choice when it is one of the four and not the primary language', () => {
    expect(secondaryLanguage('so', 'sv')).toBe('so');
    expect(secondaryLanguage('sv', 'ar')).toBe('sv');
  });

  it('is none without a choice, with an unknown one, or when it is the primary language', () => {
    expect(secondaryLanguage(null, 'sv')).toBeUndefined();
    expect(secondaryLanguage('de', 'sv')).toBeUndefined();
    expect(secondaryLanguage('sv', 'sv')).toBeUndefined();
  });
});
