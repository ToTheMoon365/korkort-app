// The sync between the learner's devices and the API (WP-025).
import { eq } from 'drizzle-orm';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { schema, type SyncedAnswerEvent, type SyncResponse } from '../src/index.ts';

import { adminRequest, invite, signedIn, staffSignedIn, testApi, type TestApi } from './harness.ts';

// 10:00 in Stockholm on 10 February 2027.
const now = new Date('2027-02-10T09:00:00Z');
const day = 24 * 60 * 60 * 1000;
let api: TestApi;
/** Two devices of the same learner. */
let phone: string;
let tablet: string;

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'], now });
  api = await testApi();
  await invite(api, 'tester@example.org', { accessEndsOn: '2027-06-30' });
  phone = await signedIn(api, 'tester@example.org');
  tablet = await signedIn(api, 'tester@example.org');
});

afterEach(async () => {
  vi.useRealTimers();
  await api.close();
});

/** Answer events as a device makes them, with IDs that sort by time. */
function events(count: number, from = 0, questionVersion = 1): SyncedAnswerEvent[] {
  return Array.from({ length: count }, (_, index) => {
    const n = from + index;
    return {
      id: `0190a000-0000-7000-8000-${n.toString(16).padStart(12, '0')}`,
      package: 'se-b',
      questionId: `se-b-q-${String((n % 60) + 1).padStart(4, '0')}`,
      questionVersion,
      release: 1,
      answer: 'b',
      correct: n % 3 !== 0,
      sessionId: 'session-1',
      answeredAt: now.getTime() - (count - index) * 60_000,
    };
  });
}

async function syncAs(token: string | null, body: unknown): Promise<Response> {
  const headers: Record<string, string> = { 'content-type': 'application/json' };
  if (token !== null) headers.authorization = `Bearer ${token}`;
  return api.app.request('/api/sync', { method: 'POST', headers, body: JSON.stringify(body) });
}

async function synced(token: string, body: unknown): Promise<SyncResponse> {
  const response = await syncAs(token, body);
  expect(response.status).toBe(200);
  return (await response.json()) as SyncResponse;
}

async function storedEvents() {
  return api.db.select().from(schema.answerEvents);
}

const settings = {
  values: {
    interfaceLanguage: 'ar',
    secondaryLanguage: 'sv',
    readAloudSpeed: 1.25,
    reminderTimes: ['07:15', '18:30'],
    appearance: 'dark',
  },
  changedAt: now.getTime() - 60_000,
} as const;

describe('answer events (SWR-API-006, SWR-API-064)', () => {
  it('TC-API-005 stores a batch of 100 once, however often and at whatever time it comes', async () => {
    const batch = events(100);
    const body = { cursor: null, events: batch };
    const ids = batch.map((event) => event.id).sort();

    const first = await synced(phone, body);
    const [second, third] = await Promise.all([synced(phone, body), synced(phone, body)]);

    expect(await storedEvents()).toHaveLength(100);
    for (const response of [first, second, third])
      expect([...response.confirmed].sort()).toEqual(ids);
  });

  it('TC-API-035 keeps the content version of each answer', async () => {
    const [inVersion3] = events(1, 0, 3);
    const [inVersion4] = events(1, 1, 4);
    if (inVersion3 === undefined || inVersion4 === undefined) throw new Error('No events.');
    await synced(phone, {
      cursor: null,
      events: [inVersion3, { ...inVersion4, questionId: inVersion3.questionId }],
    });

    const stored = await storedEvents();
    expect(
      stored
        .map(({ questionId, questionVersion }) => ({ questionId, questionVersion }))
        .sort((a, b) => a.questionVersion - b.questionVersion),
    ).toEqual([
      { questionId: inVersion3.questionId, questionVersion: 3 },
      { questionId: inVersion3.questionId, questionVersion: 4 },
    ]);
  });
});

