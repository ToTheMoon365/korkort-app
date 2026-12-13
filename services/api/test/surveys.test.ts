// Surveys and the reasons for stopping in the API (WP-035): the business
// owner creates a survey for a group (SWR-ADM-013), the sync gives it to
// each account of the group that has not replied (SWR-API-072), and the
// answers (SWR-API-073) and the reasons for stopping (SWR-API-074) are
// stored under the analytics ID only. The admin reads the results
// (SWR-ADM-014, SWR-ADM-015).
import { randomUUID } from 'node:crypto';

import { eq } from 'drizzle-orm';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { schema, type StopReasonSummary, type SurveyResults } from '../src/index.ts';

import { adminRequest, invite, signedIn, staffSignedIn, testApi, type TestApi } from './harness.ts';

// 10:00 in Stockholm on 10 February 2027.
const now = new Date('2027-02-10T09:00:00Z');
const day = 24 * 60 * 60 * 1000;

let api: TestApi;
let owner: string;

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'], now });
  api = await testApi();
  owner = await staffSignedIn(api, 'owner@example.org');
});

afterEach(async () => {
  vi.useRealTimers();
  await api.close();
});

/** Signs in a learner whose account was opened on the day, in Swedish time. */
async function learnerOpenedOn(email: string, openedAt = now): Promise<string> {
  await invite(api, email);
  const token = await signedIn(api, email);
  await api.db
    .update(schema.users)
    .set({ createdAt: openedAt })
    .where(eq(schema.users.email, email));
  return token;
}

