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

/**
 * The owner of a store that belongs to no account, once a tester has jumped
 * in a development build (SWR-APP-339): the one that shows waits for the next
 * account, and the app deletes the others at its next start.
 */
const nobody = '';

async function readOwners(): Promise<Owners> {
  const stored = await SecureStore.getItemAsync(ownersKey);
  return stored === null ? {} : (JSON.parse(stored) as Owners);
}

async function writeOwners(owners: Owners): Promise<void> {
  await SecureStore.setItemAsync(ownersKey, JSON.stringify(owners));
}

/** The first name that no store has. */
function newName(owners: Owners): string {
  const taken = new Set([firstStore, shownStore(), ...Object.keys(owners)]);
  let number = 2;
  while (taken.has(nameOf(number))) number += 1;
  return nameOf(number);
}

const nameOf = (number: number) => `teoriproffs-${String(number)}.db`;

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
  const name = (owners[shown] ?? nobody) === nobody ? shown : newName(owners);
  await writeOwners({ ...owners, [name]: email });
  return name;
}

/** Lets the account keep its store after its change of address (SWR-APP-088). */
export async function followAddress(from: string, to: string): Promise<void> {
  const owners = await readOwners();
  const own = Object.keys(owners).find((name) => owners[name] === from);
  if (own !== undefined) await writeOwners({ ...owners, [own]: to });
}

/**
 * The name of a new store in the place of the account's own, for the jumps of
 * a tester in a development build (SWR-APP-339). It belongs to the account at
 * `owner`, or without one to the next account that signs in, as on a new
 * phone. The replaced store stays until the next start of the app, because
 * the pages may still read it.
 */
export async function replaceStoreOf(email: string, owner = nobody): Promise<string> {
  const owners = await readOwners();
  const name = newName(owners);
  const others = Object.entries(owners).map(([store, whose]) => [
    store,
    whose === email ? nobody : whose,
  ]);
  await writeOwners(Object.fromEntries([...others, [name, owner]]) as Owners);
  return name;
}

/** The stores that belong to no account and do not show, such as those that jumps have replaced. */
export async function storesOfNobody(): Promise<string[]> {
  const shown = shownStore();
  return Object.entries(await readOwners())
    .filter(([name, owner]) => owner === nobody && name !== shown)
    .map(([name]) => name);
}

/** Forgets the stores with the names, whose files the app has deleted. */
export async function forgetOwnersOf(names: readonly string[]): Promise<void> {
  const left = Object.entries(await readOwners()).filter(([name]) => !names.includes(name));
  await writeOwners(Object.fromEntries(left));
}

/** Forgets every account's store, and returns the names of all stores, for the development build's reset. */
export async function forgetStores(): Promise<string[]> {
  const names = new Set([firstStore, shownStore(), ...Object.keys(await readOwners())]);
  await SecureStore.deleteItemAsync(ownersKey);
  return [...names];
}
