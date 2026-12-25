// Opens the learner's local store once for the whole app: the installed
// content releases and the answer events, in SQLite on the device (WP-006).
// Study reads only from this store, so it works without a network connection
// (SWR-APP-002, SWR-APP-076). Each account that signs in on the device has a
// store of its own (stores.ts, D-192).
import { installRelease, migrate, type Database } from '@teoriproffs/local-store';
import { deleteDatabaseSync, openDatabaseSync, type SQLiteDatabase } from 'expo-sqlite';
import { createContext, use, useCallback, useState, type ReactNode } from 'react';

import { bundledReleases } from '../content/releases';
import { learnerAnswers } from '../newLearner/answers';

import { rememberStore, shownStore, storeOf } from './stores';

/** The stores that the app has opened, which it closes before it deletes their files. */
const opened = new Map<string, SQLiteDatabase>();

/**
 * Opens a store, by default the one that the app shows, brings its schema up
 * to date and installs the releases that come with the app. The store skips a
 * release that the device already holds without reading it in full, so opening
 * stays quick at every start.
 */
export function openStore(name = shownStore()): Database {
  const db = openDatabaseSync(name);
  opened.set(name, db);
  migrate(db);
  const installedAt = new Date().toISOString();
  for (const release of bundledReleases()) installRelease(db, release, installedAt);
  return db;
}

/**
 * Closes the stores and deletes them from the device, for the development
 * build: its reset, which starts the app again at once, and the stores that
 * the jumps of a tester have replaced. The answer events can never be deleted
 * one by one (SWR-APP-077), so the files go.
 */
export function deleteStoresFromDevice(names: readonly string[]): void {
  for (const name of names) {
    // Opening a store makes its file when a jump has deleted it before.
    const db = opened.get(name) ?? openDatabaseSync(name);
    db.closeSync();
    opened.delete(name);
    deleteDatabaseSync(name);
  }
}

interface OpenStore {
  db: Database;
  /** Shows the study in the store with the name. */
  showStore: (name: string) => void;
  /** Shows the study of the account at the address, in the account's own store (D-192). */
  openStudyOf: (email: string) => Promise<void>;
}

const StoreContext = createContext<OpenStore | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [db, setDb] = useState(() => openStore());

  const showStore = useCallback((name: string) => {
    rememberStore(name);
    learnerAnswers.reload();
    // The store of an account that has signed in before in this run is still open.
    setDb(opened.get(name) ?? openStore(name));
  }, []);

  const openStudyOf = useCallback(
    async (email: string) => {
      const name = await storeOf(email);
      if (name !== shownStore()) showStore(name);
    },
    [showStore],
  );

  return <StoreContext value={{ db, showStore, openStudyOf }}>{children}</StoreContext>;
}

function useOpenStore(): OpenStore {
  const store = use(StoreContext);
  if (store === null) throw new Error('useStore() needs a StoreProvider above it.');
  return store;
}

/** The local store of the learner whose study shows, for the screens below the StoreProvider. */
export function useStore(): Database {
  return useOpenStore().db;
}

/** The way to show the study in another store, for the jumps of a tester (SWR-APP-339). */
export function useShowStore(): OpenStore['showStore'] {
  return useOpenStore().showStore;
}

/** The way to show the study of an account that signs in (D-192). */
export function useOpenStudyOf(): OpenStore['openStudyOf'] {
  return useOpenStore().openStudyOf;
}
