// Test answers for the sign-in in a development build without the API's
// address (D-137), so that the whole sign-in can be tried on a phone before
// the pilot's server runs. It answers the API's routes of the sign-in as the
// API does, after a short wait, and never reaches the network:
//
// - A valid address gets a code, at most 5 an hour as at the API
//   (SWR-API-011). An address that starts with "offline" gets no answer, and
//   one that starts with "many" has asked for too many codes.
// - The code 123456 signs in, 000000 has been blocked after too many wrong
//   tries, and 111111 gets no answer. Every other code is wrong or has
//   expired, which the API answers in the same way.
// - The first sign-in of an address creates its account, which the answer
//   says (SWR-API-107), and later sign-ins of the address find the account,
//   until the app starts again. No account has a chosen name, because the
//   test server keeps no answers (SWR-API-108).
//
// The session that it gives reaches no server. The app then works signed in
// without one, as it works without an account (D-116).
import type { Fetch } from '../account/client';

/** Whether the app is a development build, which uses the test server when it has no API address. */
export function inDevelopment(): boolean {
  return __DEV__;
}

let shared: Fetch | undefined;

/** The test server of this run of the app, which keeps the codes that it has sent. */
export function sharedTestServer(): { url: string; fetch: Fetch } {
  shared ??= createTestServer();
  return { url: testServerUrl, fetch: shared };
}

/** The address that stands for the test server. It names no real host. */
export const testServerUrl = 'https://test.kortklar.invalid';

/** The codes that the test server knows, by what they do. */
export const testCodes = { right: '123456', blocked: '000000', offline: '111111' } as const;

/** How long the test server takes to answer, so that the waiting shows. */
const answerTime = 800;
/** At most this many codes in an hour, as at the API. */
const codesPerHour = 5;
const hour = 60 * 60 * 1000;

/** An answer with a status and a body. */
function answer(status: number, body: unknown = {}) {
  return { status, json: () => Promise.resolve(body) };
}

/** The field of a request's JSON body, or an empty string. */
function field(body: string, name: string): string {
  const data: unknown = JSON.parse(body);
  const value: unknown = typeof data === 'object' && data !== null ? Reflect.get(data, name) : '';
  return typeof value === 'string' ? value : '';
}

/**
 * A fetch that answers as the API's sign-in. Each server keeps the times of
 * the codes that it has sent, so that a sixth code in an hour is refused, and
 * the addresses that have signed in, whose accounts then exist.
 */
export function createTestServer({
  now = Date.now,
  wait = (ms: number) =>
    new Promise<void>((resolve) => {
      setTimeout(resolve, ms);
    }),
}: { now?: () => number; wait?: (ms: number) => Promise<void> } = {}): Fetch {
  const sent = new Map<string, number[]>();
  const accounts = new Set<string>();
  return async (url, init) => {
    await wait(answerTime);
    const route = url.slice(testServerUrl.length);
    if (route === '/api/auth/email-otp/send-verification-otp') {
      const email = field(init.body, 'email');
      if (email.startsWith('offline')) throw new Error('The test server does not answer.');
      const recent = (sent.get(email) ?? []).filter((time) => now() - time < hour);
      if (email.startsWith('many') || recent.length >= codesPerHour) return answer(429);
      sent.set(email, [...recent, now()]);
      return answer(200, { success: true });
    }
    if (route === '/api/auth/sign-in/email-otp') {
      const code = field(init.body, 'otp');
      if (code === testCodes.offline) throw new Error('The test server does not answer.');
      if (code === testCodes.blocked) return answer(403);
      if (code !== testCodes.right) return answer(400);
      const email = field(init.body, 'email');
      const newAccount = !accounts.has(email);
      accounts.add(email);
      return answer(200, { token: 'test-session', newAccount, chosenName: null, user: { email } });
    }
    if (route === '/api/auth/sign-out') return answer(200, { success: true });
    return answer(404);
  };
}
