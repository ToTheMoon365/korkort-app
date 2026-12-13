// The app's session starts and crash reports in the API (WP-034): they are
// stored under the analytics ID only (SWR-API-070), once each, and the admin
// counts the share of sessions without a crash per week (SWR-API-075).
import { eq } from 'drizzle-orm';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  crashFreeWeek,
  deleteOldCrashReports,
  mondayOf,
  schema,
  startOfSwedishDay,
} from '../src/index.ts';

import { adminRequest, invite, signedIn, staffSignedIn, testApi, type TestApi } from './harness.ts';

const now = new Date('2026-12-10T12:00:00.000Z');
const day = 24 * 60 * 60 * 1000;

let api: TestApi;
let owner: string;
let learner: string;

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'], now });
  api = await testApi();
  owner = await staffSignedIn(api, 'owner@example.org');
  await invite(api, 'tester@example.org');
  learner = await signedIn(api, 'tester@example.org');
});

afterEach(async () => {
  vi.useRealTimers();
  await api.close();
});

/** Sends what the app sends, with the learner's session or none. */
function send(route: string, body: unknown, token: string | null = learner) {
  const headers: Record<string, string> = { 'content-type': 'application/json' };
  if (token !== null) headers.authorization = `Bearer ${token}`;
  return api.app.request(`/api${route}`, { method: 'POST', headers, body: JSON.stringify(body) });
}

let counter = 0;

