import { describe, expect, it } from '@jest/globals';

import { createI18n } from './i18n';
import type { Language } from './languages';

// A text with every plural form, as the translation files will hold it.
const questionsLeft = {
  sv: { questionsLeft_one: '{{count}} fråga kvar', questionsLeft_other: '{{count}} frågor kvar' },
  ar: {
    questionsLeft_zero: 'لا أسئلة متبقية',
    questionsLeft_one: 'سؤال واحد متبقٍ',
    questionsLeft_two: 'سؤالان متبقيان',
    questionsLeft_few: '{{count}} أسئلة متبقية',
    questionsLeft_many: '{{count}} سؤالًا متبقيًا',
    questionsLeft_other: '{{count}} سؤال متبقٍ',
  },
};

function countText(language: Language, count: number): string {
  const i18n = createI18n(language, {
    sv: { translation: questionsLeft.sv },
    ar: { translation: questionsLeft.ar },
  });
  // The fixture's keys are not in the typed Swedish texts.
  const t = i18n.t as unknown as (key: string, options: { count: number }) => string;
  return t('questionsLeft', { count });
}

describe('plural forms (SWR-APP-059)', () => {
  it('uses all six Arabic plural forms', () => {
    expect(countText('ar', 0)).toBe('لا أسئلة متبقية');
    expect(countText('ar', 1)).toBe('سؤال واحد متبقٍ');
    expect(countText('ar', 2)).toBe('سؤالان متبقيان');
    expect(countText('ar', 3)).toBe('3 أسئلة متبقية');
    expect(countText('ar', 11)).toBe('11 سؤالًا متبقيًا');
    expect(countText('ar', 100)).toBe('100 سؤال متبقٍ');
  });

  it('uses the two Swedish plural forms', () => {
    expect(countText('sv', 1)).toBe('1 fråga kvar');
    expect(countText('sv', 0)).toBe('0 frågor kvar');
    expect(countText('sv', 5)).toBe('5 frågor kvar');
  });
});

describe('numbers in the texts', () => {
  it('have their thousands apart, as each language writes them', () => {
    const written = (language: Language) =>
      createI18n(language).t('lock.practice.title', { number: 2140 });

    expect(written('sv')).toBe('Alla 2\u00a0140 frågor');
    expect(written('en')).toBe('All 2,140 questions');
    expect(written('ar')).toBe('كل الأسئلة الـ2,140');
    expect(written('so')).toBe('Dhammaan 2,140 su’aalood');
    expect(createI18n('sv').t('lock.practice.title', { number: 304 })).toBe('Alla 304 frågor');
  });
});

describe('the interface texts', () => {
  it('are in the chosen language', () => {
    expect(createI18n('so').t('settings.title')).toBe('Dejinta');
    expect(createI18n('ar').t('settings.title')).toBe('الإعدادات');
  });
});
