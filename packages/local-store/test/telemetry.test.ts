// The app's session starts and crash reports on the device (WP-034), and
// TC-APP-100 against the API's routes on PGlite.
import { crashFreeWeek, schema } from '@teoriproffs/api';
import { invite, signedIn, testApi, type TestApi } from '@teoriproffs/api/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  httpConnection,
  migrate,
  reportCrash,
  startAppSession,
  syncWithApi,
  waitingReports,
  withoutPersonalData,
  type Database,
  type DeviceInfo,
  type SettingsPort,
  type SyncConnection,
} from '../src/index.ts';

import { memoryDatabase } from './sqlite.ts';

vi.setConfig({ testTimeout: 60_000, hookTimeout: 60_000 });

const device: DeviceInfo = { appVersion: '0.1.0', platform: 'android', osVersion: '35' };
const hour = 3_600_000;

const databases: (Database & { close(): void })[] = [];

function newDevice(): Database {
  const db = memoryDatabase();
  databases.push(db);
  migrate(db);
  return db;
}

let counter = 0;

/** Random bytes that differ for each ID. */
function random(): Uint8Array {
  counter += 1;
  return Uint8Array.from({ length: 10 }, (_, index) => (counter * 31 + index * 7) % 256);
}

afterEach(() => {
  for (const db of databases.splice(0)) db.close();
});

describe('personal data in crash reports (SWR-APP-133)', () => {
  it('replaces email addresses, sign-in codes, session tokens and quoted free text', () => {
    const message = [
      'Sign-in failed for Tester.Name+x@example.org with code 123456',
      'Authorization: Bearer abc.DEF-123_xyz',
      'token qL8mS2vX9kT4pR7wN1cZ5bY3hJ6fG0dA',
      'JSON Parse error in "min fråga om väjningsplikt"',
      "coach said 'Du ska lämna företräde'",
      'answer “Jag tycker att det är fel”',
    ].join('\n');
    expect(withoutPersonalData(message)).toBe(
      [
        'Sign-in failed for [email] with code [code]',
        'Authorization: Bearer [token]',
        'token [token]',
        'JSON Parse error in "[text]"',
        "coach said '[text]'",
        'answer “[text]”',
      ].join('\n'),
    );
  });

  it('keeps the names of code and the positions in the stack trace', () => {
    const text = [
      "Cannot read property 'length' of undefined",
      '    at recursivelyTraverseLayoutEffects (index.android.bundle:1:234567)',
      '    at answerOf (index.android.bundle:123456:78)',
    ].join('\n');
    expect(withoutPersonalData(text)).toBe(text);
  });
});

describe('session starts and crash reports on the device', () => {
  it('queues the start of a session with the app version and the platform (SWR-APP-131)', () => {
    const db = newDevice();
    const id = startAppSession(db, device, { now: 1_000, random: random() });
    expect(waitingReports(db)).toEqual([
      {
        id: expect.any(String) as string,
        createdAt: 1_000,
        kind: 'app-session',
        report: { ...device, id, startedAt: 1_000 },
      },
    ]);
  });

  it('queues a crash with its session, the versions and a stack without personal data (SWR-APP-132)', () => {
    const db = newDevice();
    const sessionId = startAppSession(db, device, { now: 1_000, random: random() });
    const error = new TypeError('No session for tester@example.org');
    error.stack = [
      'TypeError: No session for tester@example.org',
      '    at sync (index.android.bundle:1:2345)',
      '    at run (index.android.bundle:1:6789)',
    ].join('\n');

    const report = reportCrash(
      db,
      { sessionId, error, fatal: true, device },
      { now: 2_000, random: random() },
    );

    expect(report).toEqual({
      ...device,
      id: expect.any(String) as string,
      sessionId,
      occurredAt: 2_000,
      fatal: true,
      errorName: 'TypeError',
      message: 'No session for [email]',
      stack: [
        '    at sync (index.android.bundle:1:2345)',
        '    at run (index.android.bundle:1:6789)',
      ].join('\n'),
    });
    expect(waitingReports(db).map((waiting) => waiting.kind)).toEqual([
      'app-session',
      'crash-report',
    ]);
  });

  it('reports what was thrown when it is not an error, without its content', () => {
    const db = newDevice();
    const report = reportCrash(
      db,
      { sessionId: 'session', error: 'the learner typed this', fatal: false, device },
      { now: 1_000, random: random() },
    );
    expect(report).toMatchObject({ errorName: 'string', message: '', stack: '', fatal: false });
  });
});

describe('TC-APP-100 crash reports and the crash-free share', () => {
  let api: TestApi;
  let token: string;

  beforeEach(async () => {
    api = await testApi();
    await invite(api, 'tester@example.org', { accessEndsOn: '2099-06-30' });
    token = await signedIn(api, 'tester@example.org');
  });

  afterEach(async () => {
    await api.close();
  });

  const settings: SettingsPort = { local: () => null, apply: () => undefined };

  function online(): SyncConnection {
    return httpConnection({
      apiUrl: 'http://localhost',
      token,
      fetch: (url, init) => Promise.resolve(api.app.request(url, init)),
    });
  }

  const offline: SyncConnection = {
    sync: () => Promise.resolve('offline'),
    deliver: () => Promise.resolve('retry'),
  };

  it('sends 10 sessions and 2 crashes, one of them made offline, and counts 80 % without a crash', async () => {
    const db = newDevice();
    const monday = Date.UTC(2026, 11, 7, 8);
    const secrets = [
      'tester@example.org',
      '123456',
      'qL8mS2vX9kT4pR7wN1cZ5bY3hJ6fG0dA',
      'Kan jag köra om på höger sida',
    ];

    for (let start = 0; start < 10; start += 1) {
      const now = monday + start * hour;
      const sessionId = startAppSession(db, device, { now, random: random() });
      const crashes = start === 3 || start === 7;
      // The crash of the fourth session happens offline: the app ends before it can send it.
      const connection = start === 3 ? offline : online();
      if (crashes) {
        const error = new Error(
          `Failed for ${secrets[0] ?? ''} with code ${secrets[1] ?? ''}, token ${secrets[2] ?? ''} and "${secrets[3] ?? ''}"`,
        );
        reportCrash(
          db,
          { sessionId, error, fatal: true, device },
          { now: now + 60_000, random: random() },
        );
      }
      await syncWithApi(db, connection, settings, () => now + 120_000);
    }

    expect(waitingReports(db)).toEqual([]);
    expect(await api.db.select().from(schema.appSessions)).toHaveLength(10);
    const crashes = await api.db.select().from(schema.crashReports);
    expect(crashes).toHaveLength(2);
    for (const crash of crashes) {
      expect(crash).toMatchObject({
        appVersion: '0.1.0',
        osVersion: '35',
        platform: 'android',
        fatal: true,
      });
      expect(crash.stack).toContain('at ');
      for (const secret of secrets) expect(JSON.stringify(crash)).not.toContain(secret);
    }
    expect(await crashFreeWeek(api.db, '2026-12-07')).toEqual({
      week: '2026-12-07',
      sessions: 10,
      crashed: 2,
      crashFree: 80,
    });
  });
});