/** A UUID version 7 at the time, with a counter in place of random bits. */
function idAt(at: number): string {
  counter += 1;
  const hex = at.toString(16).padStart(12, '0') + counter.toString(16).padStart(20, '0');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-7${hex.slice(13, 16)}-8${hex.slice(17, 20)}-${hex.slice(20)}`;
}

const device = { appVersion: '0.1.0', platform: 'android', osVersion: '35' } as const;

function session(startedAt: number) {
  return { ...device, id: idAt(startedAt), startedAt };
}

function crash(sessionId: string, occurredAt: number, fatal: boolean) {
  return {
    ...device,
    id: idAt(occurredAt),
    sessionId,
    occurredAt,
    fatal,
    errorName: 'TypeError',
    message: "Cannot read property 'length' of undefined",
    stack: '    at answerOf (index.android.bundle:1:23456)',
  };
}

async function analyticsIdOf(email: string): Promise<string> {
  const [user] = await api.db
    .select({ analyticsId: schema.users.analyticsId })
    .from(schema.users)
    .where(eq(schema.users.email, email));
  return user?.analyticsId ?? '';
}

describe('app sessions and crash reports', () => {
  it('stores a session under the analytics ID and never the account ID, once (SWR-APP-131, SWR-API-070)', async () => {
    const started = session(now.getTime() - 60_000);
    expect((await send('/app-sessions', started)).status).toBe(201);
    // The app sends it again when the answer got lost.
    expect((await send('/app-sessions', started)).status).toBe(201);

    const stored = await api.db.select().from(schema.appSessions);
    expect(stored).toEqual([
      {
        id: started.id,
        analyticsId: await analyticsIdOf('tester@example.org'),
        startedAt: new Date(started.startedAt),
        appVersion: '0.1.0',
        platform: 'android',
        osVersion: '35',
      },
    ]);
    const [account] = await api.db.select().from(schema.users);
    expect(JSON.stringify(stored)).not.toContain(account?.id ?? 'no account');
    expect(JSON.stringify(stored)).not.toContain('@');
  });

  it('stores a crash report once, with its session and without the account (SWR-APP-132)', async () => {
    const started = session(now.getTime() - 60_000);
    await send('/app-sessions', started);
    const report = crash(started.id, now.getTime() - 30_000, true);
    expect((await send('/crash-reports', report)).status).toBe(201);
    expect((await send('/crash-reports', report)).status).toBe(201);

    const stored = await api.db.select().from(schema.crashReports);
    expect(stored).toEqual([{ ...report, occurredAt: new Date(report.occurredAt) }]);
  });

  it('needs a session, and refuses an invalid report or a time in the future', async () => {
    const started = session(now.getTime());
    expect((await send('/app-sessions', started, null)).status).toBe(401);
    expect(
      (await send('/crash-reports', crash(started.id, now.getTime(), false), null)).status,
    ).toBe(401);
    expect((await send('/app-sessions', { ...started, platform: 'windows' })).status).toBe(400);
    expect((await send('/app-sessions', session(now.getTime() + 2 * day))).status).toBe(400);
    expect(
      (
        await send('/crash-reports', {
          ...crash(started.id, now.getTime(), true),
          stack: 'x'.repeat(8001),
        })
      ).status,
    ).toBe(400);
    expect(
      (await send('/crash-reports', crash(started.id, now.getTime() + 2 * day, true))).status,
    ).toBe(400);
    expect(await api.db.select().from(schema.appSessions)).toEqual([]);
    expect(await api.db.select().from(schema.crashReports)).toEqual([]);
  });

  it('counts the share of the sessions of a week in Sweden without a crash (SWR-API-075)', async () => {
    expect(mondayOf('2026-12-10')).toBe('2026-12-07');
    expect(mondayOf('2026-12-13')).toBe('2026-12-07');
    expect(mondayOf('2026-12-07')).toBe('2026-12-07');
    // The week starts at midnight in Sweden, which is still Sunday in UTC.
    const monday = startOfSwedishDay('2026-12-07').getTime();
    expect(new Date(monday).toISOString()).toBe('2026-12-06T23:00:00.000Z');
    const sessions = Array.from({ length: 10 }, (_, index) => session(monday + index * 3_600_000));
    for (const started of sessions) await send('/app-sessions', started);
    // Two sessions crash, one of them twice, and one has an error that did not end the app.
    const [first, second, third] = sessions;
    if (first === undefined || second === undefined || third === undefined)
      throw new Error('No sessions.');
    await send('/crash-reports', crash(first.id, first.startedAt + 1_000, true));
    await send('/crash-reports', crash(first.id, first.startedAt + 2_000, true));
    await send('/crash-reports', crash(second.id, second.startedAt + 1_000, true));
    await send('/crash-reports', crash(third.id, third.startedAt + 1_000, false));
    // A session that starts a minute before midnight on Sunday in Sweden belongs to the week before.
    await send('/app-sessions', session(monday - 60_000));

    expect(await crashFreeWeek(api.db, '2026-12-10')).toEqual({
      week: '2026-12-07',
      sessions: 10,
      crashed: 2,
      crashFree: 80,
    });
    const response = await adminRequest(api, owner, 'GET', '/crash-free?week=2026-12-09');
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      week: '2026-12-07',
      sessions: 10,
      crashed: 2,
      crashFree: 80,
    });
    expect(await crashFreeWeek(api.db, '2026-12-06')).toEqual({
      week: '2026-11-30',
      sessions: 1,
      crashed: 0,
      crashFree: 100,
    });
    expect(await crashFreeWeek(api.db, '2026-11-29')).toEqual({
      week: '2026-11-23',
      sessions: 0,
      crashed: 0,
      crashFree: null,
    });
  });

  it('shows the share only to staff, and refuses a malformed week', async () => {
    expect((await adminRequest(api, learner, 'GET', '/crash-free')).status).toBe(403);
    expect((await adminRequest(api, owner, 'GET', '/crash-free?week=last')).status).toBe(400);
    expect((await adminRequest(api, owner, 'GET', '/crash-free')).status).toBe(200);
  });

  it('keeps the sessions anonymous once the account is deleted, and crash reports for 90 days', async () => {
    const started = session(now.getTime() - 100 * day);
    await send('/app-sessions', started);
    await send('/crash-reports', crash(started.id, started.startedAt + 1_000, true));
    await send('/crash-reports', crash(started.id, now.getTime() - 89 * day, true));

    expect(await deleteOldCrashReports(api.db, now)).toBe(1);
    expect(await api.db.select().from(schema.crashReports)).toHaveLength(1);

    await api.db.delete(schema.users).where(eq(schema.users.email, 'tester@example.org'));
    const [stored] = await api.db.select().from(schema.appSessions);
    expect(stored?.analyticsId).toBeNull();
  });
});
