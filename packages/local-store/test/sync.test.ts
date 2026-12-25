// The device's side of the sync, against the API's sync on PGlite (WP-026).
// Two device stores stand for a learner's phone and tablet.
import { buildRelease, type ContentRelease } from '@teoriproffs/content-schema';
import { schema } from '@teoriproffs/api';
import {
  invite,
  signedIn,
  staffSignedIn,
  adminRequest,
  testApi,
  type TestApi,
} from '@teoriproffs/api/testing';
import { loadTestPackage } from '@teoriproffs/test-package';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  deviceEntitlements,
  devicePurchases,
  endedAccess,
  httpConnection,
  installRelease,
  migrate,
  queueReport,
  recordAnswer,
  answerEvents,
  syncCursor,
  syncWithApi,
  unconfirmedEvents,
  waitingReports,
  type Database,
  type SettingsPort,
  type SettingsSnapshot,
  type SyncConnection,
} from '../src/index.ts';

import { memoryDatabase } from './sqlite.ts';

// Each test starts the API on a new PGlite database, which can take several
// seconds on a busy machine.
vi.setConfig({ testTimeout: 60_000, hookTimeout: 60_000 });

const testPackage = loadTestPackage();
const minute = 60_000;

function testRelease(): ContentRelease {
  const { release, problems } = buildRelease(
    {
      definition: testPackage.definition,
      items: [
        ...testPackage.questions,
        ...testPackage.roadSigns,
        ...testPackage.theorySections,
        ...testPackage.moments,
      ],
      provisions: testPackage.provisions,
      coursePlan: testPackage.coursePlan,
    },
    { builtAt: '2026-12-10T10:00:00.000Z' },
  );
  expect(problems).toEqual([]);
  return release;
}

const databases: (Database & { close(): void })[] = [];
let api: TestApi;
let token: string;

beforeEach(async () => {
  api = await testApi();
  await invite(api, 'tester@example.org', { accessEndsOn: '2099-06-30' });
  token = await signedIn(api, 'tester@example.org');
});

afterEach(async () => {
  for (const db of databases.splice(0)) db.close();
  await api.close();
});

/** A device with the release of the test package and no answers yet. */
function newDevice(): Database {
  const db = memoryDatabase();
  databases.push(db);
  migrate(db);
  installRelease(db, testRelease(), '2026-12-10T11:00:00.000Z');
  return db;
}

/** The device's connection to the test API, with the learner's session. */
function connection(session = token): SyncConnection {
  return httpConnection({
    apiUrl: 'http://localhost',
    token: session,
    fetch: (url, init) => Promise.resolve(api.app.request(url, init)),
  });
}

/** Settings that live outside the store, as the app's settings do. */
function settingsOf(initial: SettingsSnapshot | null) {
  let local = initial;
  const applied: SettingsSnapshot[] = [];
  const port: SettingsPort = {
    local: () => local,
    apply: (settings) => {
      local = settings;
      applied.push(settings);
    },
  };
  return {
    port,
    applied,
    change: (settings: SettingsSnapshot) => {
      local = settings;
    },
  };
}

/** Answers questions of the first test area on the device, a minute apart from `from`. */
function answer(db: Database, count: number, from = Date.now() - count * minute) {
  const questions = testPackage.questions;
  for (let index = 0; index < count; index += 1) {
    const question = questions[index % questions.length];
    if (question === undefined) throw new Error('The test package has no questions.');
    recordAnswer(
      db,
      { package: 'test', questionId: question.id, answer: 'a', sessionId: 'session-1' },
      { now: from + index * minute, random: crypto.getRandomValues(new Uint8Array(10)) },
    );
  }
}

async function storedOnTheApi() {
  return api.db.select().from(schema.answerEvents);
}

const sync = (db: Database, settings = settingsOf(null).port, via = connection()) =>
  syncWithApi(db, via, settings, () => Date.now());

