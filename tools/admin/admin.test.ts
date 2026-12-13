import { randomUUID } from 'node:crypto';
import { mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { schema } from '@kortklar/api';
import {
  authenticatorCode,
  lastCode,
  makeStaff,
  sessionOf,
  signedIn,
  testApi,
  wrongAuthenticatorCode,
  type TestApi,
} from '@kortklar/api/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { addressesIn, runAdmin, usage, type AdminIo } from './admin.ts';

// Each test starts the API on a new PGlite database, which can take several
// seconds on a busy machine.
vi.setConfig({ testTimeout: 30_000, hookTimeout: 30_000 });

// 10:00 in Stockholm on 10 February 2027.
const now = new Date('2027-02-10T09:00:00Z');
const hour = 60 * 60 * 1000;
const day = 24 * hour;
const codePrompt = 'The code from your authenticator app: ';
const apiUrl = 'https://api.kortklar.example';
let api: TestApi;
let folder: string;
let printed: string[];
let io: AdminIo;

/**
 * Answers as the staff member does: with the code in the newest email, and
 * with the code from the authenticator app, or a wrong one.
 */
function answers(email: string, app: 'right' | 'wrong' = 'right'): AdminIo['ask'] {
  return (question) => {
    if (question !== codePrompt) return Promise.resolve(lastCode(api, email));
    return app === 'right' ? authenticatorCode(api, email) : wrongAuthenticatorCode(api, email);
  };
}

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'], now });
  api = await testApi();
  await makeStaff(api, 'owner@example.org');
  folder = await mkdtemp(path.join(tmpdir(), 'kortklar-admin-'));
  printed = [];
  io = {
    fetch: (url, init) => Promise.resolve(api.app.request(url, init)),
    ask: answers('owner@example.org'),
    print: (line) => {
      printed.push(line);
    },
    sessionFile: path.join(folder, 'kortklar', 'admin-session.json'),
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
      (email) => email.subject === 'Inbjudan att testa Kortklar',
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
    await makeStaff(api, 'owner@example.org');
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
  it('refuses a wrong code by email', async () => {
    io.ask = () => Promise.resolve('000000');
    const wrong = await admin('sign-in', 'owner@example.org');
    expect(wrong.code).toBe(1);
    expect(wrong.output).toMatch(/^Error: \S/);
    await expect(stat(io.sessionFile)).rejects.toThrow();
  });

  it('asks for the code from the authenticator app, and keeps no session without it', async () => {
    const questions: string[] = [];
    io.ask = (question) => {
      questions.push(question);
      return answers('owner@example.org', 'wrong')(question);
    };
    expect(await admin('sign-in', 'owner@example.org')).toEqual({
      code: 1,
      output: [
        'Error: The code is wrong or was used already. After 5 wrong codes the session ends.',
        'Sign in again: pnpm admin sign-in <email>',
      ].join('\n'),
    });
    expect(questions).toEqual(['The sign-in code sent to owner@example.org: ', codePrompt]);
    await expect(stat(io.sessionFile)).rejects.toThrow();
    expect(await api.db.select().from(schema.sessions)).toEqual([]);

    io.ask = answers('owner@example.org');
    expect(await admin('sign-in', 'owner@example.org')).toEqual({
      code: 0,
      output: `Signed in as owner@example.org at ${apiUrl}.`,
    });
  });

  it('refuses an account that is not a staff account, and keeps no session of it', async () => {
    await api.db.insert(schema.invitations).values({
      email: 'tester@example.org',
      sentAt: now,
      accessEndsOn: '2027-06-30',
    });
    io.ask = (question) =>
      Promise.resolve(question === codePrompt ? '123456' : lastCode(api, 'tester@example.org'));
    expect(await admin('sign-in', 'tester@example.org')).toEqual({
      code: 1,
      output: 'Error: This account is not a staff account.',
    });
    expect(await api.db.select().from(schema.sessions)).toEqual([]);
    expect(await admin('invitations')).toEqual({
      code: 2,
      output: 'Sign in first: pnpm admin sign-in <email>',
    });
  });

  it('asks for a new code from the authenticator app after 12 hours', async () => {
    await admin('sign-in', 'owner@example.org');
    const questions: string[] = [];
    io.ask = (question) => {
      questions.push(question);
      return answers('owner@example.org')(question);
    };

    vi.setSystemTime(now.getTime() + 11 * hour);
    expect(await admin('invitations')).toEqual({ code: 0, output: 'No invitations yet.' });
    expect(questions).toEqual([]);

    vi.setSystemTime(now.getTime() + 13 * hour);
    expect(await admin('invitations')).toEqual({ code: 0, output: 'No invitations yet.' });
    expect(questions).toEqual([codePrompt]);

    vi.setSystemTime(now.getTime() + 26 * hour);
    io.ask = answers('owner@example.org', 'wrong');
    expect((await admin('invitations')).output).toContain('Error: The code is wrong');
  });

  it('needs the address of the API', async () => {
    io.apiUrl = undefined;
    expect(await admin('sign-in', 'owner@example.org')).toEqual({
      code: 2,
      output: 'Usage: pnpm admin sign-in <email> --api <url>, or set KORTKLAR_API_URL.',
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

describe('lists of addresses', () => {
  it('TC-ADM-001 lists the error reports and lets the content editor resolve them', async () => {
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
