// Whether the app updates itself or asks first (SWR-APP-146), kept between
// app starts in the SQLite key-value store, as the read-aloud speed is. It
// belongs to the device, so it is not synced to the account.
import Storage from 'expo-sqlite/kv-store';

/** Ask before each update, or update automatically. */
export type UpdateMode = 'ask' | 'automatic';

const key = 'updateMode';

/** The chosen mode. The app asks first until the learner chooses automatic updates (D-125). */
export function readUpdateMode(): UpdateMode {
  return Storage.getItemSync(key) === 'automatic' ? 'automatic' : 'ask';
}

export function writeUpdateMode(mode: UpdateMode): void {
  Storage.setItemSync(key, mode);
}