describe('event upload (SWR-APP-078)', () => {
  it('TC-APP-060 marks an event confirmed only when the API confirmed it, and never stores it twice', async () => {
    const phone = newDevice();
    answer(phone, 50);
    // The test backend drops the confirmation of the first upload: the API
    // stores the events, but the device never hears back.
    let dropped = false;
    const dropping: SyncConnection = {
      async sync(request) {
        const response = await connection().sync(request);
        if (dropped) return response;
        dropped = true;
        return 'offline';
      },
      deliver: (report) => connection().deliver(report),
    };

    const first = await sync(phone, settingsOf(null).port, dropping);
    expect(first.completed).toBe(false);
    expect(unconfirmedEvents(phone)).toHaveLength(50);
    expect(await storedOnTheApi()).toHaveLength(50);

    const second = await sync(phone, settingsOf(null).port, dropping);
    expect(second).toMatchObject({ completed: true, uploaded: 50 });
    expect(unconfirmedEvents(phone)).toEqual([]);
    expect(await storedOnTheApi()).toHaveLength(50);
  });

  it('uploads many answers in requests of at most 1000', async () => {
    const phone = newDevice();
    answer(phone, 1500, Date.now() - 2 * 24 * 60 * minute);
    const sizes: number[] = [];
    const counting: SyncConnection = {
      sync(request) {
        sizes.push(request.events.length);
        return connection().sync(request);
      },
      deliver: (report) => connection().deliver(report),
    };

    expect(await sync(phone, settingsOf(null).port, counting)).toMatchObject({ uploaded: 1500 });
    expect(sizes).toEqual([1000, 500]);
    expect(await storedOnTheApi()).toHaveLength(1500);
  });

  it('keeps everything for the next sync when the API cannot be reached', async () => {
    const phone = newDevice();
    answer(phone, 3);
    queueReport(
      phone,
      {
        kind: 'error-report',
        report: {
          questionId: 'test-q-1-01',
          contentVersion: 1,
          contentLanguage: 'sv',
          category: 'other',
          comment: '',
        },
      },
      { now: Date.now(), random: crypto.getRandomValues(new Uint8Array(10)) },
    );
    const unreachable = httpConnection({
      apiUrl: 'http://localhost',
      token,
      fetch: () => Promise.reject(new Error('No connection.')),
    });

    expect(await sync(phone, settingsOf(null).port, unreachable)).toMatchObject({
      completed: false,
      uploaded: 0,
    });
    expect(unconfirmedEvents(phone)).toHaveLength(3);
    expect(waitingReports(phone)).toHaveLength(1);
    expect(syncCursor(phone)).toBeNull();
  });
});

describe('the same data on two devices (SWR-APP-085, SWR-APP-086)', () => {
  it("restores the phone's answers on a new tablet, and gives each device the other's later answers", async () => {
    const phone = newDevice();
    answer(phone, 3);
    await sync(phone);

    const tablet = newDevice();
    const restore = await sync(
      tablet,
      settingsOf(null).port,
      connection(await signedIn(api, 'tester@example.org')),
    );
    expect(restore.received).toBe(3);
    expect(answerEvents(tablet, 'test')).toEqual(answerEvents(phone, 'test'));

    answer(tablet, 2);
    const tabletSync = await sync(tablet);
    expect(tabletSync.uploaded).toBe(2);
    const phoneSync = await sync(phone);
    expect(phoneSync.received).toBe(2);
    expect(answerEvents(phone, 'test')).toEqual(answerEvents(tablet, 'test'));
    expect(answerEvents(phone, 'test')).toHaveLength(5);
    expect((await sync(phone)).received).toBe(0);
  });

  it("times new answers by this device's clock, not by a device whose clock runs ahead", async () => {
    const ahead = newDevice();
    const start = Date.now();
    answer(ahead, 1, start + 10 * minute);
    await sync(ahead);
    const tablet = newDevice();
    await sync(tablet);

    recordAnswer(
      tablet,
      { package: 'test', questionId: 'test-q-1-02', answer: 'a', sessionId: 'session-2' },
      { now: start, random: crypto.getRandomValues(new Uint8Array(10)) },
    );

    expect(answerEvents(tablet, 'test').map((event) => event.answeredAt)).toEqual([
      start,
      start + 10 * minute,
    ]);
  });

  it('brings settings from the device that changed them last', async () => {
    const changedAt = Date.now() - minute;
    const phoneSettings = settingsOf({
      values: { interfaceLanguage: 'ar', secondaryLanguage: 'sv' },
      changedAt,
    });
    const phone = newDevice();
    await sync(phone, phoneSettings.port);

    const tabletSettings = settingsOf(null);
    const tablet = newDevice();
    await sync(tablet, tabletSettings.port);
    expect(tabletSettings.applied).toEqual([phoneSettings.port.local()]);

    tabletSettings.change({
      values: { interfaceLanguage: 'so', secondaryLanguage: null },
      changedAt: changedAt + 1000,
    });
    await sync(tablet, tabletSettings.port);
    await sync(phone, phoneSettings.port);
    expect(phoneSettings.port.local()).toEqual(tabletSettings.port.local());
  });
});

