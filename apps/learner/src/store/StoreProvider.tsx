// Opens the learner's local store once for the whole app: the installed
// content releases and the answer events, in SQLite on the device (WP-006).
// Study reads only from this store, so it works without a network connection
// (SWR-APP-002, SWR-APP-076).
import { installRelease, migrate, type Database } from '@kortklar/local-store';
import { deleteDatabaseSync, openDatabaseSync, type SQLiteDatabase } from 'expo-sqlite';
import { createContext, use, useState, type ReactNode } from 'react';

import { bundledReleases } from '../content/releases';

/** The name of the SQLite database that holds the store. */
export const storeName = 'kortklar.db';

/** The store that the app opened, which the development build's reset closes before it deletes the file. */
let opened: SQLiteDatabase | undefined;

/**
 * Opens the store, brings its schema up to date and installs the releases
 * that come with the app. The store skips a release that the device already
 * holds without reading it in full, so opening stays quick at every start.
 */
export function openStore(): Database {
  const db = openDatabaseSync(storeName);
  opened = db;
  migrate(db);
  const installedAt = new Date().toISOString();
  for (const release of bundledReleases()) installRelease(db, release, installedAt);
  return db;
}

/**
 * Closes the store and deletes it from the device, for the development
 * build's reset, which starts the app again at once. The answer events can
 * never be deleted one by one (SWR-APP-077), so the reset deletes the file.
 */
export function deleteStoreFromDevice(): void {
  opened?.closeSync();
  opened = undefined;
  deleteDatabaseSync(storeName);
}

const StoreContext = createContext<Database | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [db] = useState(openStore);
  return <StoreContext value={db}>{children}</StoreContext>;
}

/** The local store, for the screens below the StoreProvider. */
export function useStore(): Database {
  const db = use(StoreContext);
  if (db === null) throw new Error('useStore() needs a StoreProvider above it.');
  return db;
}
