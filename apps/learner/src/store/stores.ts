// The stores on the device and the accounts whose study they hold (D-192).
// Each account that signs in on the phone has a store of its own, so that one
// learner's study never mixes with another's, and nothing is lost when they
// take turns. The app shows the store of the account that signed in last,
// also after it has signed out. Which store shows stands in the SQLite
// key-value store, because the app needs it at once when it starts. The
// addresses of the accounts stay in secure storage, like the session (PD-001).
import * as SecureStore from 'expo-secure-store';
import Storage from 'expo-sqlite/kv-store';

/** The store of a new install. It holds the study without an account, until the first account takes it over. */
export const firstStore = 'teoriproffs.db';

const shownKey = 'store';
const ownersKey = 'store.owners';

/** The name of the store whose study the app shows. */
export function shownStore(): string {
  return Storage.getItemSync(shownKey) ?? firstStore;
}

/** Remembers the store whose study the app shows, for its next start too. */
export function rememberStore(name: string): void {
  Storage.setItemSync(shownKey, name);
}

/** The address of the account that a store belongs to, by the store's name. */
type Owners = Readonly<Record<string, string>>;

async function readOwners(): Promise<Owners> {
  const stored = await SecureStore.getItemAsync(ownersKey);
  return stored === null ? {} : (JSON.parse(stored) as Owners);
}

async function writeOwners(owners: Owners): Promise<void> {
  await SecureStore.setItemAsync(ownersKey, JSON.stringify(owners));
}

/**
 * The store of the account at the address. An account that is new on the
 * phone takes over the store that shows, with what the learner has done
 * without an account (SWR-APP-097), unless it belongs to another account.
 * Then the account gets a new store.
 */
export async function storeOf(email: string): Promise<string> {
  const owners = await readOwners();
  const own = Object.keys(owners).find((name) => owners[name] === email);
  if (own !== undefined) return own;
  const shown = shownStore();
  const name =
    owners[shown] === undefined
      ? shown
      : `teoriproffs-${String(Object.keys(owners).length + 1)}.db`;
  await writeOwners({ ...owners, [name]: email });
  return name;
}

/** Lets the account keep its store after its change of address (SWR-APP-088). */
export async function followAddress(from: string, to: string): Promise<void> {
  const owners = await readOwners();
  const own = Object.keys(owners).find((name) => owners[name] === from);
  if (own !== undefined) await writeOwners({ ...owners, [own]: to });
}

/** Forgets every account's store, and returns the names of all stores, for the development build's reset. */
export async function forgetStores(): Promise<string[]> {
  const names = new Set([firstStore, shownStore(), ...Object.keys(await readOwners())]);
  await SecureStore.deleteItemAsync(ownersKey);
  return [...names];
}
