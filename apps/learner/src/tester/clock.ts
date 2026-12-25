// The day that the app goes by in the hands of a tester (SWR-APP-342): that
// of the phone, or so many days ahead of it. The whole app, and every package
// that it uses, reads the time from Date, so a Date of its own stands in the
// place of the phone's while the day is moved. The day belongs to the study
// that shows, as the answers do, so the other accounts on the phone keep
// theirs (SWR-APP-341). No release contains this file.
import { dateOf, daysBetween } from '../dates';
import { learnerAnswers } from '../newLearner/answers';
import { learnerStorage } from '../store/learnerStorage';
import { noteBehindPages } from '../sync/changes';
import { noteNewDay } from '../today';

/** How many days ahead of the phone the study that shows is. */
const key = 'tester.daysAhead';

/** The Date of a moved day, while it stands in the place of the phone's own. */
let moved: { date: DateConstructor; phone: DateConstructor } | undefined;

/** The Date of the phone itself. */
function phoneDate(): DateConstructor {
  return globalThis.Date === moved?.date ? moved.phone : globalThis.Date;
}

/** The time on the phone itself, in milliseconds since 1970. */
export function phoneNow(): number {
  return phoneDate().now();
}

/** How many days the app is ahead of the phone: 0 until a tester has moved its day. */
export function daysAhead(): number {
  return Number(learnerStorage.getItemSync(key) ?? 0);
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
  const phone = phoneDate();
  const days = daysAhead();
  moved = days === 0 ? undefined : { date: dateAhead(phone, days), phone };
  globalThis.Date = moved?.date ?? phone;
}

/** Takes the day at the start of the app, and whenever another account's study shows. */
export function startClock(): void {
  takeDay();
  let taken = daysAhead();
  learnerAnswers.subscribe(() => {
    if (daysAhead() === taken) return;
    taken = daysAhead();
    takeDay();
    noteNewDay();
  });
}

/** Moves the day of the app forward to the day, such as 2027-02-05. It never goes back. */
export function moveDayTo(day: string): void {
  const days = daysBetween(dateOf(new Date()), day);
  if (days <= 0) return;
  learnerStorage.setItemSync(key, String(daysAhead() + days));
  takeDay();
  noteNewDay();
  noteBehindPages();
}
