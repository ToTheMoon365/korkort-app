// Error reports and official results (WP-023): what the app sends, and how
// the admin handles the error reports.
import { eq } from 'drizzle-orm';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { schema, type ErrorReportView } from '../src/index.ts';

import { adminRequest, invite, signedIn, staffSignedIn, testApi, type TestApi } from './harness.ts';

// 10:00 in Stockholm on 10 February 2027.
const now = new Date('2027-02-10T09:00:00Z');
const hour = 60 * 60 * 1000;
const day = 24 * hour;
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

const report = {
  questionId: 'se-b-q-0007',
  contentVersion: 2,
  contentLanguage: 'so',
  category: 'translation',
  comment: '  The Somali stem says left, but the image shows right.  ',
} as const;

async function reports(): Promise<ErrorReportView[]> {
  const response = await adminRequest(api, owner, 'GET', '/error-reports');
  expect(response.status).toBe(200);
  return ((await response.json()) as { reports: ErrorReportView[] }).reports;
}

async function setState(id: string, state: string) {
  return adminRequest(api, owner, 'POST', `/error-reports/${id}/state`, { state });
}

describe('error reports (SWR-API-001, SWR-API-002)', () => {
  it('TC-API-001 stores a report as new and records each change of state with its time', async () => {
    const response = await send('/error-reports', report);
    expect(response.status).toBe(201);
    const { id } = (await response.json()) as { id: string };

    const [stored] = await api.db.select().from(schema.errorReports);
    const [account] = await api.db
      .select()
      .from(schema.users)
      .where(eq(schema.users.email, 'tester@example.org'));
    expect(stored).toMatchObject({
      id,
      questionId: 'se-b-q-0007',
      contentVersion: 2,
      contentLanguage: 'so',
      category: 'translation',
      comment: 'The Somali stem says left, but the image shows right.',
      analyticsId: account?.analyticsId,
      reportedAt: now,
      state: 'new',
    });
    // The report names the account by its analytics ID only, never by its ID.
    expect(stored?.analyticsId).not.toBe(account?.id);

    vi.setSystemTime(now.getTime() + 2 * hour);
    expect((await setState(id, 'accepted')).status).toBe(200);
    vi.setSystemTime(now.getTime() + 30 * hour);
    const fixed = await setState(id, 'fixed');
    expect(fixed.status).toBe(200);
    expect(((await fixed.json()) as { report: ErrorReportView }).report).toMatchObject({
      state: 'fixed',
      resolvedAt: new Date(now.getTime() + 30 * hour).toISOString(),
      overdue: false,
    });

    const changes = await api.db
      .select({
        state: schema.errorReportChanges.state,
        changedAt: schema.errorReportChanges.changedAt,
      })
      .from(schema.errorReportChanges)
      .orderBy(schema.errorReportChanges.changedAt);
    expect(changes).toEqual([
      { state: 'accepted', changedAt: new Date(now.getTime() + 2 * hour) },
      { state: 'fixed', changedAt: new Date(now.getTime() + 30 * hour) },
    ]);
  });

  it('takes a report without a comment, and refuses one that the app could not send', async () => {
    // JSON leaves out a comment that is undefined, as the app sends a report without one.
    expect((await send('/error-reports', { ...report, comment: undefined })).status).toBe(201);

    for (const wrong of [
      { ...report, category: 'spelling' },
      { ...report, comment: 'x'.repeat(501) },
      { ...report, contentLanguage: 'de' },
      { ...report, contentVersion: 0 },
      { ...report, questionId: 'Not an ID' },
    ]) {
      expect((await send('/error-reports', wrong)).status).toBe(400);
    }
    expect(await api.db.select().from(schema.errorReports)).toHaveLength(1);
  });

  it('stores a report once when the app sends it again with the same ID (SWR-APP-054)', async () => {
    // The device gave the report this ID, and the API's first response was lost.
    const id = '0193b2c4-0000-7000-8000-000000000001';
    for (let attempt = 1; attempt <= 2; attempt += 1) {
      const response = await send('/error-reports', { ...report, id });
      expect(response.status).toBe(201);
      expect(await response.json()).toEqual({ id });
    }

    expect(await api.db.select({ id: schema.errorReports.id }).from(schema.errorReports)).toEqual([
      { id },
    ]);
    expect((await send('/error-reports', { ...report, id: 'report-1' })).status).toBe(400);
  });

  it('needs the learner to be signed in', async () => {
    expect((await send('/error-reports', report, null)).status).toBe(401);
    expect((await send('/error-reports', report, 'not-a-token')).status).toBe(401);
  });
});

