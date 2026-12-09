// Keeps the learner's choice of interface language between app starts, in
// the SQLite key-value store for small preferences (tools landscape,
// section 4.4). It reads synchronously, so the first frame already shows the
// chosen language.
import Storage from 'expo-sqlite/kv-store';

import type { Language } from './languages';

const key = 'interfaceLanguage';

export const languageStore = {
  read(): string | null {
    return Storage.getItemSync(key);
  },
  write(language: Language): void {
    Storage.setItemSync(key, language);
  },
};
