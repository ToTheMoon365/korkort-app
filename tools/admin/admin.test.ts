import { randomUUID } from 'node:crypto';
import { mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { addStaff, schema } from '@teoriproffs/api';
import { lastCode, sessionOf, signedIn, testApi, type TestApi } from '@teoriproffs/api/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { addressesIn, runAdmin, usage, type AdminIo } from './admin.ts';

// Each test starts the API on a new PGlite database, which can take several
// seconds on a busy machine.
vi.setConfig({ testTimeout: 30_000, hookTimeout: 30_000 });

// 10:00 in Stockholm on 10 February 2027.
const now = new Date('2027-02-10T09:00:00Z');
const day = 24 * 60 * 60 * 1000;
const apiUrl = 'https://api.teoriproffs.example';
let api: TestApi;
let folder: string;
let printed: string[];
let io: AdminIo;

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'], now });
  api = await testApi();
  await addStaff(api.db, 'owner@example.org', now);
  folder = await mkdtemp(path.join(tmpdir(), 'teoriproffs-admin-'));
  printed = [];
  io = {
    fetch: (url, init) => Promise.resolve(api.app.request(url, init)),
    // The business owner reads the code in the newest email and types it.
    ask: () => Promise.resolve(lastCode(api, 'owner@example.org')),
    print: (line) => {
      printed.push(line);
    },
    sessionFile: path.join(folder, 'teoriproffs', 'admin-session.json'),
    apiUrl,
  };
});

afterEach(async () => {
  vi.useRealTimers();
  await api.close();
  await rm(folder, { recursive: true, force: true });
});

/** Runs a command and returns its exit code and what it printed. */
async function admin(...args: string[]): Promise<{ code: number; output: string }> {
  printed = [];
  const code = await runAdmin(args, io);
  return { code, output: printed.join('\n') };
}

describe('the admin scripts (SWR-ADM-007, SWR-ADM-008)', () => {
  it('TC-ADM-002 sends the invitations, and lists them as sent, used and expired', async () => {
    expect(await admin('sign-in', 'owner@example.org')).toEqual({
      code: 0,
      output: `Signed in as owner@example.org at ${apiUrl}.`,
    });

    expect((await admin('invite', '--until', '2027-06-30', 'expired@example.org')).code).toBe(0);
    // A month later, two more testers, from a list in a file.
    vi.setSystemTime(now.getTime() + 31 * day);
    const list = path.join(folder, 'testers.txt');
    await writeFile(list, '# The second group\nused@example.org\nSent@Example.org, \n');
    const second = await admin('invite', '--until', '2027-06-30', '--file', list);
    expect(second.code).toBe(0);
    expect(second.output).toContain('2 sent, 0 not sent.');
    await signedIn(api, 'used@example.org');

    const invitations = api.mailbox.filter(
      (email) => email.subject === 'Inbjudan att testa Teoriproffs',
    );
    expect(invitations.map((email) => email.to)).toEqual([
      'expired@example.org',
      'used@example.org',
      'sent@example.org',
    ]);
    const { code, output } = await admin('invitations');
    expect(code).toBe(0);
    const rows = output.split('\n');
    expect(rows.find((row) => row.includes('expired@example.org'))).toMatch(/^expired /);
    expect(rows.find((row) => row.includes('used@example.org'))).toMatch(/^used /);
    expect(rows.find((row) => row.includes('sent@example.org'))).toMatch(/^sent /);
    expect(rows.find((row) => row.includes('expired@example.org'))).toContain('2027-02-10 10:00');
    expect(output).toContain('3 invitations: 1 sent, 1 used, 1 expired.');
  });

  it('keeps the session readable only by its owner, and signs out at the API too', async () => {
    await admin('sign-in', 'owner@example.org');
    expect((await stat(io.sessionFile)).mode & 0o777).toBe(0o600);
    const { token } = JSON.parse(await readFile(io.sessionFile, 'utf8')) as { token: string };
    expect(await sessionOf(api, token)).not.toBeNull();

    expect(await admin('sign-out')).toEqual({ code: 0, output: 'Signed out.' });
    expect(await sessionOf(api, token)).toBeNull();
    expect(await admin('invitations')).toEqual({
      code: 2,
      output: 'Sign in first: pnpm admin sign-in <email>',
    });
  });

  it('tells which addresses the email service refused', async () => {
    await admin('sign-in', 'owner@example.org');
    await api.close();
    api = await testApi({ undeliverable: ['nobody@example.org'] });
    await addStaff(api.db, 'owner@example.org', now);
    await admin('sign-in', 'owner@example.org');

    const { code, output } = await admin(
      'invite',
      '--until',
      '2027-06-30',
      'nobody@example.org',
      'anna@example.org',
    );
    expect(code).toBe(1);
    expect(output.split('\n')).toEqual([
      'Sent to anna@example.org',
      'Not sent to nobody@example.org: The email service refused nobody@example.org.',
      '1 sent, 1 not sent. The access ends after 2027-06-30.',
    ]);
  });

  it("shows the API's reason when it refuses, and the usage for a wrong command", async () => {
    await admin('sign-in', 'owner@example.org');
    expect(await admin('invite', '--until', '2027-01-31', 'anna@example.org')).toEqual({
      code: 1,
      output: 'Error: The end date of the access has passed.',
    });
    expect(await admin('invite', 'anna@example.org')).toMatchObject({ code: 2 });
    expect(await admin('help')).toEqual({ code: 2, output: usage });
    expect((await admin('invite', '--days', '3')).code).toBe(2);
  });
});

