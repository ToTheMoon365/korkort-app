// The test server of a development build without the API's address (D-137,
// D-191): it answers as the API does, and never reaches the network.
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';

import { changeEmail, requestCode, requestEmailChange, signInWithCode } from '../account/client';
import { clearStoredChoices } from '../test/device';

import { accountsWithAccess, isTester } from './testAccounts';
import { createTestServer, testCodes, testPurchaseRoute, testServerUrl } from './testServer';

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

/** A day on which the phone and the server have the same time, since the 90 days of an account count from the phone's. */
const noon = new Date(2026, 11, 23, 12, 0).getTime();

beforeEach(() => {
  jest.useFakeTimers({ now: noon });
  clearStoredChoices();
});

afterEach(() => {
  jest.useRealTimers();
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
  async function post(path: string, body: unknown, email?: string) {
    const { fetch } = server(noon);
    const response = await fetch(`${testServerUrl}${path}`, {
      method: 'POST',
      headers: email === undefined ? {} : { authorization: `Bearer test-session:${email}` },
      body: JSON.stringify(body),
    });
    return { status: response.status, body: await response.json() };
  }

  it('gives three accounts every package of the build, and nobody else any', async () => {
    expect(accountsWithAccess).toEqual(['haidar@test.se', 'saif@test.se', 'test_tp@test.se']);
    for (const email of accountsWithAccess) {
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

  it('takes a report', async () => {
    expect((await post('/api/error-reports', {}, 'amina@exempel.se')).status).toBe(201);
  });
});

describe('the purchases of the test server (SWR-APP-315)', () => {
  /** The account of an address on a server whose clock the test moves. */
  function account(email: string | undefined, { fetch }: ReturnType<typeof server>) {
    const headers: Record<string, string> =
      email === undefined ? {} : { authorization: `Bearer test-session:${email}` };
    const post = (path: string, body: unknown) =>
      fetch(`${testServerUrl}${path}`, { method: 'POST', headers, body: JSON.stringify(body) });
    return {
      /** Buys an access period to the test package, with the consent unless the test says otherwise. */
      buy: async (months: number, outcome: string, more: object = { immediateAccess: true }) =>
        (await post(testPurchaseRoute, { package: 'test', months, outcome, ...more })).status,
      /** The last day of the access to the test package, or undefined without access. */
      lastDay: async () => {
        const { entitlements } = (await (await post('/api/sync', { events: [] })).json()) as {
          entitlements: { package: string; endsOn: string }[];
        };
        return entitlements.find((entitlement) => entitlement.package === 'test')?.endsOn;
      },
      /** Every purchase of the account, as the sync gives them. */
      purchases: async () => {
        const { purchases } = (await (await post('/api/sync', { events: [] })).json()) as {
          purchases: unknown[];
        };
        return purchases;
      },
    };
  }

  it('sells each access period from today, and more time from the last day that the account has', async () => {
    const elin = account('elin@exempel.se', server(noon));
    expect(await elin.lastDay()).toBeUndefined();
    expect(await elin.buy(1, 'paid')).toBe(201);
    expect(await elin.lastDay()).toBe('2027-01-23');
    expect(await elin.buy(3, 'paid')).toBe(201);
    expect(await elin.lastDay()).toBe('2027-04-23');
    expect(await elin.buy(12, 'paid')).toBe(201);
    expect(await elin.lastDay()).toBe('2028-04-23');
  });

  it('counts from today again when the access has ended', async () => {
    const running = server(noon);
    const elin = account('elin@exempel.se', running);
    await elin.buy(1, 'paid');
    // The last day itself still counts.
    running.later(31 * 24 * 60 * 60 * 1000);
    expect(await elin.lastDay()).toBe('2027-01-23');
    running.later(24 * 60 * 60 * 1000);
    expect(await elin.lastDay()).toBeUndefined();
    await elin.buy(1, 'paid');
    expect(await elin.lastDay()).toBe('2027-02-24');
  });

  it('adds time after the 90 days of an account with access', async () => {
    const saif = account('saif@test.se', server(noon));
    expect(await saif.lastDay()).toBe('2027-03-23');
    await saif.buy(1, 'paid');
    expect(await saif.lastDay()).toBe('2027-04-23');
  });

  it('gives no access for a purchase that is declined or gets no answer', async () => {
    const elin = account('elin@exempel.se', server(noon));
    expect(await elin.buy(3, 'declined')).toBe(402);
    await expect(elin.buy(3, 'offline')).rejects.toThrow();
    expect(await elin.lastDay()).toBeUndefined();
  });

  it('sells nothing without a session, the consent or a known access period', async () => {
    const running = server(noon);
    expect(await account(undefined, running).buy(3, 'paid')).toBe(401);
    const elin = account('elin@exempel.se', running);
    expect(await elin.buy(3, 'paid', {})).toBe(400);
    expect(await elin.buy(3, 'paid', { immediateAccess: false })).toBe(400);
    expect(await elin.buy(6, 'paid')).toBe(400);
    expect(await elin.lastDay()).toBeUndefined();
  });

  it('approves a purchase that waits after 20 seconds, also when the app has started again', async () => {
    const elin = account('elin@exempel.se', server(noon));
    expect(await elin.buy(3, 'waits')).toBe(202);
    expect(await elin.lastDay()).toBeUndefined();
    expect(await account('elin@exempel.se', server(noon + 19_999)).lastDay()).toBeUndefined();
    expect(await account('elin@exempel.se', server(noon + 20_000)).lastDay()).toBe('2027-03-23');
  });

  it('gives every purchase with the sync, the latest first, as the API does', async () => {
    const running = server(noon);
    const elin = account('elin@exempel.se', running);
    expect(await elin.purchases()).toEqual([]);
    await elin.buy(1, 'paid');
    running.later(60_000);
    await elin.buy(3, 'waits');
    const month = {
      id: 'TEST 0001',
      number: 'TEST 0001',
      soldBy: 'Testservern',
      packages: ['se-b-preview', 'test'],
      months: 1,
      endsOn: '2027-01-23',
      amount: 19_900,
      vat: 3_980,
      currency: 'SEK',
      status: 'paid',
      orderedAt: noon,
      paidAt: noon,
      test: true,
    };
    const waits = {
      ...month,
      id: 'TEST 0002',
      number: 'TEST 0002',
      months: 3,
      endsOn: null,
      amount: 34_900,
      vat: 6_980,
      status: 'waiting',
      orderedAt: noon + 60_000,
      paidAt: null,
    };
    expect(await elin.purchases()).toEqual([waits, month]);
    running.later(20_000);
    expect(await elin.purchases()).toEqual([
      { ...waits, status: 'paid', endsOn: '2027-04-23', paidAt: noon + 80_000 },
      month,
    ]);
  });

  it('keeps what each account has bought apart, until the reset', async () => {
    const running = server(noon);
    await account('elin@exempel.se', running).buy(12, 'paid');
    expect(await account('noah@exempel.se', running).lastDay()).toBeUndefined();
    expect(await account('elin@exempel.se', server(noon)).lastDay()).toBe('2027-12-23');
    clearStoredChoices();
    expect(await account('elin@exempel.se', server(noon)).lastDay()).toBeUndefined();
  });
});

describe('a change of address at the test server (SWR-API-015)', () => {
  /** The tester signs in with their own address, and changes it to another one with the code. */
  async function moved(to: string) {
    const { fetch } = server(noon);
    const signIn = (email: string) => signInWithCode(fetch, testServerUrl, email, testCodes.right);
    const session = await signIn('haidar@test.se');
    if (!('token' in session)) throw new Error('The test server did not sign the tester in.');
    const { token } = session;
    const post = async (path: string, body: unknown, as = token) => {
      const response = await fetch(`${testServerUrl}${path}`, {
        method: 'POST',
        headers: { authorization: `Bearer ${as}` },
        body: JSON.stringify(body),
      });
      return (await response.json()) as {
        entitlements: { endsOn: string }[];
        purchases: { number: string }[];
      };
    };
    await post(testPurchaseRoute, { months: 1, immediateAccess: true, outcome: 'paid' });
    expect(await requestEmailChange(fetch, testServerUrl, token, to)).toBe('sent');
    const change = (code: string) => changeEmail(fetch, testServerUrl, token, to, code);
    /** The last day and the purchases of the session's account. */
    const has = async (as?: string) => {
      const { entitlements, purchases } = await post('/api/sync', { events: [] }, as);
      return [entitlements[0]?.endsOn, purchases.map(({ number }) => number)];
    };
    return { change, has, signIn };
  }

  it('keeps all that the account has, also after the next sign-in, and leaves the old address free', async () => {
    const { change, has, signIn } = await moved('elin@exempel.se');
    expect(await change('654321')).toBe('wrong code');
    expect(isTester('elin@exempel.se')).toBe(false);

    expect(await change(testCodes.right)).toBe('changed');
    const all = ['2027-04-23', ['TEST 0001']];
    expect(await has()).toEqual(all);
    expect(isTester('elin@exempel.se')).toBe(true);

    const again = await signIn('elin@exempel.se');
    expect(again).toMatchObject({ newAccount: false });
    expect(await has('token' in again ? again.token : '')).toEqual(all);
    // Another account at the old address starts as that address does.
    const other = await signIn('haidar@test.se');
    expect(other).toMatchObject({ newAccount: true });
    expect(await has('token' in other ? other.token : '')).toEqual(['2027-03-23', []]);
  });

  it('moves no account to the address of another', async () => {
    await signInWithCode(server().fetch, testServerUrl, 'saif@test.se', testCodes.right);
    const { change } = await moved('saif@test.se');
    expect(await change(testCodes.right)).toBe('wrong code');
    expect(isTester('saif@test.se')).toBe(false);
  });
});
