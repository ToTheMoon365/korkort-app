// Keeps the learner's choice of interface language, and of a secondary
// content language (D-117), between app starts, in
// the SQLite key-value store for small preferences (tools landscape,
// section 4.4). It reads synchronously, so the first frame already shows the
// chosen language.
import Storage from 'expo-sqlite/kv-store';

import type { Language } from './languages';

const key = 'interfaceLanguage';
const secondaryKey = 'secondaryLanguage';
/** What the store holds when the learner has chosen no secondary language. */
const none = 'none';

export const languageStore = {
  read(): string | null {
    return Storage.getItemSync(key);
  },
  write(language: Language): void {
    Storage.setItemSync(key, language);
  },
  /** The stored choice of secondary language (D-117), or null when there is none. */
  readSecondary(): string | null {
    const value = Storage.getItemSync(secondaryKey);
    return value === none ? null : value;
  },
  writeSecondary(language: Language | undefined): void {
    Storage.setItemSync(secondaryKey, language ?? none);
  },
};