describe('signing in to the admin scripts', () => {
  it('refuses a wrong code and an account that is not a staff account', async () => {
    io.ask = () => Promise.resolve('000000');
    const wrong = await admin('sign-in', 'owner@example.org');
    expect(wrong.code).toBe(1);
    expect(wrong.output).toMatch(/^Error: \S/);

    await api.db.insert(schema.invitations).values({
      email: 'tester@example.org',
      sentAt: now,
      accessEndsOn: '2027-06-30',
    });
    io.ask = () => Promise.resolve(lastCode(api, 'tester@example.org'));
    expect((await admin('sign-in', 'tester@example.org')).code).toBe(0);
    expect(await admin('invitations')).toEqual({
      code: 1,
      output: 'Error: This account is not a staff account.',
    });
  });

  it('needs the address of the API', async () => {
    io.apiUrl = undefined;
    expect(await admin('sign-in', 'owner@example.org')).toEqual({
      code: 2,
      output: 'Usage: pnpm admin sign-in <email> --api <url>, or set TEORIPROFFS_API_URL.',
    });
    expect((await admin('sign-in', 'owner@example.org', '--api', apiUrl)).code).toBe(0);
  });
});

describe('ending given access with the admin scripts (SWR-ADM-026)', () => {
  it('ends the current access of a tester, who keeps the account', async () => {
    await admin('sign-in', 'owner@example.org');
    await admin('invite', '--until', '2027-06-30', 'tester@example.org');
    const tester = await signedIn(api, 'tester@example.org');

    vi.setSystemTime(now.getTime() + day);
    const { code, output } = await admin('end-access', 'tester@example.org');
    expect(code).toBe(0);
    expect(output.split('\n')).toEqual([
      'Ended se-b from the invitation, which ran until 2027-06-30, at 2027-02-11 10:00.',
      'tester@example.org keeps the account and can sign in, but has no access.',
    ]);
    expect(await sessionOf(api, tester)).not.toBeNull();

    expect(await admin('end-access', 'tester@example.org')).toEqual({
      code: 0,
      output: 'tester@example.org has no current access to end.',
    });
    expect(await admin('end-access', 'nobody@example.org')).toEqual({
      code: 1,
      output: 'Error: There is no account with that address.',
    });
  });
});

describe('moving an account with the admin scripts (SWR-ADM-009)', () => {
  it('moves a tester to a new address, whose devices sign in again', async () => {
    await admin('sign-in', 'owner@example.org');
    await admin('invite', '--until', '2027-06-30', 'tester@example.org');
    const tester = await signedIn(api, 'tester@example.org');

    const { code, output } = await admin('move-account', 'tester@example.org', 'new@example.org');
    expect(code).toBe(0);
    expect(output.split('\n')).toEqual([
      'Moved the account of tester@example.org to new@example.org. Its access and answers stay with it.',
      '1 device sessions ended, so the tester signs in again with new@example.org.',
    ]);
    expect(await sessionOf(api, tester)).toBeNull();

    expect(await admin('move-account', 'tester@example.org', 'other@example.org')).toEqual({
      code: 1,
      output: 'Error: There is no account with the old address.',
    });
    expect(await admin('move-account', 'new@example.org')).toEqual({
      code: 2,
      output: 'Usage: pnpm admin move-account <email> <new email>',
    });
  });
});

