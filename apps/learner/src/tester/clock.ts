// The day that the app goes by in the hands of a tester (SWR-APP-342): that
// of the phone, or so many days ahead of it. The whole app, and every package
// that it uses, reads the time from Date, so a Date of its own stands in the
// place of the phone's while the day is moved. No release contains this file.
import { dateOf, daysBetween } from '../dates';
import { noteBehindPages } from '../sync/changes';
import { noteNewDay } from '../today';

import { changes } from './changes';

/** The Date that the app reads, so many days ahead, and the phone's own, whose place it has. */
let moved: { days: number; date: DateConstructor; phone: DateConstructor } | undefined;

/** The Date of the phone itself. */
function phoneDate(): DateConstructor {
  return globalThis.Date === moved?.date ? moved.phone : globalThis.Date;
}

/** The time on the phone itself, in milliseconds since 1970. */
export function phoneNow(): number {
  return phoneDate().now();
}

/** Today on the phone itself, such as 2026-12-25. */
export function phoneToday(): string {
  return dateOf(new (phoneDate())());
}

/** A Date that is the phone's, but for the time that it calls now. */
function dateAhead(phone: DateConstructor, days: number): DateConstructor {
  // The same time of the day, so many days later, also when the clocks have changed in between.
  const then = new phone();
  then.setDate(then.getDate() + days);
  const ahead = then.getTime() - phone.now();
  const now = () => phone.now() + ahead;
  return new Proxy(phone, {
    construct: (target, args, newTarget) =>
      Reflect.construct(target, args.length === 0 ? [now()] : args, newTarget) as Date,
    apply: () => new phone(now()).toString(),
    get: (target, name, receiver) =>
      name === 'now' ? now : (Reflect.get(target, name, receiver) as unknown),
  });
}

/** Lets the whole app go by the day of the study that shows. */
function takeDay(): void {
  const days = changes.get().daysAhead ?? 0;
  if (days === (globalThis.Date === moved?.date ? moved.days : 0)) return;
  const phone = phoneDate();
  moved = { days, date: days === 0 ? phone : dateAhead(phone, days), phone };
  globalThis.Date = moved.date;
  noteNewDay();
}

/** Takes the day at the start of the app, before anything reads the time, and each time that it changes. */
export function startClock(): void {
  takeDay();
  changes.subscribe(takeDay);
}

/** Moves the day of the app forward to the day, such as 2027-02-05. It never goes back. */
export function moveDayTo(day: string): void {
  const days = daysBetween(dateOf(new Date()), day);
  if (days <= 0) return;
  changes.set({ daysAhead: (changes.get().daysAhead ?? 0) + days });
  noteBehindPages();
}
