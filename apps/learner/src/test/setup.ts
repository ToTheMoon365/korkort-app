// Replaces the native modules that the language code uses, before each test
// file. Tests set the device language with `setDeviceLanguage()`.
import { jest } from '@jest/globals';

// The SQLite key-value store keeps its items in memory.
jest.mock('expo-sqlite/kv-store', () => {
  const items = new Map<string, string>();
  return {
    __esModule: true,
    default: {
      getItemSync: (key: string) => items.get(key) ?? null,
      setItemSync: (key: string, value: string) => {
        items.set(key, value);
      },
      clearSync: () => {
        items.clear();
        return true;
      },
    },
  };
});

jest.mock('expo-localization', () => ({
  getLocales: jest.fn(),
}));
