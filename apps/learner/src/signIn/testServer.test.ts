// The test server of the sign-in in a development build without the API's
// address (D-137): it answers as the API's sign-in routes do, and never
// reaches the network.
import { describe, expect, it } from '@jest/globals';

import { requestCode, signInWithCode } from '../account/client';

import { createTestServer, testCodes, testServerUrl } from './testServer';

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

describe('the test server of the sign-in (D-137)', () => {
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
      token: 'test-session',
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

  it('creates the account at the first sign-in of an address, and finds it later (SWR-API-107)', async () => {
    const { fetch } = server();
    expect(await signInWithCode(fetch, testServerUrl, 'amina@exempel.se', testCodes.right)).toEqual(
      {
        token: 'test-session',
        newAccount: true,
        chosenName: null,
      },
    );
    expect(await signInWithCode(fetch, testServerUrl, 'amina@exempel.se', testCodes.right)).toEqual(
      {
        token: 'test-session',
        newAccount: false,
        chosenName: null,
      },
    );
    expect(await signInWithCode(fetch, testServerUrl, 'sam@exempel.se', testCodes.right)).toEqual({
      token: 'test-session',
      newAccount: true,
      chosenName: null,
    });
  });

  it('signs out, and knows no other route', async () => {
    const { fetch } = server();
    const init = { method: 'POST' as const, headers: {}, body: '{}' };
    expect((await fetch(`${testServerUrl}/api/auth/sign-out`, init)).status).toBe(200);
    expect((await fetch(`${testServerUrl}/api/sync`, init)).status).toBe(404);
  });

  it('waits a while before it answers, so that the waiting shows', async () => {
    const waits: number[] = [];
    const fetch = createTestServer({
      wait: (ms) => {
        waits.push(ms);
        return Promise.resolve();
      },
    });
    await requestCode(fetch, testServerUrl, 'amina@exempel.se');
    expect(waits).toEqual([800]);
  });
});
