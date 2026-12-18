import type { Language } from './i18n/languages';

/** A date such as 2027-03-31, in the device's time zone. */
export function dateOf(time: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${String(time.getFullYear())}-${pad(time.getMonth() + 1)}-${pad(time.getDate())}`;
}

/** The locale in which each interface language writes a date. */
const dateLocales = { sv: 'sv-SE', en: 'en-GB', ar: 'ar', so: 'so-SO' } as const satisfies Record<
  Language,
  string
>;

/** A day such as 2027-03-31, written out in the language, such as 31 mars 2027. */
export function writtenDate(day: string, language: Language): string {
  return new Intl.DateTimeFormat(dateLocales[language], {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${day}T00:00:00Z`));
}

/** The day of a date such as 2027-03-31, at midnight in the device's time zone. */
export function localDay(day: string): Date {
  const [year = 0, month = 1, date = 1] = day.split('-').map(Number);
  return new Date(year, month - 1, date);
}

/** How many days there are from today to a day such as 2027-03-31: 0 on the day itself. */
export function daysUntil(day: string, now = new Date()): number {
  const [year = 0, month = 1, date = 1] = day.split('-').map(Number);
  const then = Date.UTC(year, month - 1, date);
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((then - today) / 86_400_000);
}

/** A day such as 2027-03-31, as a day and a month in the language, such as 31 mars. */
export function dayAndMonth(day: string, language: Language): string {
  return new Intl.DateTimeFormat(dateLocales[language], {
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  }).format(new Date(`${day}T00:00:00Z`));
}
