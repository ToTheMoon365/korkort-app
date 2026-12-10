// Replaces the native modules that the app uses, before each test file.
// Tests set the device language with `setDeviceLanguage()`.
import { jest } from '@jest/globals';

// The part of the SQLite built into Node.js that the expo-sqlite mock uses.
// The app has no Node.js types, because its code runs on Hermes. Jest lets a
// mock refer only to names that start with "mock".
interface MockNodeDatabase {
  exec(source: string): void;
  prepare(source: string): {
    run(...params: unknown[]): unknown;
    all(...params: unknown[]): unknown[];
  };
  close(): void;
}

// SQLite runs on the SQLite built into Node.js. A database stays in memory
// under its name until a test deletes it, as a file stays on the device, so
// a test can open the store again as the app does at its next start.
jest.mock('expo-sqlite', () => {
  const { DatabaseSync } = jest.requireActual<{
    DatabaseSync: new (location: string) => MockNodeDatabase;
  }>('node:sqlite');
  const databases = new Map<string, MockNodeDatabase>();

  return {
    __esModule: true,
    openDatabaseSync(name: string) {
      const db = databases.get(name) ?? new DatabaseSync(':memory:');
      databases.set(name, db);
      return {
        execSync(source: string) {
          db.exec(source);
        },
        runSync(source: string, params: unknown[]) {
          return db.prepare(source).run(...params);
        },
        getAllSync(source: string, params: unknown[]) {
          return db.prepare(source).all(...params);
        },
        withTransactionSync(task: () => void) {
          db.exec('BEGIN');
          try {
            task();
            db.exec('COMMIT');
          } catch (error) {
            db.exec('ROLLBACK');
            throw error;
          }
        },
      };
    },
    deleteDatabaseSync(name: string) {
      databases.get(name)?.close();
      databases.delete(name);
    },
  };
});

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

// Random bytes come from the random generator built into Node.js.
jest.mock('expo-crypto', () => {
  const { randomBytes } = jest.requireActual<{ randomBytes: (size: number) => Uint8Array }>(
    'node:crypto',
  );
  return {
    __esModule: true,
    getRandomBytes: (count: number) => new Uint8Array(randomBytes(count)),
  };
});
