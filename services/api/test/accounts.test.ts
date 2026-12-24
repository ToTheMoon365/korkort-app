// The account's email address: the learner's change with a code sent to the
// new address (SWR-API-015), and the business owner's move of a tester's
// account (SWR-API-016, SWR-ADM-009).
import { randomUUID } from 'node:crypto';

import { count, eq } from 'drizzle-orm';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { schema, type EntitlementView, type LogEntry } from '../src/index.ts';

import {
  adminRequest,
  invite,
  lastCode,
  requestCode,
  sessionOf,
  signedIn,
  staffSignedIn,
  testApi,
  type TestApi,
} from './harness.ts';

// 10:00 in Stockholm on 10 February 2027.
const now = new Date('2027-02-10T09:00:00Z');
let api: TestApi;

afterEach(async () => {
  vi.useRealTimers();
  await api.close();
});

function post(route: string, token: string | undefined, body: object) {
  const headers: Record<string, string> = { 'content-type': 'application/json' };
  if (token !== undefined) headers.authorization = `Bearer ${token}`;
  return api.app.request(`/api/auth${route}`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });
}

/** Asks for a code to the new address, as the app's change screen does. */
function requestChange(token: string | undefined, newEmail: string) {
  return post('/email-otp/request-email-change', token, { newEmail });
}

/** Changes the address with the code, as the app's change screen does. */
function change(token: string | undefined, newEmail: string, otp: string) {
  return post('/email-otp/change-email', token, { newEmail, otp });
}

function emailsTo(address: string) {
  return api.mailbox.filter((email) => email.to === address);
}

describe('change of email address (SWR-API-015)', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now });
  });

  it('TC-APP-068 changes the address only after the code sent to the new address, and sends a notice to the old address', async () => {
    api = await testApi();
    await invite(api, 'old@example.org');
    const token = await signedIn(api, 'old@example.org');

    // Better Auth writes the address in small letters; the app trims it.
    expect((await requestChange(token, 'New@Example.org')).status).toBe(200);
    const [codeEmail] = emailsTo('new@example.org');
    expect(codeEmail?.subject).toBe('Bekräfta din nya e-postadress i Teoriproffs');
    const code = lastCode(api, 'new@example.org');

    // A wrong code changes nothing.
    const wrong = code === '000000' ? '111111' : '000000';
    expect((await change(token, 'new@example.org', wrong)).status).toBe(400);
    expect((await sessionOf(api, token))?.user.email).toBe('old@example.org');
    expect(emailsTo('old@example.org')).toHaveLength(1);

    expect((await change(token, 'new@example.org', code)).status).toBe(200);
    // The device keeps its session, now with the new address.
    expect((await sessionOf(api, token))?.user.email).toBe('new@example.org');
    const notice = emailsTo('old@example.org').at(-1);
    expect(notice?.subject).toBe('Din e-postadress i Teoriproffs är ändrad');
    expect(notice?.text).not.toContain('new@example.org');

    // The account signs in with the new address, and no longer with the old one.
    api.mailbox.length = 0;
    await requestCode(api, 'old@example.org');
    expect(api.mailbox).toEqual([]);
    expect(await sessionOf(api, await signedIn(api, 'new@example.org'))).not.toBeNull();
  });

  it('sends no code to an address that another account has, and keeps both addresses', async () => {
    api = await testApi();
    await invite(api, 'old@example.org');
    await invite(api, 'other@example.org');
    const token = await signedIn(api, 'old@example.org');
    await signedIn(api, 'other@example.org');
    api.mailbox.length = 0;

    expect((await requestChange(token, 'other@example.org')).status).toBe(200);
    expect(api.mailbox).toEqual([]);
    expect((await change(token, 'other@example.org', '123456')).status).toBe(400);
    expect((await sessionOf(api, token))?.user.email).toBe('old@example.org');
  });

  it('needs a session', async () => {
    api = await testApi();

    expect((await requestChange(undefined, 'new@example.org')).status).toBe(401);
    expect((await change(undefined, 'new@example.org', '123456')).status).toBe(401);
    expect(api.mailbox).toEqual([]);
  });

  it('counts the codes to a new address against the limit of the address (SWR-API-010)', async () => {
    api = await testApi();
    await invite(api, 'old@example.org');
    const token = await signedIn(api, 'old@example.org');

    const statuses = [];
    for (let request = 0; request < 6; request += 1) {
      statuses.push((await requestChange(token, 'new@example.org')).status);
    }

    expect(statuses).toEqual([200, 200, 200, 200, 200, 429]);
    expect(emailsTo('new@example.org')).toHaveLength(5);
  });

  it('changes the address when the notice cannot be sent, and logs that without the address', async () => {
    const entries: LogEntry[] = [];
    api = await testApi({
      undeliverable: ['old@example.org'],
      log: (_level, entry) => entries.push(entry),
    });
    await invite(api, 'old@example.org');
    // The invitation and the sign-in code reach the address before it fails.
    const token = await signedInDespite(api, 'old@example.org');
    await requestChange(token, 'new@example.org');

    expect((await change(token, 'new@example.org', lastCode(api, 'new@example.org'))).status).toBe(
      200,
    );
    expect((await sessionOf(api, token))?.user.email).toBe('new@example.org');
    expect(entries).toContainEqual({ event: 'email-change-notice-failed' });
    expect(JSON.stringify(entries)).not.toContain('example.org');
  });
});