describe("the coach's limits and costs in the admin scripts (SWR-ADM-001 to SWR-ADM-003)", () => {
  it('shows the AI cost of the month and sets the daily limit and the monthly cap', async () => {
    await admin('sign-in', 'owner@example.org');

    expect(await admin('coach')).toEqual({
      code: 0,
      output: [
        'AI cost of 2027-02: $0.00 of the cap of $36.00 (0 %), in US dollars before VAT.',
        'Daily limit: 20 coach questions per learner.',
      ].join('\n'),
    });

    expect((await admin('coach-limit', '3')).output).toContain(
      'Daily limit: 3 coach questions per learner.',
    );
    await api.db.insert(schema.coachMonths).values({ month: '2027-02', cost: 9 });
    expect((await admin('coach-cap', '12.50')).output).toContain(
      'AI cost of 2027-02: $9.00 of the cap of $12.50 (72 %), in US dollars before VAT.',
    );
  });

  it("shows the API's reason for a cap above 36 dollars, and the usage for a malformed number", async () => {
    await admin('sign-in', 'owner@example.org');

    const above = await admin('coach-cap', '40');
    expect(above.code).toBe(1);
    expect(above.output).toContain('at most 36, which is about SEK 500 with VAT (D-042)');
    expect((await admin('coach-limit', 'many')).code).toBe(2);
    expect((await admin('coach-cap', '1,5')).code).toBe(2);
    expect((await admin('coach')).output).toContain('of the cap of $36.00');
  });
});

/** Stores app sessions that started at the times, and returns their IDs. */
async function storeSessions(times: readonly Date[]): Promise<string[]> {
  const sessions = times.map((startedAt) => ({
    id: randomUUID(),
    startedAt,
    appVersion: '1.0.0',
    platform: 'android' as const,
    osVersion: '35',
  }));
  await api.db.insert(schema.appSessions).values(sessions);
  return sessions.map((session) => session.id);
}

/** Stores a crash report in the session, one that ended the app or not. */
async function storeCrash(sessionId: string, fatal: boolean) {
  await api.db.insert(schema.crashReports).values({
    id: randomUUID(),
    sessionId,
    occurredAt: now,
    fatal,
    appVersion: '1.0.0',
    platform: 'android',
    osVersion: '35',
    errorName: 'TypeError',
    message: 'undefined is not a function',
    stack: '',
  });
}

describe('the crash-free share in the admin scripts (SWR-API-075)', () => {
  it('shows the app sessions of the week, those with a crash and the share against the target', async () => {
    await admin('sign-in', 'owner@example.org');
    const hour = 60 * 60 * 1000;
    const monday = new Date('2027-02-08T00:00:00Z').getTime();
    const thisWeek = await storeSessions(
      Array.from({ length: 10 }, (_, i) => new Date(monday + i * hour)),
    );
    await storeCrash(thisWeek[0] ?? '', true);
    await storeCrash(thisWeek[1] ?? '', false);
    const lastWeek = await storeSessions(
      Array.from({ length: 200 }, (_, i) => new Date(monday - 7 * day + (i * hour) / 2)),
    );
    await storeCrash(lastWeek[0] ?? '', true);

    expect(await admin('crash-free')).toEqual({
      code: 0,
      output: [
        'Week of 2027-02-08: 10 app sessions, 1 with a crash.',
        'Crash-free: 90.0%, BELOW the target of at least 99.5% (SYS-132).',
      ].join('\n'),
    });
    expect((await admin('crash-free', '2027-02-07')).output).toBe(
      [
        'Week of 2027-02-01: 200 app sessions, 1 with a crash.',
        'Crash-free: 99.5%, which meets the target of at least 99.5% (SYS-132).',
      ].join('\n'),
    );
    expect(await admin('crash-free', '2027-01-27')).toEqual({
      code: 0,
      output: 'Week of 2027-01-25: no app sessions.',
    });
  });

  it("shows the API's reason for a date that does not exist, and the usage for a malformed one", async () => {
    await admin('sign-in', 'owner@example.org');

    expect(await admin('crash-free', '2027-02-30')).toEqual({
      code: 1,
      output: 'Error: Invalid week.',
    });
    expect((await admin('crash-free', '8 February')).code).toBe(2);
    expect((await admin('crash-free', '2027-02-08', '2027-02-15')).code).toBe(2);
  });
});

