// The pilot's surveys and the reason after a break on the device (WP-035):
// what a sync brings, what the app shows once, and what the replies send,
// first with a fake API and then against the API on PGlite.
import { schema } from '@teoriproffs/api';
import { adminRequest, invite, signedIn, staffSignedIn, testApi } from '@teoriproffs/api/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  breakMs,
  dismissUnrepliedSurveys,
  giveStopReason,
  httpConnection,
  lastUse,
  markSurveyShown,
  migrate,
  noteUse,
  replyToSurvey,
  surveyToShow,
  syncWithApi,
  waitingReports,
  type Database,
  type DeviceSurvey,
  type SettingsPort,
  type SyncConnection,
  type SyncResponseBody,
} from '../src/index.ts';

import { memoryDatabase } from './sqlite.ts';

// The tests against the API start it on a new PGlite database, which can
// take several seconds on a busy machine.
vi.setConfig({ testTimeout: 60_000, hookTimeout: 60_000 });

const databases: (Database & { close(): void })[] = [];

afterEach(() => {
  for (const db of databases.splice(0)) db.close();
});

function newStore(): Database {
  const db = memoryDatabase();
  databases.push(db);
  migrate(db);
  return db;
}

const start = Date.UTC(2027, 2, 10, 9);
const random = new Uint8Array(10).fill(3);
const clock = (now = start) => ({ now, random: crypto.getRandomValues(new Uint8Array(10)) });

const survey: DeviceSurvey = {
  id: '0195b3a2-0000-7000-8000-000000000001',
  endsOn: '2027-03-31',
  questions: [
    { kind: 'single-choice', text: 'Would you pay for the app?', options: ['Yes', 'No'] },
    { kind: 'rating', text: 'How good is the app?' },
    { kind: 'free-text', text: 'What should be better?' },
  ],
};

/** An app start on the day, after the syncs of the test. */
const at = (today: string) => ({ today, startedAt: Number.MAX_SAFE_INTEGER });

const noSettings: SettingsPort = { local: () => null, apply: () => undefined };

/** A fake API whose sync gives the survey, and which takes every report. */
function fakeApi(given: { survey?: unknown }) {
  const delivered: unknown[] = [];
  const connection: SyncConnection = {
    sync: () =>
      Promise.resolve({
        cursor: 1,
        confirmed: [],
        events: [],
        settings: null,
        entitlements: [],
        ...given,
      } as SyncResponseBody),
    deliver: (report) => {
      delivered.push({ kind: report.kind, ...report.report });
      return Promise.resolve('sent');
    },
  };
  return { connection, delivered };
}

const syncVia = (db: Database, connection: SyncConnection, now = start) =>
  syncWithApi(db, connection, noSettings, () => now);

describe('a survey on the device (SWR-APP-120)', () => {
  it('waits for the app start after the sync that brought it, shows once and sends one reply', async () => {
    const db = newStore();
    const { connection, delivered } = fakeApi({ survey });
    expect(surveyToShow(db, at('2027-03-10'))).toBeUndefined();

    await syncVia(db, connection);
    expect(surveyToShow(db, at('2027-03-10'))).toEqual(survey);

    markSurveyShown(db, survey.id);
    // The API gives the survey until the reply reaches it, and the app does
    // not show it again meanwhile.
    await syncVia(db, connection);
    expect(surveyToShow(db, at('2027-03-10'))).toBeUndefined();

    replyToSurvey(db, survey.id, [0, 4, null], clock(start + 1000));
    replyToSurvey(db, survey.id, null, clock(start + 2000));
    expect(waitingReports(db)).toMatchObject([
      {
        kind: 'survey-reply',
        report: { surveyId: survey.id, answers: [0, 4, null], repliedAt: start + 1000 },
      },
    ]);
    await syncVia(db, fakeApi({ survey: null }).connection);
    expect(waitingReports(db)).toEqual([]);
    expect(delivered).toEqual([]);
  });

  it('keeps a survey that a sync brought while the app ran for the next start', async () => {
    const db = newStore();
    await syncVia(db, fakeApi({ survey }).connection, start + 5000);
    expect(surveyToShow(db, { today: '2027-03-10', startedAt: start })).toBeUndefined();
    expect(surveyToShow(db, { today: '2027-03-10', startedAt: start + 60_000 })).toEqual(survey);
  });

  it('dismisses a survey that the app showed without a reply when the app starts again', () => {
    const db = newStore();
    const { connection } = fakeApi({ survey });
    return syncVia(db, connection).then(() => {
      markSurveyShown(db, survey.id);
      expect(dismissUnrepliedSurveys(db, clock(start + 5000))).toBe(1);
      expect(dismissUnrepliedSurveys(db, clock(start + 6000))).toBe(0);
      expect(waitingReports(db)).toMatchObject([
        {
          kind: 'survey-reply',
          report: { surveyId: survey.id, answers: null, repliedAt: start + 5000 },
        },
      ]);
    });
  });

  it('drops a waiting survey that the API no longer gives, and keeps one that the app showed', async () => {
    const db = newStore();
    await syncVia(db, fakeApi({ survey }).connection);
    await syncVia(db, fakeApi({ survey: null }).connection);
    expect(surveyToShow(db, at('2027-03-10'))).toBeUndefined();

    const second = { ...survey, id: '0195b3a2-0000-7000-8000-000000000002' };
    await syncVia(db, fakeApi({ survey: second }).connection);
    markSurveyShown(db, second.id);
    await syncVia(db, fakeApi({ survey: null }).connection);
    expect(dismissUnrepliedSurveys(db, clock())).toBe(1);
  });

  it('keeps the survey when the response of an older API has no survey field', async () => {
    const db = newStore();
    await syncVia(db, fakeApi({ survey }).connection);
    await syncVia(db, fakeApi({}).connection);
    expect(surveyToShow(db, at('2027-03-10'))).toEqual(survey);
  });

  it('shows no survey after its last day, and stores none that the app cannot show', async () => {
    const db = newStore();
    await syncVia(db, fakeApi({ survey }).connection);
    expect(surveyToShow(db, at('2027-03-31'))).toEqual(survey);
    expect(surveyToShow(db, at('2027-04-01'))).toBeUndefined();

    for (const malformed of [
      { ...survey, endsOn: 'next week' },
      { ...survey, questions: [] },
      { ...survey, questions: [{ kind: 'single-choice', text: 'Which?', options: [1, 2] }] },
      { ...survey, questions: [{ kind: 'slider', text: 'How much?' }] },
      'a survey',
    ]) {
      const other = newStore();
      await syncVia(other, fakeApi({ survey: malformed }).connection);
      expect(surveyToShow(other, at('2027-03-10'))).toBeUndefined();
    }
  });
});