/**
 * Signs in at an address to which the email service refuses to send, by
 * reading the code from the store of codes instead of the mailbox.
 */
async function signedInDespite(testApi: TestApi, email: string): Promise<string> {
  const code = await testApi.auth.api.createVerificationOTP({ body: { email, type: 'sign-in' } });
  const response = await testApi.app.request('/api/auth/sign-in/email-otp', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email, otp: code }),
  });
  const { token } = (await response.json()) as { token?: string };
  if (token === undefined) throw new Error(`${email} could not sign in.`);
  return token;
}

describe('the move of an account (SWR-API-016, SWR-ADM-009)', () => {
  let owner: string;

  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ['Date'], now });
    api = await testApi();
    owner = await staffSignedIn(api, 'owner@example.org');
  });

  function move(body: object, token = owner) {
    return adminRequest(api, token, 'POST', '/accounts/move', body);
  }

  async function entitlementsOf(email: string): Promise<EntitlementView[]> {
    const response = await adminRequest(
      api,
      owner,
      'GET',
      `/entitlements?email=${encodeURIComponent(email)}`,
    );
    return ((await response.json()) as { entitlements: EntitlementView[] }).entitlements;
  }

  it('TC-API-011 moves a tester with 3 devices and 500 answers, who keeps the access and the answers, and ends every session', async () => {
    await invite(api, 'tester@example.org');
    const devices = [
      await signedIn(api, 'tester@example.org'),
      await signedIn(api, 'tester@example.org'),
      await signedIn(api, 'tester@example.org'),
    ];
    const [user] = await api.db
      .select({ id: schema.users.id })
      .from(schema.users)
      .where(eq(schema.users.email, 'tester@example.org'));
    if (user === undefined) throw new Error('The tester has no account.');
    await api.db.insert(schema.answerEvents).values(
      Array.from({ length: 500 }, (_, index) => ({
        id: randomUUID(),
        userId: user.id,
        package: 'se-b',
        questionId: `q-${String(index % 60)}`,
        questionVersion: 1,
        release: 1,
        answer: 'a',
        correct: index % 2 === 0,
        sessionId: 'practice',
        answeredAt: now.getTime() - index * 1000,
      })),
    );
    const access = await entitlementsOf('tester@example.org');
    expect(access).toHaveLength(1);

    const response = await move({ from: 'Tester@example.org', to: ' moved@example.org ' });

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      moved: { email: 'moved@example.org', endedSessions: 3 },
    });
    for (const token of devices) expect(await sessionOf(api, token)).toBeNull();
    expect(await entitlementsOf('moved@example.org')).toEqual(access);
    const [answers] = await api.db
      .select({ count: count() })
      .from(schema.answerEvents)
      .where(eq(schema.answerEvents.userId, user.id));
    expect(answers?.count).toBe(500);
    // The tester signs in with the new address, to the same account.
    const session = await sessionOf(api, await signedIn(api, 'moved@example.org'));
    expect(session?.user.email).toBe('moved@example.org');
  });

  it('refuses an unknown account, an address in use, the same address and a non-address', async () => {
    await invite(api, 'tester@example.org');
    await signedIn(api, 'tester@example.org');

    expect((await move({ from: 'nobody@example.org', to: 'new@example.org' })).status).toBe(404);
    expect((await move({ from: 'tester@example.org', to: 'owner@example.org' })).status).toBe(409);
    expect((await move({ from: 'tester@example.org', to: 'tester@example.org' })).status).toBe(400);
    expect((await move({ from: 'tester@example.org', to: 'not an address' })).status).toBe(400);
    expect((await entitlementsOf('tester@example.org')).length).toBe(1);
  });

  it('is only for staff', async () => {
    await invite(api, 'tester@example.org');
    const tester = await signedIn(api, 'tester@example.org');

    const response = await move({ from: 'tester@example.org', to: 'new@example.org' }, tester);

    expect(response.status).toBe(403);
    expect((await sessionOf(api, tester))?.user.email).toBe('tester@example.org');
  });
});