/** Sends what the app sends, with the learner's session. */
function send(token: string, route: string, body: unknown) {
  return api.app.request(`/api${route}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
  });
}

/** The survey that the learner's next sync gives, or null. */
async function syncedSurvey(token: string): Promise<{ id: string } | null> {
  const response = await send(token, '/sync', { cursor: null, events: [], settings: null });
  expect(response.status).toBe(200);
  return ((await response.json()) as { survey: { id: string } | null }).survey;
}

const questions = [
  {
    kind: 'single-choice',
    text: 'Skulle du betala för appen?',
    options: ['Ja', 'Kanske', 'Nej'],
    wouldPay: [0],
  },
  { kind: 'rating', text: 'Vilket betyg ger du appen?', appRating: true },
  { kind: 'free-text', text: 'Vad ska vi göra bättre?' },
];

/** Creates a survey through the admin route, and returns its ID. */
async function createSurvey(body: Record<string, unknown> = {}): Promise<string> {
  const response = await adminRequest(api, owner, 'POST', '/surveys', {
    name: 'Pilot week 4',
    questions,
    endsOn: '2027-02-28',
    ...body,
  });
  expect(response.status).toBe(201);
  return ((await response.json()) as { survey: { id: string } }).survey.id;
}

describe('surveys (SWR-ADM-013, SWR-API-072, SWR-API-073, SWR-ADM-014)', () => {
  it('gives a survey in the sync to each account of its group until it replies', async () => {
    // The group is the accounts opened in January, in Swedish time: 00:30 on
    // 1 February in Sweden is still 31 January in UTC, and outside it.
    const january = await learnerOpenedOn('january@example.org', new Date('2027-01-31T22:30:00Z'));
    const february = await learnerOpenedOn(
      'february@example.org',
      new Date('2027-01-31T23:30:00Z'),
    );
    const first = await createSurvey({
      accountsOpenedFrom: '2027-01-01',
      accountsOpenedTo: '2027-01-31',
    });

    expect(await syncedSurvey(january)).toEqual({
      id: first,
      endsOn: '2027-02-28',
      questions: [
        {
          kind: 'single-choice',
          text: 'Skulle du betala för appen?',
          options: ['Ja', 'Kanske', 'Nej'],
        },
        { kind: 'rating', text: 'Vilket betyg ger du appen?' },
        { kind: 'free-text', text: 'Vad ska vi göra bättre?' },
      ],
    });
    expect(await syncedSurvey(february)).toBeNull();

    // A survey for every account comes after the older one, which the
    // learner dismisses.
    vi.setSystemTime(now.getTime() + 60_000);
    const second = await createSurvey({ name: 'For everyone' });
    expect(await syncedSurvey(february)).toMatchObject({ id: second });
    expect(await syncedSurvey(january)).toMatchObject({ id: first });
    const dismissed = await send(january, '/survey-replies', {
      surveyId: first,
      answers: null,
      repliedAt: Date.now(),
    });
    expect(dismissed.status).toBe(201);
    expect(await syncedSurvey(january)).toMatchObject({ id: second });

    // A closed survey and one past its last day are not given.
    expect((await adminRequest(api, owner, 'POST', `/surveys/${second}/close`)).status).toBe(200);
    expect((await adminRequest(api, owner, 'POST', `/surveys/${second}/close`)).status).toBe(409);
    expect(await syncedSurvey(february)).toBeNull();
    vi.setSystemTime(now.getTime() + 120_000);
    const third = await createSurvey({ name: 'Short', endsOn: '2027-02-11' });
    expect(await syncedSurvey(february)).toMatchObject({ id: third });
    vi.setSystemTime(new Date('2027-02-11T23:30:00Z'));
    expect(await syncedSurvey(february)).toBeNull();

    // The survey was closed a minute after the start of the test.
    const closedAt = new Date(now.getTime() + 60_000).toISOString();
    const list = await adminRequest(api, owner, 'GET', '/surveys');
    expect(await list.json()).toMatchObject({
      surveys: [
        { id: third, name: 'Short', active: false, answered: 0, dismissed: 0 },
        { id: second, name: 'For everyone', active: false, closedAt },
        {
          id: first,
          name: 'Pilot week 4',
          accountsOpenedFrom: '2027-01-01',
          accountsOpenedTo: '2027-01-31',
          active: true,
          answered: 0,
          dismissed: 1,
        },
      ],
    });
  });

  it('stores the answers once under the analytics ID, and counts them for the admin', async () => {
    const id = await createSurvey();
    const answers: unknown[][] = [
      [0, 5, 'Fler frågor om miljö.'],
      [0, 4, null],
      [1, 4, '  Mejla mig på anna@example.com  '],
      [2, 2, null],
      [null, null, 'Bara text.'],
    ];
    for (const [index, each] of answers.entries()) {
      vi.setSystemTime(now.getTime() + index * 60_000);
      const token = await learnerOpenedOn(`learner${String(index)}@example.org`);
      const reply = { surveyId: id, answers: each, repliedAt: Date.now() };
      expect((await send(token, '/survey-replies', reply)).status).toBe(201);
      // A reply that the app sends again is stored once, the first one.
      const again = { ...reply, answers: [2, 1, 'Ändrat'] };
      expect((await send(token, '/survey-replies', again)).status).toBe(201);
    }

    const response = await adminRequest(api, owner, 'GET', `/surveys/${id}`);
    expect(response.status).toBe(200);
    const results = (await response.json()) as SurveyResults;
    expect(results.survey).toMatchObject({ answered: 5, dismissed: 0 });
    expect(results.questions).toEqual([
      {
        kind: 'single-choice',
        text: 'Skulle du betala för appen?',
        answers: 4,
        options: [
          { option: 'Ja', count: 2 },
          { option: 'Kanske', count: 1 },
          { option: 'Nej', count: 1 },
        ],
      },
      {
        kind: 'rating',
        text: 'Vilket betyg ger du appen?',
        answers: 4,
        counts: [0, 1, 0, 2, 1],
        mean: 3.75,
      },
      {
        kind: 'free-text',
        text: 'Vad ska vi göra bättre?',
        texts: [
          { text: 'Bara text.', repliedAt: new Date(now.getTime() + 4 * 60_000).toISOString() },
          {
            text: 'Mejla mig på [removed]',
            repliedAt: new Date(now.getTime() + 2 * 60_000).toISOString(),
          },
          {
            text: 'Fler frågor om miljö.',
            repliedAt: now.toISOString(),
          },
        ],
      },
    ]);
  });

  it('refuses answers that do not fit the survey, and surveys outside the group', async () => {
    const id = await createSurvey({ accountsOpenedFrom: '2027-02-01' });
    const token = await learnerOpenedOn('tester@example.org');
    const old = await learnerOpenedOn('old@example.org', new Date('2027-01-15T12:00:00Z'));
    const reply = (answers: unknown, extra: object = {}) => ({
      surveyId: id,
      answers,
      repliedAt: Date.now(),
      ...extra,
    });
    for (const answers of [
      [0, 5],
      [3, 5, null],
      [0, 6, null],
      [0, 0, null],
      ['Ja', 5, null],
      [0, 5, 7],
      [null, null, '   '],
      [null, null, null],
      [0, 5, 'x'.repeat(501)],
    ]) {
      expect((await send(token, '/survey-replies', reply(answers))).status).toBe(400);
    }
    expect(
      (await send(token, '/survey-replies', reply(null, { repliedAt: Date.now() + 2 * day })))
        .status,
    ).toBe(400);
    expect(
      (await send(token, '/survey-replies', reply(null, { surveyId: randomUUID() }))).status,
    ).toBe(404);
    expect((await send(old, '/survey-replies', reply(null))).status).toBe(404);
    expect(await api.db.select().from(schema.surveyReplies)).toEqual([]);
    expect((await adminRequest(api, owner, 'GET', `/surveys/${randomUUID()}`)).status).toBe(404);
    expect((await adminRequest(api, owner, 'GET', '/surveys/not-an-id')).status).toBe(404);
  });

  it('refuses a malformed survey, and shows the surveys only to staff', async () => {
    const body = { name: 'Pilot', questions, endsOn: '2027-02-28' };
    for (const malformed of [
      { ...body, questions: [] },
      { ...body, questions: Array.from({ length: 6 }, () => questions[2]) },
      { ...body, questions: [{ ...questions[0], wouldPay: [3] }] },
      { ...body, questions: [{ ...questions[0], wouldPay: [0, 0] }] },
      { ...body, questions: [questions[1], questions[1]] },
      { ...body, questions: [{ kind: 'single-choice', text: 'Ja?', options: ['Ja'] }] },
      { ...body, questions: [{ kind: 'scale', text: 'Hur?' }] },
      { ...body, endsOn: '2027-02-09' },
      { ...body, accountsOpenedFrom: '2027-02-01', accountsOpenedTo: '2027-01-31' },
      { ...body, name: '' },
      { ...body, extra: true },
    ]) {
      expect((await adminRequest(api, owner, 'POST', '/surveys', malformed)).status).toBe(400);
    }
    expect(await api.db.select().from(schema.surveys)).toEqual([]);

    const learner = await learnerOpenedOn('tester@example.org');
    expect((await adminRequest(api, learner, 'POST', '/surveys', body)).status).toBe(403);
    expect((await adminRequest(api, learner, 'GET', '/surveys')).status).toBe(403);
    expect((await adminRequest(api, learner, 'GET', '/stop-reasons')).status).toBe(403);
  });
});

describe('the reasons for stopping (SWR-API-074, SWR-ADM-015)', () => {
  it('stores each answer once under the analytics ID, and counts the reasons', async () => {
    const token = await learnerOpenedOn('tester@example.org');
    const answers = [
      { reasons: ['took-a-break'], text: '' },
      { reasons: ['took-a-break', 'something-else'], text: 'Jobbet tog all tid.' },
      { reasons: ['passed-the-test'], text: '' },
      { reasons: [], text: 'Ring mig på 070-123 45 67' },
      { reasons: ['other-app-or-book', 'did-not-help'], text: '' },
    ];
    for (const [index, each] of answers.entries()) {
      const answer = {
        id: randomUUID(),
        occasion: 'break',
        ...each,
        givenAt: now.getTime() + index * 60_000,
      };
      expect((await send(token, '/stop-reasons', answer)).status).toBe(201);
      expect((await send(token, '/stop-reasons', answer)).status).toBe(201);
    }

    const response = await adminRequest(api, owner, 'GET', '/stop-reasons');
    expect(response.status).toBe(200);
    expect((await response.json()) as StopReasonSummary).toEqual({
      answers: 5,
      reasons: [
        { reason: 'passed-the-test', count: 1 },
        { reason: 'took-a-break', count: 2 },
        { reason: 'did-not-help', count: 1 },
        { reason: 'other-app-or-book', count: 1 },
        { reason: 'something-else', count: 1 },
      ],
      texts: [
        {
          text: 'Ring mig på [removed]',
          occasion: 'break',
          givenAt: new Date(now.getTime() + 3 * 60_000).toISOString(),
        },
        {
          text: 'Jobbet tog all tid.',
          occasion: 'break',
          givenAt: new Date(now.getTime() + 60_000).toISOString(),
        },
      ],
    });
  });

  it('refuses a skip, an unknown reason and a reason named twice', async () => {
    const token = await learnerOpenedOn('tester@example.org');
    const answer = { id: randomUUID(), occasion: 'break', givenAt: now.getTime() };
    for (const malformed of [
      { ...answer, reasons: [], text: '  ' },
      { ...answer, reasons: ['too-expensive'], text: '' },
      { ...answer, reasons: ['took-a-break', 'took-a-break'], text: '' },
      { ...answer, reasons: ['took-a-break'], text: 'x'.repeat(501) },
      { ...answer, occasion: 'holiday', reasons: ['took-a-break'], text: '' },
      { ...answer, reasons: ['took-a-break'], text: '', givenAt: now.getTime() + 2 * day },
    ]) {
      expect((await send(token, '/stop-reasons', malformed)).status).toBe(400);
    }
    const unsigned = await api.app.request('/api/stop-reasons', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ ...answer, reasons: ['took-a-break'], text: '' }),
    });
    expect(unsigned.status).toBe(401);
    expect(await api.db.select().from(schema.stopReasons)).toEqual([]);
  });
});

describe('the pseudonymous survey data (SWR-API-070, SWR-API-073, PD-016)', () => {
  it('TC-API-039 keeps no account ID, name, email address or other text of the learner with the answers', async () => {
    const id = await createSurvey();
    const learners = ['ada@example.org', 'bo@example.org', 'cy@example.org'];
    for (const [index, email] of learners.entries()) {
      const token = await learnerOpenedOn(email);
      await send(token, '/survey-replies', {
        surveyId: id,
        answers: [index % 3, 4, `Svar ${String(index)}`],
        repliedAt: Date.now(),
      });
      await send(token, '/stop-reasons', {
        id: randomUUID(),
        occasion: 'break',
        reasons: ['took-a-break'],
        text: `Paus ${String(index)}`,
        givenAt: Date.now(),
      });
      const session = randomUUID();
      await send(token, '/app-sessions', {
        id: session,
        startedAt: Date.now(),
        appVersion: '0.1.0',
        platform: 'android',
        osVersion: '35',
      });
      await send(token, '/crash-reports', {
        id: randomUUID(),
        sessionId: session,
        occurredAt: Date.now(),
        fatal: true,
        appVersion: '0.1.0',
        platform: 'android',
        osVersion: '35',
        errorName: 'TypeError',
        message: 'x is undefined',
        stack: 'at f (index.js:1:1)',
      });
      // Text that the learner writes elsewhere in the app.
      await send(token, '/error-reports', {
        questionId: 'se-b-q-0001',
        contentVersion: 1,
        contentLanguage: 'sv',
        category: 'explanation',
        comment: `Min egen kommentar ${String(index)}`,
      });
    }
    expect(await api.db.select().from(schema.errorReports)).toHaveLength(3);
    expect(await api.db.select().from(schema.crashReports)).toHaveLength(3);
    const accounts = await api.db.select().from(schema.users);
    const tables = JSON.stringify([
      await api.db.select().from(schema.surveyReplies),
      await api.db.select().from(schema.stopReasons),
      await api.db.select().from(schema.appSessions),
      await api.db.select().from(schema.crashReports),
    ]);
    for (const account of accounts) {
      expect(tables).not.toContain(account.id);
      expect(tables).not.toContain(account.email);
      expect(tables).not.toContain(account.name === '' ? account.email : account.name);
    }
    expect(tables).not.toMatch(/@example\.org|Min egen kommentar/);
    for (const email of learners) {
      const account = accounts.find((each) => each.email === email);
      expect(tables).toContain(account?.analyticsId);
    }
  });

  it('forgets the free texts and the analytics ID when the account is deleted', async () => {
    const id = await createSurvey();
    const token = await learnerOpenedOn('tester@example.org');
    await send(token, '/survey-replies', {
      surveyId: id,
      answers: [1, 3, 'Min egen text'],
      repliedAt: Date.now(),
    });
    await send(token, '/stop-reasons', {
      id: randomUUID(),
      occasion: 'break',
      reasons: ['did-not-help'],
      text: 'Mina egna ord',
      givenAt: Date.now(),
    });

    await api.db.delete(schema.users).where(eq(schema.users.email, 'tester@example.org'));
    expect(await api.db.select().from(schema.surveyReplies)).toEqual([
      expect.objectContaining({ analyticsId: null, answers: [1, 3, null] }),
    ]);
    expect(await api.db.select().from(schema.stopReasons)).toEqual([
      expect.objectContaining({ analyticsId: null, reasons: ['did-not-help'], text: '' }),
    ]);
    const results = await adminRequest(api, owner, 'GET', `/surveys/${id}`);
    expect(await results.json()).toMatchObject({
      survey: { answered: 1 },
      questions: [{ answers: 1 }, { answers: 1, mean: 3 }, { texts: [] }],
    });
  });
});