describe('the deletion of an account (PD-015)', () => {
  it('keeps its error reports without the analytics ID and the comment', async () => {
    await send('/error-reports', report);
    await api.db.delete(schema.users).where(eq(schema.users.email, 'tester@example.org'));

    expect(await api.db.select().from(schema.errorReports)).toEqual([
      expect.objectContaining({ questionId: 'se-b-q-0007', analyticsId: null, comment: '' }),
    ]);
  });
});

describe('the error reports in the admin (SWR-ADM-004 to SWR-ADM-006)', () => {
  it('lists the reports newest first, with their resolution and the ones open for more than 7 days', async () => {
    await api.db.insert(schema.errorReports).values({
      ...report,
      comment: 'Old',
      analyticsId: null,
      reportedAt: new Date(now.getTime() - 8 * day),
    });
    await api.db.insert(schema.errorReports).values({
      ...report,
      comment: 'Six days',
      analyticsId: null,
      reportedAt: new Date(now.getTime() - 6 * day),
    });
    const newest = (await (await send('/error-reports', { ...report, comment: 'New' })).json()) as {
      id: string;
    };
    const rejected = await setState(newest.id, 'rejected');
    expect(rejected.status).toBe(200);

    const list = await reports();
    expect(list.map(({ comment, state, overdue }) => ({ comment, state, overdue }))).toEqual([
      { comment: 'New', state: 'rejected', overdue: false },
      { comment: 'Six days', state: 'new', overdue: false },
      { comment: 'Old', state: 'new', overdue: true },
    ]);
    expect(list[0]?.resolvedAt).toBe(now.toISOString());
    expect(list[1]?.resolvedAt).toBeNull();
    expect(Object.keys(list[0] ?? {}).sort()).toEqual([
      'category',
      'comment',
      'contentLanguage',
      'contentVersion',
      'id',
      'overdue',
      'questionId',
      'reportedAt',
      'resolvedAt',
      'state',
    ]);
  });

  it('refuses another state, the same state, an unknown report and an account that is not staff', async () => {
    const { id } = (await (await send('/error-reports', report)).json()) as { id: string };

    expect((await setState(id, 'new')).status).toBe(400);
    expect((await setState(id, 'accepted')).status).toBe(200);
    expect((await setState(id, 'accepted')).status).toBe(409);
    expect((await setState(crypto.randomUUID(), 'fixed')).status).toBe(404);
    expect((await adminRequest(api, learner, 'GET', '/error-reports')).status).toBe(403);
  });
});

describe('official results (SWR-API-004)', () => {
  const result = {
    testDate: '2027-02-08',
    licenceCategory: 'B',
    attempt: 2,
    passed: true,
    readiness: 81,
  };

  it('TC-API-003 stores the date, category, attempt, result, readiness estimate and time', async () => {
    const response = await send('/official-results', result);
    expect(response.status).toBe(201);

    const [account] = await api.db
      .select()
      .from(schema.users)
      .where(eq(schema.users.email, 'tester@example.org'));
    expect(await api.db.select().from(schema.officialResults)).toEqual([
      {
        id: ((await response.json()) as { id: string }).id,
        userId: account?.id,
        testDate: '2027-02-08',
        licenceCategory: 'B',
        attempt: 2,
        passed: true,
        readiness: 81,
        reportedAt: now,
      },
    ]);
  });

  it('stores a result once when the app sends it again with the same ID (SWR-APP-056)', async () => {
    const id = '0193b2c4-0000-7000-8000-000000000002';
    for (let attempt = 1; attempt <= 2; attempt += 1) {
      const response = await send('/official-results', { ...result, id });
      expect(response.status).toBe(201);
      expect(await response.json()).toEqual({ id });
    }

    expect(
      await api.db.select({ id: schema.officialResults.id }).from(schema.officialResults),
    ).toEqual([{ id }]);
  });

  it('takes a result without a readiness estimate, and refuses a test date in the future', async () => {
    expect((await send('/official-results', { ...result, readiness: null })).status).toBe(201);
    expect((await send('/official-results', { ...result, testDate: '2027-02-11' })).status).toBe(
      400,
    );
    expect((await send('/official-results', { ...result, attempt: 0 })).status).toBe(400);
    expect((await send('/official-results', result, null)).status).toBe(401);
  });
});
