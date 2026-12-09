import { describe, expect, it } from '@jest/globals';

import { directionOf, startLanguage } from './languages';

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
