// The development build's reset (the PO, 2026-12-22): it deletes all that
// the learner has done on this device, so that a tester can follow the data
// from the first start through every part that reacts to an answer. It
// deletes the store of every account with the answers, the checks, the
// exams, the saved questions, the study time and the outbox, the stored
// choices such as the languages and the new learner's answers, the accounts
// that the test server knows, and the session of an account, and then starts
// the app again. A production build has no such button.
import Storage from 'expo-sqlite/kv-store';
import { DevSettings } from 'react-native';

import { clearSession } from '../account/session';
import { deleteStoresFromDevice } from '../store/StoreProvider';
import { forgetStores } from '../store/stores';

export async function resetDevice(): Promise<void> {
  await clearSession();
  const stores = await forgetStores();
  Storage.clearSync();
  deleteStoresFromDevice(stores);
  DevSettings.reload();
}
