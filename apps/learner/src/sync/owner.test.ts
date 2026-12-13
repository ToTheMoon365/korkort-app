// The account that owns the store on the device: the answers go only to it,
// and the ownership follows the account's change of address (SWR-APP-088).
import { beforeEach, describe, expect, it } from '@jest/globals';

import { clearStoredChoices, secureItems } from '../test/device';

import { followAddress, markOwner, mayUse } from './owner';

beforeEach(() => {
  clearStoredChoices();
});

describe('the owner of the store', () => {
  it('lets any account use a store without an owner, and then only the first to sync', async () => {
    expect(await mayUse('a@example.org')).toBe(true);
    await markOwner('a@example.org');
    expect(await mayUse('a@example.org')).toBe(true);
    expect(await mayUse('b@example.org')).toBe(false);
  });

  it('follows the owner to its new address, and only the owner', async () => {
    await markOwner('old@example.org');
    await followAddress('other@example.org', 'new@example.org');
    expect(secureItems().get('sync.account')).toBe('old@example.org');
    await followAddress('old@example.org', 'new@example.org');
    expect(await mayUse('new@example.org')).toBe(true);
    expect(await mayUse('old@example.org')).toBe(false);
  });

  it('keeps the new address when a sync that started under the old one completes later', async () => {
    secureItems().set('sync.account', 'old@example.org');
    await followAddress('old@example.org', 'new@example.org');
    await markOwner('old@example.org');
    expect(secureItems().get('sync.account')).toBe('new@example.org');
  });
});