describe('changes from other devices (SWR-API-065)', () => {
  it("gives each device the other device's answers since its previous sync, once", async () => {
    const fromPhone = events(3, 0);
    const fromTablet = events(2, 100);

    const phoneFirst = await synced(phone, { cursor: null, events: fromPhone });
    expect(phoneFirst.events).toEqual([]);
    const tabletFirst = await synced(tablet, { cursor: null, events: fromTablet });
    expect(tabletFirst.events).toEqual(fromPhone);

    const phoneSecond = await synced(phone, { cursor: phoneFirst.cursor });
    expect(phoneSecond.events).toEqual(fromTablet);
    const phoneThird = await synced(phone, { cursor: phoneSecond.cursor });
    expect(phoneThird.events).toEqual([]);
    expect(phoneThird.cursor).toBe(phoneSecond.cursor);
  });

  it('never gives the events of another account', async () => {
    await invite(api, 'other@example.org');
    const other = await signedIn(api, 'other@example.org');
    await synced(other, { cursor: null, events: events(4, 500) });

    expect((await synced(phone, { cursor: null })).events).toEqual([]);
  });
});

describe('restore (SWR-API-066)', () => {
  it('gives a new device all answer events, the settings and the entitlements of the account', async () => {
    const all = events(30);
    await synced(phone, { cursor: null, events: all, settings });
    const newDevice = await signedIn(api, 'tester@example.org');

    const restore = await synced(newDevice, { cursor: null });

    expect(restore.events).toEqual(all);
    expect(restore.settings).toEqual(settings);
    expect(restore.entitlements).toEqual([{ package: 'se-b', endsOn: '2027-06-30' }]);
  });
});

describe('settings (SWR-API-068)', () => {
  it('TC-API-037 brings every setting from one device to another, and keeps the newest change', async () => {
    const phoneFirst = await synced(phone, { cursor: null, settings });
    expect(phoneFirst.settings).toEqual(settings);
    const tabletFirst = await synced(tablet, { cursor: null });
    expect(tabletFirst.settings).toEqual(settings);

    // An older change from the tablet does not overwrite the newer one from the phone.
    const older = {
      values: { interfaceLanguage: 'sv', secondaryLanguage: null },
      changedAt: settings.changedAt - 1,
    };
    const tabletSecond = await synced(tablet, { cursor: tabletFirst.cursor, settings: older });
    expect(tabletSecond.settings).toBeNull();
    const [stored] = await api.db.select().from(schema.settings);
    expect(stored?.values).toEqual(settings.values);

    const newer = { ...older, changedAt: now.getTime() };
    await synced(tablet, { cursor: tabletSecond.cursor, settings: newer });
    expect((await synced(phone, { cursor: phoneFirst.cursor })).settings).toEqual(newer);
  });
});

