// The answers that a new learner gives in S31, getting to know a new learner
// (D-140, SWR-APP-154), kept on the device in the SQLite key-value store for
// small preferences, like the choice of language. Every answer is optional,
// and one that the learner does not give keeps its default (SWR-APP-155).
// The answers belong to the account that gave them: a new account starts
// with none, so that one learner's answers never show for another on the
// same phone (PD-027). Each change keeps its time, so that the sync takes
// the newest answers to the account and to the learner's other phones
// (src/sync/profile.ts, SWR-APP-154).

import { learnerStorage } from '../store/learnerStorage';
import { noteChange } from '../sync/changes';

import { avatars, type AvatarId } from './avatars';

/** The licence packages that the learner can choose: car B is here now, and the others come (D-129). */
export const licences = ['B'] as const;
export type Licence = (typeof licences)[number];

/**
 * How far the learner has come with the theory, which says where practice
 * starts: with the basics, with questions from every area, or with whole
 * exams. "Just begun" is the default (SWR-APP-155).
 */
export const levels = ['begun', 'some', 'soon'] as const;
export type Level = (typeof levels)[number];

/** What the learner has told so far. */
export interface LearnerAnswers {
  /** The address of the account that gave the answers, or an empty string. */
  account: string;
  /** The name or nickname that the app calls the learner by, or an empty string. */
  name: string;
  /** The drawn picture that the learner chose, or an empty string for the initial. */
  picture: AvatarId | '';
  /** The licence package that the learner chose, or an empty string for car B. */
  licence: Licence | '';
  /** How far the learner has come, or an empty string for "just begun". */
  level: Level | '';
  /** The day of the theory test, such as 2027-03-14, or an empty string when it is not booked. */
  test: string;
}

/** The answers before the learner has given any. */
const noAnswers: LearnerAnswers = {
  account: '',
  name: '',
  picture: '',
  licence: '',
  level: '',
  test: '',
};

/** A day such as 2027-03-14. */
export const dayPattern = /^\d{4}-\d{2}-\d{2}$/;

/** The longest name that the app keeps, which the API takes too (WP-095). */
export const nameMaxLength = 40;

const key = 'learnerAnswers';
/** When the learner last changed an answer, on this phone or another, in milliseconds since 1970. */
const changedAtKey = 'learnerAnswersChangedAt';
/** When the learner last changed the level to "test soon", in milliseconds since 1970 (SWR-APP-319). */
const examAskedAtKey = 'learnerExamAskedAt';
const listeners = new Set<() => void>();
let cached: LearnerAnswers | undefined;

/** The answers in the store, keeping only values that this version of the app knows. */
function read(): LearnerAnswers {
  const stored = learnerStorage.getItemSync(key);
  if (stored === null) return noAnswers;
  try {
    const data: unknown = JSON.parse(stored);
    const field = (name: string): unknown =>
      typeof data === 'object' && data !== null ? Reflect.get(data, name) : undefined;
    const account = field('account');
    const name = field('name');
    const test = field('test');
    return {
      account: typeof account === 'string' ? account : '',
      name: typeof name === 'string' ? name.slice(0, nameMaxLength) : '',
      picture: avatars.find(({ id }) => id === field('picture'))?.id ?? '',
      licence: licences.find((licence) => licence === field('licence')) ?? '',
      level: levels.find((level) => level === field('level')) ?? '',
      test: typeof test === 'string' && dayPattern.test(test) ? test : '',
    };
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
  /**
   * Keeps a change of one or more answers at once, so that an app that
   * closes keeps it, with the time of the change for the sync.
   */
  set: (change: Partial<Omit<LearnerAnswers, 'account'>>): void => {
    keep({ ...learnerAnswers.get(), ...change });
    learnerStorage.setItemSync(changedAtKey, String(Date.now()));
    noteChange();
  },
  /**
   * Changes the level in the settings. "Test soon" asks for a whole exam from
   * now on (SWR-APP-319), while the first answer in S31 only says where
   * practice starts (SWR-APP-158).
   */
  changeLevel: (level: Level): void => {
    if (level === learnerAnswers.get().level) return;
    if (level === 'soon') learnerStorage.setItemSync(examAskedAtKey, String(Date.now()));
    learnerAnswers.set({ level });
  },
  /** When the learner changed the level to "test soon", or undefined while they have another level or never changed it. */
  examAskedAt: (): number | undefined => {
    const stored = learnerStorage.getItemSync(examAskedAtKey);
    return stored === null || learnerAnswers.get().level !== 'soon' ? undefined : Number(stored);
  },
  /**
   * Starts the answers of a new account, which has given none yet. They
   * replace the answers of any account that signed in on the phone before.
   */
  begin: (account: string): void => {
    keep({ ...noAnswers, account });
    learnerStorage.removeItemSync(changedAtKey);
    learnerStorage.removeItemSync(examAskedAtKey);
  },
  /**
   * Moves the answers to another address (src/account/moveLearner.ts). Those
   * that a learner gave without an account lose their time, so that the
   * answers that the account has already win with the next sync.
   */
  move: (from: string, to: string): void => {
    const answers = learnerAnswers.get();
    if (answers.account !== from) return;
    if (from === '') learnerStorage.removeItemSync(changedAtKey);
    keep({ ...answers, account: to });
  },
  /** When the answers last changed, or null when the account on the phone has given none. */
  changedAt: (): number | null => {
    const stored = learnerStorage.getItemSync(changedAtKey);
    return stored === null ? null : Number(stored);
  },
  /**
   * Takes the answers of the account from another phone, with the time of
   * their change, in place of those on this phone. A level that has become
   * "test soon" there asks for a whole exam here too (SWR-APP-319), but not on
   * a phone that had no answers, which cannot tell when the level was chosen.
   */
  adopt: (answers: LearnerAnswers, changedAt: number): void => {
    const { account, level } = learnerAnswers.get();
    const known = learnerAnswers.changedAt() !== null && account === answers.account;
    if (known && level !== 'soon' && answers.level === 'soon') {
      learnerStorage.setItemSync(examAskedAtKey, String(changedAt));
    }
    keep(answers);
    learnerStorage.setItemSync(changedAtKey, String(changedAt));
  },
  /** Reads the answers again, once the app shows another account's study (D-192). */
  reload: (): void => {
    cached = undefined;
    notify();
  },
  /** Calls the listener when the answers change. */
  subscribe: (listener: () => void): (() => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};

function keep(answers: LearnerAnswers) {
  cached = answers;
  learnerStorage.setItemSync(key, JSON.stringify(answers));
  notify();
}

function notify() {
  listeners.forEach((listener) => {
    listener();
  });
}

/** The first letter of a name, as the picture shows it, or an empty string without a name. */
export function initialOf(name: string): string {
  const [first = ''] = Array.from(name.trim());
  return first.toLocaleUpperCase('sv');
}
