// The stores of the accounts on the phone (D-192): each account that signs in
// has its own, and none mixes with another's.
import { beforeEach, describe, expect, it } from '@jest/globals';

import { clearStoredChoices, secureItems } from '../test/device';

import { learnerStorage } from './learnerStorage';
import {
  firstStore,
  followAddress,
  forgetStores,
  rememberStore,
  shownStore,
  storeOf,
} from './stores';

beforeEach(() => {
  clearStoredChoices();
});

/** Signs in as the account, whose store then shows. */
async function signIn(email: string) {
  const name = await storeOf(email);
  rememberStore(name);
  return name;
}

describe('TC-APP-218: each account has its own study on the phone', () => {
  it('lets the first account take over what the learner did without an account', async () => {
    expect(shownStore()).toBe(firstStore);
    expect(await signIn('amina@exempel.se')).toBe(firstStore);
  });

  it('gives every later account a store of its own, and finds each again', async () => {
    const amina = await signIn('amina@exempel.se');
    const omar = await signIn('omar@exempel.se');
    const sam = await signIn('sam@exempel.se');
    expect(new Set([amina, omar, sam]).size).toBe(3);

    expect(await signIn('amina@exempel.se')).toBe(amina);
    expect(await signIn('sam@exempel.se')).toBe(sam);
    expect(await signIn('omar@exempel.se')).toBe(omar);
  });

  it("keeps each learner's small choices apart", async () => {
    learnerStorage.setItemSync('name', 'Amina');
    await signIn('amina@exempel.se');
    expect(learnerStorage.getItemSync('name')).toBe('Amina');

    await signIn('omar@exempel.se');
    expect(learnerStorage.getItemSync('name')).toBeNull();
    learnerStorage.setItemSync('name', 'Omar');

    await signIn('amina@exempel.se');
    expect(learnerStorage.getItemSync('name')).toBe('Amina');
    learnerStorage.removeItemSync('name');

    await signIn('omar@exempel.se');
    expect(learnerStorage.getItemSync('name')).toBe('Omar');
  });

  it('follows the account to its new address (SWR-APP-088)', async () => {
    const amina = await signIn('amina@exempel.se');
    await signIn('omar@exempel.se');
    await followAddress('amina@exempel.se', 'amina@ny.se');
    expect(await storeOf('amina@ny.se')).toBe(amina);
    expect(await storeOf('amina@exempel.se')).not.toBe(amina);
  });

  it('keeps the addresses in secure storage alone, and forgets them at the reset', async () => {
    await signIn('amina@exempel.se');
    const omar = await signIn('omar@exempel.se');
    expect([...secureItems().values()].join()).toContain('amina@exempel.se');

    expect(await forgetStores()).toEqual([firstStore, omar]);
    expect([...secureItems().values()].join()).not.toContain('exempel.se');
  });
});
