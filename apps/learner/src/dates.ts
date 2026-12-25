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

/** The time zone of a purchase, whose day and time are those in Sweden wherever the learner is (SWR-APP-328). */
const sweden = 'Europe/Stockholm';

/** The day in Sweden at a time in milliseconds since 1970, such as 2027-03-31. */
export function swedishDay(time: number): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: sweden,
  }).formatToParts(time);
  const value = (type: string) => parts.find((part) => part.type === type)?.value ?? '';
  return `${value('year')}-${value('month')}-${value('day')}`;
}

/** The time of day in Sweden at a time in milliseconds since 1970, such as 14:32. */
export function swedishTime(time: number, language: Language): string {
  return new Intl.DateTimeFormat(dateLocales[language], {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    timeZone: sweden,
  }).format(time);
}

/** The day of a date such as 2027-03-31, at midnight in the device's time zone. */
export function localDay(day: string): Date {
  const [year = 0, month = 1, date = 1] = day.split('-').map(Number);
  return new Date(year, month - 1, date);
}

/** How many days there are from one day such as 2027-03-31 to another: less than 0 to a day before it. */
export function daysBetween(from: string, to: string): number {
  const time = (day: string) => {
    const [year = 0, month = 1, date = 1] = day.split('-').map(Number);
    return Date.UTC(year, month - 1, date);
  };
  return Math.round((time(to) - time(from)) / 86_400_000);
}

/** How many days there are from today to a day such as 2027-03-31: 0 on the day itself. */
export function daysUntil(day: string, now = new Date()): number {
  return daysBetween(dateOf(now), day);
}

/** A day such as 2027-03-31, as a day and a month in the language, such as 31 mars. */
export function dayAndMonth(day: string, language: Language): string {
  return new Intl.DateTimeFormat(dateLocales[language], {
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  }).format(new Date(`${day}T00:00:00Z`));
}

/** The same with a short month where the language has one, such as 2 dec, for a narrow place. */
export function shortDayAndMonth(day: string, language: Language): string {
  const text = new Intl.DateTimeFormat(dateLocales[language], {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  }).format(new Date(`${day}T00:00:00Z`));
  // Swedish ends a short month with a full stop, which would read as the end of the sentence.
  return text.replace(/\.$/u, '');
}

/** A day such as 2027-03-31 with its weekday, such as onsdag 31 mars, as a screen reader says it. */
export function weekdayAndDate(day: string, language: Language): string {
  return new Intl.DateTimeFormat(dateLocales[language], {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  }).format(new Date(`${day}T00:00:00Z`));
}

/** A month, such as March 2027, in the language: December 2026 for (2026, 11). */
export function monthName(year: number, month: number, language: Language): string {
  const name = new Intl.DateTimeFormat(dateLocales[language], {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(year, month, 1)));
  // A month starts the calendar's heading, so its first letter is a capital, also in Swedish.
  return name.charAt(0).toUpperCase() + name.slice(1);
}

/** The first letters of the days of the week in the language, from Monday, as a calendar heads its columns. */
export function weekdayLetters(language: Language): string[] {
  const format = new Intl.DateTimeFormat(dateLocales[language], {
    weekday: 'narrow',
    timeZone: 'UTC',
  });
  // 1 January 2024 was a Monday.
  return Array.from({ length: 7 }, (_, offset) =>
    format.format(new Date(Date.UTC(2024, 0, 1 + offset))),
  );
}

/** Writes the day of the month of a day such as 2027-03-14, as 14 in the language's digits. */
export function dayNumbers(language: Language): (day: string) => string {
  const format = new Intl.DateTimeFormat(dateLocales[language], {
    day: 'numeric',
    timeZone: 'UTC',
  });
  return (day) => format.format(new Date(`${day}T00:00:00Z`));
}