describe('the answers of the first questions (SWR-APP-154)', () => {
  /**
   * An API that keeps the answers as services/api/src/sync.ts does: the
   * newest change wins, and a sync gets them when they changed since its
   * cursor. `withProfile: false` answers as an API from before WP-095.
   */
  function profileApi({ withProfile = true } = {}) {
    let stored: SettingsSnapshot | null = null;
    let change = 0;
    const sent: (SettingsSnapshot | null)[] = [];
    const via: SyncConnection = {
      sync: (request) => {
        sent.push(request.profile);
        if (
          request.profile !== null &&
          (stored === null || stored.changedAt < request.profile.changedAt)
        ) {
          stored = request.profile;
          change += 1;
        }
        const since = request.cursor ?? 0;
        return Promise.resolve({
          cursor: change,
          confirmed: request.events.map((event) => event.id),
          events: [],
          settings: null,
          entitlements: [],
          ...(withProfile ? { profile: stored !== null && change > since ? stored : null } : {}),
        });
      },
      deliver: () => Promise.resolve('sent'),
    };
    return { via, sent };
  }

  const answers = (name: string, changedAt: number): SettingsSnapshot => ({
    values: { name, picture: 'scarf', licence: 'B', level: 'some', testDate: '2027-03-14' },
    changedAt,
  });

  it('takes the answers to a new phone and keeps the newest change on both', async () => {
    const api = profileApi();
    const changedAt = Date.now() - minute;
    const phoneAnswers = settingsOf(answers('Amina', changedAt));
    const phone = newDevice();
    await syncWithApi(phone, api.via, settingsOf(null).port, Date.now, phoneAnswers.port);

    const tabletAnswers = settingsOf(null);
    const tablet = newDevice();
    await syncWithApi(tablet, api.via, settingsOf(null).port, Date.now, tabletAnswers.port);
    expect(tabletAnswers.applied).toEqual([answers('Amina', changedAt)]);

    tabletAnswers.change(answers('Mina', changedAt + 1000));
    await syncWithApi(tablet, api.via, settingsOf(null).port, Date.now, tabletAnswers.port);
    await syncWithApi(phone, api.via, settingsOf(null).port, Date.now, phoneAnswers.port);
    expect(phoneAnswers.port.local()).toEqual(answers('Mina', changedAt + 1000));

    // An older change does not replace a newer one on the device.
    const older = settingsOf(answers('Amina', changedAt + 2000));
    const third = newDevice();
    await syncWithApi(third, api.via, settingsOf(null).port, Date.now, older.port);
    expect(older.applied).toEqual([]);
  });

  it('sends the answers once in a sync of many requests, and goes on with an API that does not keep them', async () => {
    const api = profileApi({ withProfile: false });
    const phone = newDevice();
    answer(phone, 1001);
    const changedAt = Date.now();
    const phoneAnswers = settingsOf(answers('Amina', changedAt));
    const outcome = await syncWithApi(
      phone,
      api.via,
      settingsOf(null).port,
      Date.now,
      phoneAnswers.port,
    );
    expect(outcome.completed).toBe(true);
    expect(api.sent).toEqual([answers('Amina', changedAt), null]);
    expect(phoneAnswers.applied).toEqual([]);
  });
});

