// Remembers that the learner has left the welcome tour on this device
// (SWR-APP-151), in the SQLite key-value store for small preferences, like the
// choice of language. It reads synchronously, so the first frame after the
// launch screen already shows the right screen.
import Storage from 'expo-sqlite/kv-store';

const key = 'welcomeTourSeen';
const listeners = new Set<() => void>();

function changed(): void {
  listeners.forEach((listener) => {
    listener();
  });
}

export const tourStore = {
  /** Whether the learner has left the welcome tour on this device. */
  seen: (): boolean => Storage.getItemSync(key) === 'yes',
  markSeen: (): void => {
    Storage.setItemSync(key, 'yes');
    changed();
  },
  /**
   * Forgets that the tour was seen, so that the home screen shows it again as
   * at the first start. Only the development build offers this, for testers.
   */
  reset: (): void => {
    Storage.removeItemSync(key);
    changed();
  },
  /** Calls the listener when the tour becomes seen or unseen. */
  subscribe: (listener: () => void): (() => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};
