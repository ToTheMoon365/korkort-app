import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { schema } from '../src/index.ts';
import {
  invite,
  lastCode,
  requestCode,
  sessionOf,
  signIn,
  signedIn,
  testApi,
  type TestApi,
} from './harness.ts';

const start = new Date('2027-01-11T08:00:00Z');
const minute = 60 * 1000;
const hour = 60 * minute;
const day = 24 * hour;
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

describe('device sessions (SWR-API-014)', () => {
  it('TC-API-010 keeps a session that rests for 89 days, and ends one that rests for 91', async () => {
    const first = await signedIn(api, email);
    expect((await sessionOf(api, first))?.user.email).toBe(email);

    vi.setSystemTime(start.getTime() + 89 * day);
    expect((await sessionOf(api, first))?.user.email).toBe(email);

    const second = await signedIn(api, email);
    vi.setSystemTime(start.getTime() + (89 + 91) * day);
    expect(await sessionOf(api, second)).toBeNull();
  });

  it('ends a session exactly 90 days after its last request', async () => {
    const token = await signedIn(api, email);
    const lastRequest = start.getTime() + 12 * hour;
    vi.setSystemTime(lastRequest);
    expect(await sessionOf(api, token)).not.toBeNull();
    vi.setSystemTime(lastRequest + 90 * day - minute);
    expect(await sessionOf(api, token)).not.toBeNull();
    vi.setSystemTime(lastRequest + 2 * 90 * day);
    expect(await sessionOf(api, token)).toBeNull();
  });

  it('ends a session 90 days after its last request, not later', async () => {
    const token = await signedIn(api, email);
    const lastRequest = start.getTime() + 12 * hour;
    vi.setSystemTime(lastRequest);
    expect(await sessionOf(api, token)).not.toBeNull();
    vi.setSystemTime(lastRequest + 90 * day + minute);
    expect(await sessionOf(api, token)).toBeNull();
  });

  it('keeps no IP address or user agent of a session', async () => {
    await requestCode(api, email);
    const answer = await signIn(api, email, lastCode(api, email), {
      'user-agent': 'Teoriproffs/1.0 (Android 15)',
      'x-forwarded-for': '203.0.113.7',
    });
    expect(answer.status).toBe(200);
    const stored = await api.db.select().from(schema.sessions);
    expect(stored.map(({ ipAddress, userAgent }) => ({ ipAddress, userAgent }))).toEqual([
      { ipAddress: null, userAgent: null },
    ]);
  });
});