describe('reports and entitlements', () => {
  const errorReport = {
    kind: 'error-report',
    report: {
      questionId: 'test-q-1-01',
      contentVersion: 1,
      contentLanguage: 'sv',
      category: 'wrong-answer',
      comment: 'Fel svar.',
    },
  } as const;
  const officialResult = {
    kind: 'official-result',
    report: {
      testDate: '2026-12-09',
      licenceCategory: 'B',
      attempt: 1,
      passed: false,
      readiness: 64,
    },
  } as const;
  const clock = () => ({ now: Date.now(), random: crypto.getRandomValues(new Uint8Array(10)) });

  it('sends the waiting reports after the answers (SWR-APP-054, SWR-APP-056)', async () => {
    const phone = newDevice();
    const report = queueReport(phone, errorReport, clock());
    const result = queueReport(phone, officialResult, clock());

    expect((await sync(phone)).reportsSent).toBe(2);
    expect(waitingReports(phone)).toEqual([]);
    expect(await api.db.select().from(schema.errorReports)).toEqual([
      expect.objectContaining({ id: report.id, ...errorReport.report }),
    ]);
    expect(await api.db.select().from(schema.officialResults)).toEqual([
      expect.objectContaining({ id: result.id, ...officialResult.report }),
    ]);
  });

  it('stores a report once when the response to it was lost on the way (SWR-APP-054)', async () => {
    const phone = newDevice();
    const report = queueReport(phone, errorReport, clock());
    const result = queueReport(phone, officialResult, clock());
    // The API stores each report, but the device does not hear back the
    // first time, so it sends the report again at the next sync.
    const lost = new Set<string>();
    const losing: SyncConnection = {
      sync: (request) => connection().sync(request),
      async deliver(waiting) {
        const delivery = await connection().deliver(waiting);
        if (lost.has(waiting.id)) return delivery;
        lost.add(waiting.id);
        return 'retry';
      },
    };

    for (let round = 1; round <= 3; round += 1) await sync(phone, undefined, losing);

    expect(lost).toEqual(new Set([report.id, result.id]));
    expect(waitingReports(phone)).toEqual([]);
    expect(await api.db.select({ id: schema.errorReports.id }).from(schema.errorReports)).toEqual([
      { id: report.id },
    ]);
    expect(
      await api.db.select({ id: schema.officialResults.id }).from(schema.officialResults),
    ).toEqual([{ id: result.id }]);
  });

  it('keeps the entitlements of each sync, and names a package whose access ended (SWR-APP-144)', async () => {
    const phone = newDevice();
    expect((await sync(phone)).endedPackages).toEqual([]);
    expect(deviceEntitlements(phone)).toEqual([{ package: 'se-b', endsOn: '2099-06-30' }]);

    const owner = await staffSignedIn(api, 'owner@example.org');
    const [entitlement] = await api.db.select().from(schema.entitlements);
    if (entitlement === undefined) throw new Error('No entitlement.');
    expect(
      (await adminRequest(api, owner, 'POST', `/entitlements/${entitlement.id}/end`)).status,
    ).toBe(200);

    expect(endedAccess(phone)).toEqual([]);
    const ended = Date.now();
    expect((await sync(phone)).endedPackages).toEqual(['se-b']);
    expect(deviceEntitlements(phone)).toEqual([]);
    // The device remembers when the access went, for the settings (SWR-APP-348).
    const [gone] = endedAccess(phone);
    expect(gone).toMatchObject({ package: 'se-b', endsOn: '2099-06-30' });
    expect(gone?.goneAt).toBeGreaterThanOrEqual(ended);
    expect((await sync(phone)).endedPackages).toEqual([]);
    expect(endedAccess(phone)).toEqual([gone]);

    // New access takes its place.
    const [user] = await api.db.select().from(schema.users);
    if (user === undefined) throw new Error('No account.');
    await api.db.insert(schema.entitlements).values({
      userId: user.id,
      package: 'se-b',
      source: 'store-purchase',
      startsAt: new Date(),
      endsOn: '2099-12-31',
      createdAt: new Date(),
    });
    await sync(phone);
    expect(deviceEntitlements(phone)).toEqual([{ package: 'se-b', endsOn: '2099-12-31' }]);
    expect(endedAccess(phone)).toEqual([]);
  });

  it('names no package whose access the device no longer had when the answer came', async () => {
    const phone = newDevice();
    await sync(phone);
    const slow: SyncConnection = {
      ...connection(),
      async sync(request) {
        const response = await connection().sync(request);
        phone.runSync('DELETE FROM entitlements', []);
        return response === 'offline' ? response : { ...response, entitlements: [] };
      },
    };
    expect((await sync(phone, undefined, slow)).endedPackages).toEqual([]);
    expect(endedAccess(phone)).toEqual([]);
  });
});

