// The four languages of the interface and of the content (D-007), and the
// rule that picks the interface language when the app starts (SWR-APP-058).

export const languages = ['sv', 'en', 'ar', 'so'] as const;

export type Language = (typeof languages)[number];

export type Direction = 'ltr' | 'rtl';

/** The interface language when the device language is none of the four. */
export const defaultLanguage: Language = 'sv';

/** Each language's name in that language. These names are never translated. */
export const ownNames: Readonly<Record<Language, string>> = {
  sv: 'Svenska',
  en: 'English',
  ar: 'العربية',
  so: 'Soomaali',
};

export function isLanguage(value: unknown): value is Language {
  return languages.some((language) => language === value);
}

/** Arabic reads from right to left, and the other three from left to right. */
export function directionOf(language: Language): Direction {
  return language === 'ar' ? 'rtl' : 'ltr';
}

/**
 * The interface language when the app starts: the learner's own choice if
 * there is one, otherwise the device language when it is one of the four,
 * otherwise Swedish.
 */
export function startLanguage(chosen: string | null, deviceLanguage: string | null): Language {
  if (isLanguage(chosen)) return chosen;
  if (isLanguage(deviceLanguage)) return deviceLanguage;
  return defaultLanguage;
}

/**
 * The learner's secondary content language (SWR-APP-145, D-117): the stored
 * choice when it is one of the four and not the primary language, which is
 * the interface language. Otherwise the learner has none, and a question
 * shows only in the primary language.
 */
export function secondaryLanguage(chosen: string | null, primary: Language): Language | undefined {
  return isLanguage(chosen) && chosen !== primary ? chosen : undefined;
}