describe('the last use of the app and the reasons for a break (SWR-APP-121)', () => {
  it('remembers the last use', () => {
    const db = newStore();
    expect(lastUse(db)).toBeUndefined();
    noteUse(db, start);
    noteUse(db, start + breakMs);
    expect(lastUse(db)).toBe(start + breakMs);
  });

  it('queues the reasons in a fixed order with the text trimmed to 500 characters, and sends no skip', () => {
    const db = newStore();
    expect(
      giveStopReason(db, { occasion: 'break', reasons: [], text: '   ' }, clock()),
    ).toBeUndefined();
    expect(waitingReports(db)).toEqual([]);

    const reason = giveStopReason(
      db,
      {
        occasion: 'break',
        reasons: ['something-else', 'took-a-break', 'took-a-break'],
        text: ` ${'x'.repeat(600)} `,
      },
      { now: start, random },
    );
    expect(reason?.id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    );
    expect(reason).toEqual({
      id: reason?.id,
      occasion: 'break',
      reasons: ['took-a-break', 'something-else'],
      text: 'x'.repeat(500),
      givenAt: start,
    });
    expect(waitingReports(db)).toMatchObject([{ kind: 'stop-reason', report: reason }]);
  });
});

describe('the replies against the API', () => {
  it('TC-APP-091 and TC-APP-092: the survey reaches the device, and the replies reach the API under the analytics ID', async () => {
    const api = await testApi();
    try {
      await invite(api, 'tester@example.org', { accessEndsOn: '2099-06-30' });
      const token = await signedIn(api, 'tester@example.org');
      const owner = await staffSignedIn(api, 'owner@example.org');
      const created = await adminRequest(api, owner, 'POST', '/surveys', {
        name: 'Pilot week 4',
        questions: survey.questions,
        endsOn: '2099-12-31',
      });
      expect(created.status).toBe(201);
      const { id } = ((await created.json()) as { survey: { id: string } }).survey;

      const connection = httpConnection({
        apiUrl: 'http://localhost',
        token,
        fetch: (url, init) => Promise.resolve(api.app.request(url, init)),
      });
      const db = newStore();
      const now = Date.now();
      await syncWithApi(db, connection, noSettings, () => now);
      const shown = surveyToShow(db, at('2027-03-10'));
      expect(shown).toEqual({ id, endsOn: '2099-12-31', questions: survey.questions });

      markSurveyShown(db, id);
      replyToSurvey(db, id, [1, 5, ' Fewer ads '], clock(now));
      giveStopReason(
        db,
        { occasion: 'break', reasons: ['took-a-break'], text: 'Exams at school' },
        clock(now),
      );
      const outcome = await syncWithApi(db, connection, noSettings, () => now);
      expect(outcome.reportsSent).toBe(2);
      expect(waitingReports(db)).toEqual([]);

      const [user] = await api.db.select().from(schema.users);
      const replies = await api.db.select().from(schema.surveyReplies);
      expect(replies).toMatchObject([
        { surveyId: id, analyticsId: user?.analyticsId, answers: [1, 5, 'Fewer ads'] },
      ]);
      const reasons = await api.db.select().from(schema.stopReasons);
      expect(reasons).toMatchObject([
        {
          analyticsId: user?.analyticsId,
          occasion: 'break',
          reasons: ['took-a-break'],
          text: 'Exams at school',
        },
      ]);

      // The API gives the survey no more, and the device keeps no waiting survey.
      await syncWithApi(db, connection, noSettings, () => now);
      expect(surveyToShow(db, at('2027-03-10'))).toBeUndefined();
    } finally {
      await api.close();
    }
  });
});
