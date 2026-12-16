// Remembers that the learner has left the welcome tour on this device
// (SWR-APP-151), in the SQLite key-value store for small preferences, like the
// choice of language. It reads synchronously, so the first frame after the
// launch screen already shows the right screen.
import Storage from 'expo-sqlite/kv-store';

const key = 'welcomeTourSeen';

export const tourStore = {
  /** Whether the learner has left the welcome tour on this device. */
  seen: (): boolean => Storage.getItemSync(key) === 'yes',
  markSeen: (): void => {
    Storage.setItemSync(key, 'yes');
  },
};