describe('surveys and reasons for stopping in the admin scripts (SWR-ADM-013 to SWR-ADM-015)', () => {
  /** Sends what the app sends, with a learner's session. */
  function send(token: string, route: string, body: object) {
    return api.app.request(`/api${route}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
      body: JSON.stringify(body),
    });
  }

  it('TC-ADM-004 shows the count per option, the mean rating and the free texts', async () => {
    await admin('sign-in', 'owner@example.org');
    const example = path.join(import.meta.dirname, 'example-survey.json');
    const created = await admin('survey-create', example);
    expect(created.code).toBe(0);
    const [first, idLine] = created.output.split('\n');
    expect(first).toBe(
      'Created the survey "Pilot exit survey" for every account, shown until 2027-03-31.',
    );
    const id = idLine?.replace('id ', '') ?? '';

    // Ten testers answer, one a minute; five of them also give reasons for stopping.
    const answers = [
      [0, 5, 'Fler bilder i frågorna.'],
      [0, 4, null],
      [0, 4, null],
      [0, 5, 'Bra förklaringar.'],
      [0, 3, null],
      [0, 4, null],
      [1, 4, null],
      [1, 3, 'Svårt att hitta provet.'],
      [2, 2, null],
      [0, 5, null],
    ];
    const reasons = [
      { reasons: ['took-a-break'], text: '' },
      { reasons: ['took-a-break', 'something-else'], text: 'Jobbet tog all tid.' },
      { reasons: ['passed-the-test'], text: '' },
      { reasons: ['other-app-or-book'], text: '' },
      { reasons: [], text: 'Mobilen gick sönder.' },
    ];
    const emails = answers.map((_, index) => `tester${String(index)}@example.org`);
    await admin('invite', '--until', '2027-06-30', ...emails);
    for (const [index, email] of emails.entries()) {
      vi.setSystemTime(now.getTime() + index * 60_000);
      const token = await signedIn(api, email);
      const reply = { surveyId: id, answers: answers[index], repliedAt: Date.now() };
      expect((await send(token, '/survey-replies', reply)).status).toBe(201);
      const reason = reasons[index];
      if (reason !== undefined) {
        const answer = { id: randomUUID(), occasion: 'break', ...reason, givenAt: Date.now() };
        expect((await send(token, '/stop-reasons', answer)).status).toBe(201);
      }
    }

    expect(await admin('survey', id)).toEqual({
      code: 0,
      output: [
        '"Pilot exit survey" for every account, shown until 2027-03-31: 10 answered, 0 dismissed.',
        '',
        '1. Skulle du betala för appen när den kommer ut? (10 answers)',
        '   Ja         7   70%',
        '   Kanske     2   20%',
        '   Nej        1   10%',
        '   Would pay: 7 of 10, 70% (D-040 asks for at least 60%).',
        '',
        '2. Vilket betyg ger du appen, från 1 till 5? (10 answers, mean 3.90)',
        '   1     0',
        '   2     1',
        '   3     2',
        '   4     4',
        '   5     3',
        '',
        '3. Vad ska vi göra bättre? (3 answers)',
        '   2027-02-10 10:07  "Svårt att hitta provet."',
        '   2027-02-10 10:03  "Bra förklaringar."',
        '   2027-02-10 10:00  "Fler bilder i frågorna."',
      ].join('\n'),
    });
    expect(await admin('stop-reasons')).toEqual({
      code: 0,
      output: [
        'Reasons for stopping in 5 answers:',
        '   Passed the test                1',
        '   Took a break                   2',
        '   The app did not help           0',
        '   Uses another app or a book     1',
        '   Something else                 1',
        '',
        "The learners' own words, the newest first:",
        '   2027-02-10 10:04  after a break  "Mobilen gick sönder."',
        '   2027-02-10 10:01  after a break  "Jobbet tog all tid."',
      ].join('\n'),
    });

    expect(await admin('survey-close', id)).toEqual({
      code: 0,
      output: 'Closed the survey "Pilot exit survey". The app no longer shows it.',
    });
    expect(await admin('surveys')).toEqual({
      code: 0,
      output: [
        '"Pilot exit survey" for every account, closed at 2027-02-10 10:09: 10 answered, 0 dismissed.',
        `  id ${id}`,
      ].join('\n'),
    });
    expect(await admin('survey-close', id)).toEqual({
      code: 1,
      output: 'Error: The survey is already closed.',
    });
  });

  it('explains what is wrong with a survey file, and lists no surveys at first', async () => {
    await admin('sign-in', 'owner@example.org');
    expect(await admin('surveys')).toEqual({ code: 0, output: 'No surveys.' });
    expect(await admin('stop-reasons')).toEqual({
      code: 0,
      output: 'No reasons for stopping yet.',
    });

    const file = path.join(folder, 'survey.json');
    await writeFile(
      file,
      JSON.stringify({ name: 'Too late', endsOn: '2027-02-09', questions: [] }),
    );
    const refused = await admin('survey-create', file);
    expect(refused.code).toBe(1);
    expect(refused.output).toContain('Error: Invalid survey.');
    expect(refused.output).toContain('→ at questions');

    await writeFile(file, '{ "name": ');
    expect((await admin('survey-create', file)).output).toMatch(
      /^Error: cannot read the survey in .*survey\.json: /,
    );
    expect((await admin('survey-create', path.join(folder, 'missing.json'))).code).toBe(2);
    expect((await admin('survey-create')).code).toBe(2);
    expect((await admin('survey', randomUUID())).output).toBe('Error: There is no such survey.');
    expect((await admin('surveys', 'all')).code).toBe(2);
  });
});

describe('the daily product metrics in the admin scripts (SWR-ADM-010)', () => {
  /** Stores the counts of a day, as the daily job does after the day. */
  async function storeDay(day: string, counts: number[]): Promise<void> {
    const [
      newAccounts = 0,
      dailyActive = 0,
      weeklyActive = 0,
      monthlyActive = 0,
      activeFree = 0,
      purchases = 0,
      paying = 0,
      cohort = 0,
      converted = 0,
    ] = counts;
    await api.db.insert(schema.dailyMetrics).values({
      day,
      newAccounts,
      dailyActive,
      weeklyActive,
      monthlyActive,
      activeFree,
      purchases,
      paying,
      cohort,
      converted,
      computedAt: now,
    });
  }

  it('TC-API-038 shows the metrics of the last 30 days and exports a period as CSV', async () => {
    await admin('sign-in', 'owner@example.org');
    await storeDay('2027-02-08', [3, 12, 30, 41, 7, 2, 5, 10, 1]);
    await storeDay('2027-02-09', [4, 15, 31, 44, 9, 0, 5, 0, 0]);
    // A day before the 30 days up to yesterday, 9 February.
    await storeDay('2027-01-10', [1, 2, 2, 2, 2, 0, 0, 3, 0]);

    expect(await admin('metrics')).toEqual({
      code: 0,
      output: [
        'The product metrics from 2027-01-11 to 2027-02-09, in Swedish days:',
        '       Day  New  DAU  WAU  MAU  Free  Bought  Paying  Cohort  Converted  Conv. %',
        '2027-02-08    3   12   30   41     7       2       5      10          1     10.0',
        '2027-02-09    4   15   31   44     9       0       5       0          0        -',
        '',
        'DAU, WAU, MAU: accounts with an app session on the day, in the 7 days and in the 30 days up to it.',
        'Free: accounts of the DAU without access. Bought: purchases on the day.',
        'Paying: accounts with paid access at the end of the day.',
        'Cohort: accounts opened 30 days before the day without given access.',
        'Converted: accounts of the cohort that bought within 30 days of opening.',
        'Conversion: 1 of 10 free accounts bought within 30 days, 10.0%, which meets the target of at least 8% (D-041).',
      ].join('\n'),
    });
    const january = await admin('metrics', '--from', '2027-01-01', '--to', '2027-01-31');
    expect(january.output.split('\n').at(-1)).toBe(
      'Conversion: 0 of 3 free accounts bought within 30 days, 0.0%, BELOW the target of at least 8% (D-041).',
    );

    const file = path.join(folder, 'metrics.csv');
    expect(
      await admin('metrics', '--from', '2027-01-01', '--to', '2027-02-09', '--csv', file),
    ).toEqual({
      code: 0,
      output: `Wrote the metrics of 3 days from 2027-01-01 to 2027-02-09 to ${file}.`,
    });
    expect(await readFile(file, 'utf8')).toBe(
      [
        'day,new_accounts,daily_active,weekly_active,monthly_active,active_free,purchases,paying,cohort,converted,conversion_percent',
        '2027-01-10,1,2,2,2,2,0,0,3,0,0.0',
        '2027-02-08,3,12,30,41,7,2,5,10,1,10.0',
        '2027-02-09,4,15,31,44,9,0,5,0,0,',
        '',
      ].join('\n'),
    );
  });

  it('says when a period has no metrics, and refuses a malformed period', async () => {
    await admin('sign-in', 'owner@example.org');

    expect(await admin('metrics', '--from', '2026-12-01', '--to', '2026-12-31')).toEqual({
      code: 0,
      output:
        'No metrics from 2026-12-01 to 2026-12-31. The daily job counts each day after it has ended.',
    });
    expect(await admin('metrics', '--from', '2027-02-09', '--to', '2027-02-01')).toEqual({
      code: 1,
      output: 'Error: The period ends before it starts.',
    });
    expect(await admin('metrics', '--from', '2026-01-01')).toEqual({
      code: 1,
      output: 'Error: A period has at most 366 days.',
    });
    expect((await admin('metrics', '--from', 'monday')).code).toBe(2);
    expect((await admin('metrics', 'february')).code).toBe(2);
    expect((await admin('metrics', '--csv', '')).code).toBe(2);
  });
});

describe('lists of addresses', () => {
  it('TC-ADM-001 lists the error reports and lets the content editor resolve them', async () => {
    const hour = 60 * 60 * 1000;
    const stored = async (comment: string, age: number) => {
      const [report] = await api.db
        .insert(schema.errorReports)
        .values({
          questionId: 'se-b-q-0007',
          contentVersion: 2,
          contentLanguage: 'sv',
          category: 'explanation',
          comment,
          analyticsId: null,
          reportedAt: new Date(now.getTime() - age),
        })
        .returning();
      if (report === undefined) throw new Error('The report was not stored.');
      return report.id;
    };
    const old = await stored('Old', 8 * day);
    const recent = await stored('Two days', 2 * day);
    const newest = await stored('', hour);
    await admin('sign-in', 'owner@example.org');

    expect(await admin('report', old, 'accepted')).toEqual({
      code: 0,
      output: 'The report on se-b-q-0007 is now accepted.',
    });
    expect((await admin('report', recent, 'rejected')).output).toBe(
      'The report on se-b-q-0007 is now rejected, resolved after 2 d 0 h.',
    );
    expect((await admin('report', newest, 'fixed')).output).toBe(
      'The report on se-b-q-0007 is now fixed, resolved after 1 h.',
    );

    const { code, output } = await admin('reports');
    expect(code).toBe(0);
    expect(output.split('\n')).toEqual([
      'fixed    2027-02-10 09:00  se-b-q-0007 version 2 (sv)  explanation  resolved after 1 h',
      `         id ${newest}`,
      'rejected 2027-02-08 10:00  se-b-q-0007 version 2 (sv)  explanation  resolved after 2 d 0 h',
      '         "Two days"',
      `         id ${recent}`,
      'accepted 2027-02-02 10:00  se-b-q-0007 version 2 (sv)  explanation  open for 8 d 0 h, OVER 7 DAYS',
      '         "Old"',
      `         id ${old}`,
      '3 error reports: 1 open, 1 of them for more than 7 days.',
    ]);
    expect((await admin('report', old, 'new')).code).toBe(1);
    expect((await admin('report', old)).code).toBe(2);
  });

  it('reads one or more addresses on each line, separated by spaces, commas or semicolons, without comments', () => {
    expect(
      addressesIn(
        '# testers\na@example.org, b@example.org;c@example.org\n\n d@example.org # late\n',
      ),
    ).toEqual(['a@example.org', 'b@example.org', 'c@example.org', 'd@example.org']);
  });
});