describe('the purchases of the account (SWR-APP-332)', () => {
  const paidAt = new Date('2026-12-20T13:32:00Z');

  /** Puts an order of the learner in the API, as the web checkout makes them. */
  async function order(id: string, change: Partial<typeof schema.orders.$inferInsert> = {}) {
    const [user] = await api.db.select().from(schema.users);
    await api.db.insert(schema.orders).values({
      id,
      userId: user?.id,
      product: 'se-b',
      packages: ['se-b'],
      months: 3,
      amount: 34_900,
      vat: 6_980,
      currency: 'SEK',
      status: 'paid',
      mode: 'live',
      createdAt: paidAt,
      paidAt,
      ...change,
    });
  }

  it('TC-APP-272 keeps them on the device, the latest first, until the next sync', async () => {
    await order('7f3a21c9-0000-4000-8000-000000000001');
    await order('58d0e4b7-0000-4000-8000-000000000002', {
      months: 1,
      amount: 19_900,
      vat: 3_980,
      status: 'pending',
      createdAt: new Date('2026-12-21T08:00:00Z'),
      paidAt: null,
    });
    const phone = newDevice();
    expect(devicePurchases(phone)).toEqual([]);
    await sync(phone);

    const bought = [
      {
        id: '58d0e4b7-0000-4000-8000-000000000002',
        number: '58D0 E4B7',
        soldBy: 'web',
        packages: ['se-b'],
        months: 1,
        endsOn: null,
        amount: 19_900,
        vat: 3_980,
        currency: 'SEK',
        status: 'waiting',
        orderedAt: Date.parse('2026-12-21T08:00:00Z'),
        paidAt: null,
        refundedAt: null,
        test: false,
      },
      {
        id: '7f3a21c9-0000-4000-8000-000000000001',
        number: '7F3A 21C9',
        soldBy: 'web',
        packages: ['se-b'],
        months: 3,
        endsOn: null,
        amount: 34_900,
        vat: 6_980,
        currency: 'SEK',
        status: 'paid',
        orderedAt: paidAt.getTime(),
        paidAt: paidAt.getTime(),
        refundedAt: null,
        test: false,
      },
    ];
    expect(devicePurchases(phone)).toEqual(bought);

    // Without a connection, and with an API that does not give them, the device keeps what it has.
    const unreachable = httpConnection({
      apiUrl: 'http://localhost',
      token,
      fetch: () => Promise.reject(new TypeError('Network request failed')),
    });
    expect((await sync(phone, settingsOf(null).port, unreachable)).completed).toBe(false);
    expect(devicePurchases(phone)).toEqual(bought);
    await sync(phone, settingsOf(null).port, {
      ...connection(),
      sync: async (request) => {
        const response = await connection().sync(request);
        return response === 'offline' ? response : { ...response, purchases: undefined };
      },
    });
    expect(devicePurchases(phone)).toEqual(bought);

    // A refund, which the API gives once it has one (SWR-API-049), goes with its purchase.
    const refundedAt = Date.parse('2026-12-22T09:00:00Z');
    await sync(phone, settingsOf(null).port, {
      ...connection(),
      sync: async (request) => {
        const response = await connection().sync(request);
        if (response === 'offline') return response;
        const purchases = response.purchases?.map((purchase) =>
          purchase.status === 'paid' ? { ...purchase, refundedAt } : purchase,
        );
        return { ...response, purchases };
      },
    });
    expect(devicePurchases(phone).map((purchase) => purchase.refundedAt)).toEqual([
      null,
      refundedAt,
    ]);
  });
});