describe('the answers of the first questions (SWR-API-106)', () => {
  const profile = {
    values: {
      name: 'Amina',
      picture: 'scarf',
      licence: 'B',
      level: 'some',
      testDate: '2027-03-14',
    },
    changedAt: now.getTime() - 60_000,
  } as const;

  it('TC-API-062 keeps the answers with the account, takes the newest change, refuses other values and deletes them with the account', async () => {
    const phoneFirst = await synced(phone, { cursor: null, profile });
    expect(phoneFirst.profile).toEqual(profile);
    // The second device gets the answers at its restore.
    const tabletFirst = await synced(tablet, { cursor: null });
    expect(tabletFirst.profile).toEqual(profile);

    // The tablet changes one answer later; an older change from the phone loses.
    const newer = { values: { ...profile.values, level: 'soon' }, changedAt: now.getTime() };
    await synced(tablet, { cursor: tabletFirst.cursor, profile: newer });
    const older = { values: { ...profile.values, name: 'Old' }, changedAt: profile.changedAt - 1 };
    const phoneSecond = await synced(phone, { cursor: phoneFirst.cursor, profile: older });
    expect(phoneSecond.profile).toEqual(newer);
    expect((await synced(tablet, { cursor: null })).profile).toEqual(newer);

    // An answer that the learner has not given is null, also when the device leaves it out.
    const someAnswers = { values: { name: 'Noah' }, changedAt: now.getTime() + 1 };
    expect((await synced(phone, { cursor: null, profile: someAnswers })).profile).toEqual({
      values: { name: 'Noah', picture: null, licence: null, level: null, testDate: null },
      changedAt: someAnswers.changedAt,
    });

    const outside = [
      { picture: 'photo.jpg' },
      { licence: 'A' },
      { level: 'expert' },
      { name: 'A'.repeat(41) },
      { testDate: '14 March 2027' },
    ];
    for (const values of outside) {
      const response = await syncAs(phone, {
        cursor: null,
        profile: { values: { ...profile.values, ...values }, changedAt: now.getTime() + 2 },
      });
      expect(response.status, JSON.stringify(values)).toBe(400);
    }
    expect((await synced(tablet, { cursor: null })).profile?.values.name).toBe('Noah');

    await api.db.delete(schema.users).where(eq(schema.users.email, 'tester@example.org'));
    expect(await api.db.select().from(schema.profiles)).toEqual([]);
  });

  it('accepts a name of 40 characters', async () => {
    const values = { ...profile.values, name: 'A'.repeat(40) };
    const answer = await synced(phone, { cursor: null, profile: { ...profile, values } });
    expect(answer.profile?.values.name).toBe('A'.repeat(40));
  });
});

describe('entitlements in every sync (SWR-API-007)', () => {
  it('TC-API-006 lists the valid entitlement with its package and end date, and not the expired one', async () => {
    const [account] = await api.db
      .select()
      .from(schema.users)
      .where(eq(schema.users.email, 'tester@example.org'));
    if (account === undefined) throw new Error('No account.');
    await api.db.insert(schema.entitlements).values({
      userId: account.id,
      package: 'se-am',
      source: 'invitation',
      startsAt: new Date(now.getTime() - 30 * day),
      endsOn: '2027-02-09',
      createdAt: new Date(now.getTime() - 30 * day),
    });

    for (const body of [{ cursor: null }, { cursor: null, events: events(1) }]) {
      expect((await synced(phone, body)).entitlements).toEqual([
        { package: 'se-b', endsOn: '2027-06-30' },
      ]);
    }
  });

  it('TC-API-058 stops listing an entitlement that the business owner ended, and keeps the account and its answers', async () => {
    await synced(phone, { cursor: null, events: events(5) });
    const owner = await staffSignedIn(api, 'owner@example.org');
    const [entitlement] = await api.db.select().from(schema.entitlements);
    if (entitlement === undefined) throw new Error('No entitlement.');

    const ended = await adminRequest(api, owner, 'POST', `/entitlements/${entitlement.id}/end`);
    expect(ended.status).toBe(200);

    const after = await synced(phone, { cursor: null });
    expect(after.entitlements).toEqual([]);
    expect(after.events).toHaveLength(5);
    expect(await storedEvents()).toHaveLength(5);
  });
});

describe('refusals', () => {
  it('needs a session, valid events, at most 1000 at a time, and no time in the future', async () => {
    expect((await syncAs(null, { cursor: null })).status).toBe(401);
    const [event] = events(1);
    if (event === undefined) throw new Error('No event.');
    for (const wrong of [
      { cursor: null, events: [{ ...event, id: 'not-a-uuid' }] },
      { cursor: null, events: [{ ...event, questionVersion: 0 }] },
      { cursor: null, events: events(1001) },
      { cursor: -1 },
      {
        cursor: null,
        settings: { values: { interfaceLanguage: 'de', secondaryLanguage: null }, changedAt: 1 },
      },
      { cursor: null, events: [{ ...event, answeredAt: now.getTime() + 2 * day }] },
    ]) {
      expect((await syncAs(phone, wrong)).status).toBe(400);
    }
    expect(await storedEvents()).toEqual([]);
  });
});
