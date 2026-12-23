// The test server of a development build without the API's address (D-137,
// D-191): it answers as the API does, and never reaches the network.
import { beforeEach, describe, expect, it } from '@jest/globals';

import { clearStoredChoices } from '../test/device';

import { requestCode, signInWithCode } from './client';
import { createTestServer, premiumAccounts, testCodes, testServerUrl } from './testServer';

/** A test server that answers at once, on a clock that the test moves. */
function server(start = 0) {
  let time = start;
  const fetch = createTestServer({
    now: () => time,
    wait: () => Promise.resolve(),
  });
  return {
    fetch,
    later: (ms: number) => {
      time += ms;
    },
  };
}

beforeEach(() => {
  clearStoredChoices();
});

describe('the sign-in of the test server (D-137)', () => {
  it('sends a code to a valid address, and at most five in an hour', async () => {
    const { fetch, later } = server();
    for (let code = 1; code <= 5; code += 1) {
      expect(await requestCode(fetch, testServerUrl, 'amina@exempel.se')).toBe('sent');
    }
    expect(await requestCode(fetch, testServerUrl, 'amina@exempel.se')).toBe('too many');
    // Another address has its own codes.
    expect(await requestCode(fetch, testServerUrl, 'omar@exempel.se')).toBe('sent');

    later(60 * 60 * 1000);
    expect(await requestCode(fetch, testServerUrl, 'amina@exempel.se')).toBe('sent');
  });

  it('answers an address that starts with "many" as too many codes, and one with "offline" not at all', async () => {
    const { fetch } = server();
    expect(await requestCode(fetch, testServerUrl, 'many@exempel.se')).toBe('too many');
    expect(await requestCode(fetch, testServerUrl, 'offline@exempel.se')).toBe('offline');
  });

  it('signs in with the right code, and refuses the others as the API does', async () => {
    const { fetch } = server();
    const email = 'amina@exempel.se';
    expect(await signInWithCode(fetch, testServerUrl, email, testCodes.right)).toEqual({
      token: 'test-session:amina@exempel.se',
      newAccount: true,
      chosenName: null,
    });
    expect(await signInWithCode(fetch, testServerUrl, email, '654321')).toEqual({
      refused: 'wrong code',
    });
    expect(await signInWithCode(fetch, testServerUrl, email, testCodes.blocked)).toEqual({
      refused: 'too many attempts',
    });
    expect(await signInWithCode(fetch, testServerUrl, email, testCodes.offline)).toEqual({
      refused: 'offline',
    });
  });

  it('creates the account at the first sign-in of an address, and finds it later, also after the app starts again (SWR-API-107)', async () => {
    const isNew = async (fetch: ReturnType<typeof server>['fetch'], email: string) => {
      const result = await signInWithCode(fetch, testServerUrl, email, testCodes.right);
      return 'token' in result ? result.newAccount : undefined;
    };
    const { fetch } = server();
    expect(await isNew(fetch, 'amina@exempel.se')).toBe(true);
    expect(await isNew(fetch, 'amina@exempel.se')).toBe(false);
    expect(await isNew(fetch, 'sam@exempel.se')).toBe(true);

    const { fetch: afterStart } = server();
    expect(await isNew(afterStart, 'amina@exempel.se')).toBe(false);

    // "Nollställ appen" empties the key-value store, and then every address is new again.
    clearStoredChoices();
    expect(await isNew(server().fetch, 'amina@exempel.se')).toBe(true);
  });
});

describe('the accounts of the test server (D-191)', () => {
  const noon = new Date(2026, 11, 23, 12, 0).getTime();

  async function post(path: string, body: unknown, email?: string) {
    const { fetch } = server(noon);
    const response = await fetch(`${testServerUrl}${path}`, {
      method: 'POST',
      headers: email === undefined ? {} : { authorization: `Bearer test-session:${email}` },
      body: JSON.stringify(body),
    });
    return { status: response.status, body: await response.json() };
  }

  it('gives the three premium accounts every package of the build, and nobody else any', async () => {
    expect(premiumAccounts).toEqual(['haidar@test.se', 'saif@test.se', 'test_tp@test.se']);
    for (const email of premiumAccounts) {
      const { body } = await post('/api/sync', { events: [] }, email);
      expect(body).toMatchObject({
        entitlements: expect.arrayContaining([
          { package: 'se-b-preview', endsOn: '2027-03-23' },
          { package: 'test', endsOn: '2027-03-23' },
        ]),
      });
    }
    for (const email of ['amina@exempel.se', 'haidar@teste.se', 'xhaidar@test.se']) {
      expect((await post('/api/sync', { events: [] }, email)).body).toMatchObject({
        entitlements: [],
      });
    }
    expect((await post('/api/sync', { events: [] })).body).toMatchObject({ entitlements: [] });
  });

  it('takes the answers of a sync without keeping them', async () => {
    const { body } = await post(
      '/api/sync',
      { events: [{ id: 'event-1' }, { id: 'event-2' }] },
      'saif@test.se',
    );
    expect(body).toMatchObject({ confirmed: ['event-1', 'event-2'], events: [], settings: null });
  });

  it('sells nothing yet, and takes a report', async () => {
    expect((await post('/api/checkout-tokens', {}, 'amina@exempel.se')).status).toBe(503);
    expect((await post('/api/error-reports', {}, 'amina@exempel.se')).status).toBe(201);
  });
});
