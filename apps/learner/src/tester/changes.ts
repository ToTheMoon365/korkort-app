// What a tester has changed about the app itself (S50): the moment that they
// have jumped to, the day, the answer of the update server and the
// connection. It is kept with the study that shows, as the learner's small
// choices are, so a jump and the reset take it away, and the other accounts
// on the phone keep theirs (SWR-APP-341). What a tester changes about the
// account is kept with it (testAccounts.ts). No release contains this file.
import { useSyncExternalStore } from 'react';

import { learnerAnswers } from '../newLearner/answers';
import { learnerStorage } from '../store/learnerStorage';

import type { MomentId } from './moments';

interface Changes {
  /** The moment of a learner's way that the account has been put at (SWR-APP-339). */
  moment?: MomentId | undefined;
  /** How many days the app is ahead of the phone (SWR-APP-342). */
  daysAhead?: number | undefined;
  /** What the update server answers, when that is not the latest version (SWR-APP-344). */
  updates?: 'newer' | 'offline' | undefined;
  /** Whether nothing reaches a server (SWR-APP-349). */
  offline?: boolean | undefined;
}

const key = 'tester.changes';
const listeners = new Set<() => void>();
let kept: { text: string; changes: Changes } = { text: '{}', changes: {} };

/** The changes in the study that shows, the same object until they change, as useSyncExternalStore needs. */
function get(): Changes {
  const text = learnerStorage.getItemSync(key) ?? '{}';
  if (text !== kept.text) kept = { text, changes: JSON.parse(text) as Changes };
  return kept.changes;
}

export const changes = {
  get,
  set: (change: Changes): void => {
    learnerStorage.setItemSync(key, JSON.stringify({ ...get(), ...change }));
    listeners.forEach((listener) => {
      listener();
    });
  },
  /** Calls the listener when something is changed, and when another account's study shows. */
  subscribe: (listener: () => void): (() => void) => {
    listeners.add(listener);
    const stop = learnerAnswers.subscribe(listener);
    return () => {
      listeners.delete(listener);
      stop();
    };
  },
};

export function useChanges(): Changes {
  return useSyncExternalStore(changes.subscribe, get);
}
