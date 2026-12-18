// The answers that a new learner gives in S31, getting to know a new learner
// (D-140, SWR-APP-154), kept on the device in the SQLite key-value store for
// small preferences, like the choice of language. Every answer is optional,
// and one that the learner does not give keeps its default (SWR-APP-155).
// The questions after the name come in WP-097 to WP-099, and the sync takes
// the answers to the account in WP-095.
import Storage from 'expo-sqlite/kv-store';

/** What the learner has told so far. */
export interface LearnerAnswers {
  /** The name or nickname that the app calls the learner by, or an empty string. */
  name: string;
}

/** The answers before the learner has given any. */
const noAnswers: LearnerAnswers = { name: '' };

/** The longest name that the app keeps, which the API takes too (WP-095). */
export const nameMaxLength = 40;

const key = 'learnerAnswers';
const listeners = new Set<() => void>();
let cached: LearnerAnswers | undefined;

/** The answers in the store, keeping only values that this version of the app knows. */
function read(): LearnerAnswers {
  const stored = Storage.getItemSync(key);
  if (stored === null) return noAnswers;
  try {
    const data: unknown = JSON.parse(stored);
    const name: unknown =
      typeof data === 'object' && data !== null ? Reflect.get(data, 'name') : undefined;
    return { name: typeof name === 'string' ? name.slice(0, nameMaxLength) : '' };
  } catch {
    return noAnswers;
  }
}

export const learnerAnswers = {
  /** The answers, the same object until they change, as useSyncExternalStore needs. */
  get: (): LearnerAnswers => {
    cached ??= read();
    return cached;
  },
  /** Keeps a change of one or more answers at once, so that an app that closes keeps it. */
  set: (change: Partial<LearnerAnswers>): void => {
    cached = { ...learnerAnswers.get(), ...change };
    Storage.setItemSync(key, JSON.stringify(cached));
    listeners.forEach((listener) => {
      listener();
    });
  },
  /** Calls the listener when the answers change. */
  subscribe: (listener: () => void): (() => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};

/** The first letter of a name, as the picture shows it, or an empty string without a name. */
export function initialOf(name: string): string {
  const [first = ''] = Array.from(name.trim());
  return first.toLocaleUpperCase('sv');
}
