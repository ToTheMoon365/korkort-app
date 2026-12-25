// The test server of a development build without the API's address (D-137,
// D-191), so that the sign-in, the accounts and the locks can be tried on a
// phone before the pilot's server runs. It answers the API's routes as the
// API does, after a short wait, and never reaches the network:
//
// - A valid address gets a code, at most 5 an hour as at the API
//   (SWR-API-011). An address that starts with "offline" gets no answer, and
//   one that starts with "many" has asked for too many codes.
// - The code 123456 signs in, 000000 has been blocked after too many wrong
//   tries, and 111111 gets no answer. Every other code is wrong or has
//   expired, which the API answers in the same way.
// - The first sign-in of an address creates its account, which the answer
//   says (SWR-API-107), so that the app gets to know the new learner. Later
//   sign-ins find the account, until the reset in the settings. No account
//   has a chosen name, because the server keeps nothing of the learner's
//   (SWR-API-108).
// - Three accounts have access to every package of the build.
//   Every other account studies the free version.
// - It sells the access periods without money (SWR-APP-315), and keeps what
//   each account has bought until the reset (testAccounts.ts). The learner
//   chooses how a purchase ends, since no store shows its own sheet here. One
//   that waits is approved after a while, and its access then comes with the
//   sync, as its receipt does.
// - It takes the learner's answers and reports without keeping them.
// - Nothing of a tester's reaches it while the tester has put the app without
//   a connection (SWR-APP-349).
import { accessPeriods } from '@teoriproffs/core';
import Storage from 'expo-sqlite/kv-store';

import type { Fetch } from '../account/client';

import { changes } from './changes';
import { entitlementsOf, purchasesOf, sellTo, testerAccount } from './testAccounts';

let shared: Fetch | undefined;

/** The test server of this run of the app, which keeps the codes that it has sent. */
export function sharedTestServer(): { url: string; fetch: Fetch } {
  shared ??= createTestServer();
  return { url: testServerUrl, fetch: shared };
}

/** The address that stands for the test server. It names no real host. */
export const testServerUrl = 'https://test.teoriproffs.invalid';

/** The route that sells without money. The API has none like it. */
export const testPurchaseRoute = '/api/test-purchases';

/** The codes that the test server knows, by what they do. */
export const testCodes = { right: '123456', blocked: '000000', offline: '111111' } as const;

/** How long the test server takes to answer, so that the waiting shows. */
const answerTime = 800;
/** At most this many codes in an hour, as at the API. */
const codesPerHour = 5;
const hour = 60 * 60 * 1000;

/** The addresses that have signed in on this phone, in the key-value store, which the reset empties. */
const accountsKey = 'testServer.accounts';

function knownAccounts(): string[] {
  return JSON.parse(Storage.getItemSync(accountsKey) ?? '[]') as string[];
}

/** Forgets that the account has signed in, so that its next sign-in creates it again (SWR-APP-339). */
export function forgetAccount(email: string): void {
  const others = knownAccounts().filter((known) => known !== email);
  Storage.setItemSync(accountsKey, JSON.stringify(others));
}

/** An answer with a status and a body. */
function answer(status: number, body: unknown = {}) {
  return { status, json: () => Promise.resolve(body) };
}

/** The value of a request's JSON body under the name. */
function valueOf(body: string, name: string): unknown {
  const data: unknown = JSON.parse(body);
  return typeof data === 'object' && data !== null ? Reflect.get(data, name) : undefined;
}

/** The text of a request's JSON body under the name, or an empty string. */
function field(body: string, name: string): string {
  const value = valueOf(body, name);
  return typeof value === 'string' ? value : '';
}

/** The session of the account. Its token names the address, because the server keeps no sessions. */
const sessionPrefix = 'test-session:';
const tokenOf = (email: string): string => `${sessionPrefix}${email}`;

/** The address of the session's account, or undefined without a session. */
function accountOf(authorization: string | undefined): string | undefined {
  const bearer = `Bearer ${sessionPrefix}`;
  return authorization?.startsWith(bearer) === true
    ? authorization.slice(bearer.length)
    : undefined;
}

