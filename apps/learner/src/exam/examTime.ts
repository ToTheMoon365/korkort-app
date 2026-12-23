// The learner's choice of time for an exam (SWR-APP-022), which the app keeps
// for the next one (D-184): the normal time or one of the extended times. It
// is kept as the place among the times and not as minutes, so that it holds
// for the free exam and for another package, whose times differ. It stays on
// this phone, in the SQLite key-value store, as the read-aloud speed does.
import Storage from 'expo-sqlite/kv-store';

const key = 'examTime';

/** The place of the chosen time among `count` times, or 0, the normal time, when the learner has chosen none of them. */
export function readExamTime(count: number): number {
  const stored = Number(Storage.getItemSync(key) ?? 0);
  return Number.isInteger(stored) && stored > 0 && stored < count ? stored : 0;
}

export function writeExamTime(place: number): void {
  Storage.setItemSync(key, String(place));
}
