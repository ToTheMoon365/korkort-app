// The account whose data the store on the device holds. The answers on a
// device go only to that account, never to another learner's account. Its
// address stays in secure storage, like the session (PD-001).
import * as SecureStore from 'expo-secure-store';

const ownerKey = 'sync.account';

/** Whether the store may sync with the account at the address: the store holds no other account's data. */
export async function mayUse(email: string): Promise<boolean> {
  const owner = await SecureStore.getItemAsync(ownerKey);
  return owner === null || owner === email;
}

/**
 * Makes the account at the address the owner of a store that has none yet,
 * once a sync has completed. An owner that is already recorded stays, also
 * when its address changed while that sync ran (followAddress).
 */
export async function markOwner(email: string): Promise<void> {
  if ((await SecureStore.getItemAsync(ownerKey)) === null) {
    await SecureStore.setItemAsync(ownerKey, email);
  }
}

/** Lets the owner keep the store after the account's change of address (SWR-APP-088). */
export async function followAddress(from: string, to: string): Promise<void> {
  if ((await SecureStore.getItemAsync(ownerKey)) === from) {
    await SecureStore.setItemAsync(ownerKey, to);
  }
}

/** Forgets the account that the device's answers belong to, for the development build's reset. */
export async function forgetOwner(): Promise<void> {
  await SecureStore.deleteItemAsync(ownerKey);
}