/**
 * Fails as a phone without a connection while a tester has put the app
 * without one (SWR-APP-349). Without a session there is nothing of the
 * tester's to keep from the server, so they can still sign in again.
 */
function unlessOffline(authorization: string | undefined): void {
  if (changes.get().offline === true && accountOf(authorization) === testerAccount) {
    throw new TypeError('Network request failed');
  }
}

/** What the account of the session has: its access to the packages of the build, with the last day, and its purchases. */
function hasNow(authorization: string | undefined, now: number) {
  const email = accountOf(authorization);
  if (email === undefined) return { entitlements: [], purchases: [] };
  return { entitlements: entitlementsOf(email, now), purchases: purchasesOf(email, now) };
}

/** Sells an access period without money, with the end that the learner chose for the purchase. */
function sell(authorization: string | undefined, body: string, now: number) {
  const email = accountOf(authorization);
  if (email === undefined) return answer(401);
  const months = accessPeriods.find((period) => period === valueOf(body, 'months'));
  // No purchase starts without the consent to immediate access (SWR-APP-105).
  if (months === undefined || valueOf(body, 'immediateAccess') !== true) return answer(400);
  const outcome = field(body, 'outcome');
  if (outcome === 'offline') throw new Error('The test server does not answer.');
  if (outcome === 'declined') return answer(402);
  const ends = outcome === 'waits' ? 'waits' : 'paid';
  sellTo(email, months, { now, ends });
  return answer(ends === 'waits' ? 202 : 201);
}

/**
 * A fetch that answers as the API. Each server keeps the times of the codes
 * that it has sent, so that a sixth code in an hour is refused.
 */
export function createTestServer({
  now = () => Date.now(),
  wait = (ms: number) =>
    new Promise<void>((resolve) => {
      setTimeout(resolve, ms);
    }),
}: { now?: () => number; wait?: (ms: number) => Promise<void> } = {}): Fetch {
  const sent = new Map<string, number[]>();

  /** Sends a code to the address, as the API does for the sign-in and for a change of address. */
  function sendCode(email: string) {
    if (email.startsWith('offline')) throw new Error('The test server does not answer.');
    const recent = (sent.get(email) ?? []).filter((time) => now() - time < hour);
    if (email.startsWith('many') || recent.length >= codesPerHour) return answer(429);
    sent.set(email, [...recent, now()]);
    return answer(200, { success: true });
  }

  /** The refusal of a code that does not hold, or undefined for the right one. */
  function refusalOf(code: string) {
    if (code === testCodes.offline) throw new Error('The test server does not answer.');
    if (code === testCodes.blocked) return answer(403);
    return code === testCodes.right ? undefined : answer(400);
  }

  return async (url, { body, headers }) => {
    unlessOffline(headers.authorization);
    await wait(answerTime);
    unlessOffline(headers.authorization);
    switch (url.slice(testServerUrl.length)) {
      case '/api/auth/email-otp/send-verification-otp':
        return sendCode(field(body, 'email'));
      case '/api/auth/email-otp/request-email-change':
        return sendCode(field(body, 'newEmail'));
      case '/api/auth/email-otp/change-email':
        return refusalOf(field(body, 'otp')) ?? answer(200, { success: true });
      case '/api/auth/sign-in/email-otp': {
        const refusal = refusalOf(field(body, 'otp'));
        if (refusal !== undefined) return refusal;
        const email = field(body, 'email');
        const known = knownAccounts();
        const newAccount = !known.includes(email);
        if (newAccount) Storage.setItemSync(accountsKey, JSON.stringify([...known, email]));
        return answer(200, {
          token: tokenOf(email),
          newAccount,
          chosenName: null,
          user: { email },
        });
      }
      case '/api/auth/sign-out':
        return answer(200, { success: true });
      case '/api/sync': {
        const events = valueOf(body, 'events');
        const confirmed = Array.isArray(events)
          ? events.map((event) => (event as { id: string }).id)
          : [];
        return answer(200, {
          cursor: 0,
          confirmed,
          events: [],
          settings: null,
          ...hasNow(headers.authorization, now()),
        });
      }
      case testPurchaseRoute:
        return sell(headers.authorization, body, now());
      default:
        // The reports, such as of an error in a question.
        return answer(201);
    }
  };
}
