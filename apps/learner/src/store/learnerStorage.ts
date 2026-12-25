// The small answers and choices that belong to the learner whose study the
// app shows, such as the answers of the first questions and the plan of the
// day, in the SQLite key-value store. Each store of the device has its own
// (D-192), so that one learner's never show for another on the same phone.
// The choices of the phone, such as its language, stay in the key-value store
// itself.
import Storage from 'expo-sqlite/kv-store';

import { firstStore, shownStore } from './stores';

/** The key of the learner's own item. The first store's keys have no name before them. */
function own(key: string): string {
  const store = shownStore();
  return store === firstStore ? key : `${store}/${key}`;
}

export const learnerStorage = {
  getItemSync: (key: string): string | null => Storage.getItemSync(own(key)),
  setItemSync: (key: string, value: string): void => {
    Storage.setItemSync(own(key), value);
  },
  removeItemSync: (key: string): void => {
    Storage.removeItemSync(own(key));
  },
  /** Forgets all that belongs to the learner of a store that is gone. The first store never comes back, so it needs no name here. */
  forget: (store: string): void => {
    for (const key of Storage.getAllKeysSync()) {
      if (key.startsWith(`${store}/`)) Storage.removeItemSync(key);
    }
  },
};
