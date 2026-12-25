// The learner's choice of time for an exam (SWR-APP-022), which the app keeps
// for the next one (D-184): the normal time or one of the extended times. It
// is kept as the place among the times and not as minutes, so that it holds
// for the free exam and for another package, whose times differ. It stays on
// this phone, in the SQLite key-value store, and belongs to the account that
// chose it, as the plan does: extended time can hint at why a learner has it,
// so the choice never shows for another learner on the same phone (PD-032).
import { learnerStorage } from '../store/learnerStorage';

const key = 'examTime';

/**
 * The place of the time that the learner of `account` chose last, among
 * `count` times, or 0, the normal time, when they have chosen none of them.
 *
 * @param account The address of the account, or an empty string without one.
 */
export function readExamTime(account: string, count: number): number {
  const stored = learnerStorage.getItemSync(key);
  if (stored === null) return 0;
  try {
    const data: unknown = JSON.parse(stored);
    if (typeof data !== 'object' || data === null) return 0;
    const place: unknown = Reflect.get(data, 'place');
    if (Reflect.get(data, 'account') !== account || typeof place !== 'number') return 0;
    return Number.isInteger(place) && place > 0 && place < count ? place : 0;
  } catch {
    return 0;
  }
}

export function writeExamTime(account: string, place: number): void {
  learnerStorage.setItemSync(key, JSON.stringify({ account, place }));
}

/** Moves the choice to another address (src/account/moveLearner.ts). */
export function moveExamTime(from: string, to: string): void {
  writeExamTime(to, readExamTime(from, Number.MAX_SAFE_INTEGER));
}
