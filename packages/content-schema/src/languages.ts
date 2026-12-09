/** The content languages, in the order in which the checks report them (D-007). */
export const contentLanguages = ['sv', 'en', 'ar', 'so'] as const;

export type ContentLanguage = (typeof contentLanguages)[number];

/** Content is written in Swedish, and the other languages are translations of it (D-037). */
export const originalLanguage = 'sv' satisfies ContentLanguage;

/** The English names that problem messages use. */
export const languageNames: Readonly<Record<ContentLanguage, string>> = {
  sv: 'Swedish',
  en: 'English',
  ar: 'Arabic',
  so: 'Somali',
};
