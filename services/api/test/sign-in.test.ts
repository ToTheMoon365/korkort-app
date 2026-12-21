import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { addStaff, schema } from '../src/index.ts';

import { invite, lastCode, requestCode, signIn, testApi, type TestApi } from './harness.ts';

const start = new Date('2027-01-11T08:00:00Z');
const second = 1000;
const minute = 60 * second;

/** The time the given number of milliseconds after the start. */
function at(offset: number): number {
  return start.getTime() + offset;
}
const email = 'tester@example.org';
let api: TestApi;

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'], now: start });
  api = await testApi();
  await invite(api, email);
});

afterEach(async () => {
  vi.useRealTimers();
  await api.close();
});

/** A code of six digits that is not the right one. */
function wrongCode(right: string): string {
  return right === '000000' ? '111111' : '000000';
}

// The tests state the values of the requirements themselves, so that a wrong
// value in the code cannot change the test along with it.
describe('sign-in codes (SWR-API-009, SWR-API-010, SWR-API-011)', () => {
  it('sends a code of 6 digits that signs in once', async () => {
    expect((await requestCode(api, email)).status).toBe(200);
    const code = lastCode(api, email);
    expect(code).toMatch(/^\d{6}$/);
    expect(api.mailbox.at(-1)?.text).toContain('10 minuter');
    // The email service keeps subjects, so the code must not be in one.
    expect(api.mailbox.at(-1)?.subject).not.toMatch(/\d/);

    expect((await signIn(api, email, code)).status).toBe(200);
    expect((await signIn(api, email, code)).status).toBe(400);
  });

  it('TC-API-008 refuses a late code and a code after 5 wrong attempts, and sends no sixth code within an hour', async () => {
    // A code works for 10 minutes and no longer.
    await requestCode(api, email);
    vi.setSystemTime(at(9 * minute + 59 * second));
    expect((await signIn(api, email, lastCode(api, email))).status).toBe(200);
    await requestCode(api, email);
    const late = lastCode(api, email);
    vi.setSystemTime(at(20 * minute));
    const lateAnswer = await signIn(api, email, late);
    expect(lateAnswer.status).toBe(400);
    expect(await lateAnswer.json()).toMatchObject({ code: 'OTP_EXPIRED' });

    // The right code works after 4 wrong attempts, but not after 5.
    await requestCode(api, email);
    const afterFour = lastCode(api, email);
    for (let attempt = 1; attempt <= 4; attempt += 1) {
      expect((await signIn(api, email, wrongCode(afterFour))).status).toBe(400);
    }
    expect((await signIn(api, email, afterFour)).status).toBe(200);
    await requestCode(api, email);
    const afterFive = lastCode(api, email);
    for (let attempt = 1; attempt <= 5; attempt += 1) {
      expect((await signIn(api, email, wrongCode(afterFive))).status).toBe(400);
    }
    const refused = await signIn(api, email, afterFive);
    expect(refused.status).toBe(403);
    expect(await refused.json()).toMatchObject({ code: 'TOO_MANY_ATTEMPTS' });

    // The fifth request in the hour sends a code, the sixth sends none, and
    // the fifth code still works.
    await requestCode(api, email);
    expect(api.mailbox).toHaveLength(5);
    const fifth = lastCode(api, email);
    expect((await requestCode(api, email)).status).toBe(429);
    expect(api.mailbox).toHaveLength(5);
    expect((await signIn(api, email, fifth)).status).toBe(200);

    // An hour after the first request, the address gets a code again.
    vi.setSystemTime(at(61 * minute));
    expect((await requestCode(api, email)).status).toBe(200);
    expect(api.mailbox).toHaveLength(6);
  });

  it('sends no code to an address without an account or invitation, and answers the same', async () => {
    const answer = await requestCode(api, 'stranger@example.org');
    expect(answer.status).toBe(200);
    expect(await answer.json()).toEqual({ success: true });
    expect(api.mailbox).toEqual([]);
  });

  it('counts the limit per address, whatever the letter case', async () => {
    for (let request = 0; request < 5; request += 1) await requestCode(api, email);
    expect((await requestCode(api, email.toUpperCase())).status).toBe(429);
    await invite(api, 'other@example.org');
    expect((await requestCode(api, 'other@example.org')).status).toBe(200);
  });
});

describe('the answer to a right code (SWR-API-107, SWR-API-108)', () => {
  /** Signs in with a new code and returns the answer. */
  async function answerToRightCode(): Promise<Record<string, unknown>> {
    await requestCode(api, email);
    const response = await signIn(api, email, lastCode(api, email));
    expect(response.status).toBe(200);
    return (await response.json()) as Record<string, unknown>;
  }

  it('TC-API-063 says whether the code created the account, and gives the chosen name', async () => {
    const first = await answerToRightCode();
    expect(first).toMatchObject({ newAccount: true, chosenName: null });
    expect(typeof first.token).toBe('string');

    vi.setSystemTime(at(minute));
    const second = await answerToRightCode();
    expect(second).toMatchObject({ newAccount: false, chosenName: null });

    const sync = await api.app.request('/api/sync', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${String(second.token)}`,
      },
      body: JSON.stringify({
        cursor: null,
        profile: { values: { name: 'Amina' }, changedAt: at(minute) },
      }),
    });
    expect(sync.status).toBe(200);

    vi.setSystemTime(at(2 * minute));
    expect(await answerToRightCode()).toMatchObject({ newAccount: false, chosenName: 'Amina' });
  });

  it('does not count a staff account, which the API adds without a code, as created by its first code', async () => {
    await addStaff(api.db, 'owner@example.org', new Date());
    await requestCode(api, 'owner@example.org');
    const response = await signIn(api, 'owner@example.org', lastCode(api, 'owner@example.org'));
    expect(await response.json()).toMatchObject({ newAccount: false });
  });

  it('keeps no name or picture address that the request to a new account brings (G-2)', async () => {
    await requestCode(api, email);
    const response = await signIn(api, email, lastCode(api, email));
    expect(response.status).toBe(200);
    await invite(api, 'other@example.org');
    await requestCode(api, 'other@example.org');
    const other = await api.app.request('/api/auth/sign-in/email-otp', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        email: 'other@example.org',
        otp: lastCode(api, 'other@example.org'),
        name: 'Someone',
        image: 'https://example.org/photo.jpg',
      }),
    });
    expect(other.status).toBe(200);
    expect(await other.json()).toMatchObject({ newAccount: true, chosenName: null });
    const accounts = await api.db
      .select({ name: schema.users.name, image: schema.users.image })
      .from(schema.users);
    expect(accounts).toEqual([
      { name: '', image: null },
      { name: '', image: null },
    ]);
  });

  it('keeps the answer to a wrong code', async () => {
    await requestCode(api, email);
    const response = await signIn(api, email, wrongCode(lastCode(api, email)));
    expect(response.status).toBe(400);
    expect(await response.json()).not.toHaveProperty('newAccount');
  });
});
