// The commands of the business owner's admin scripts in the pilot (ADR-001):
// invitations (SWR-ADM-007, SWR-ADM-008), the ending of given access
// (SWR-ADM-026), the move of an account to a new address (SWR-ADM-009), the
// handling of error reports (SWR-ADM-004 to SWR-ADM-006), the prices
// (SWR-ADM-016, prices.ts), the coach's limits and costs (SWR-ADM-001 to
// SWR-ADM-003), the share of the app sessions of a week without a crash
// (SWR-API-075), the daily product metrics with their export as CSV
// (SWR-ADM-010), the surveys and reasons for stopping (SWR-ADM-013 to
// SWR-ADM-015), and the publishing of the app's updates (ADR-010,
// updates.ts). `cli.ts` runs them from the terminal.
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { parseArgs } from 'node:util';

import type {
  CoachCostView,
  DailyMetricsView,
  QuestionResult,
  SurveySummary,
} from '@teoriproffs/api';

import { AdminError, adminClient, type AdminClient, type Fetch } from './client.ts';
import { setPrice, showPrices } from './prices.ts';
import { listUpdates, publishUpdate, rollBackUpdate, type Connect } from './updates.ts';

export interface AdminIo {
  fetch: Fetch;
  /** Asks the person at the terminal, and returns the answer. */
  ask: (question: string) => Promise<string>;
  print: (line: string) => void;
  /** Where the staff session stays between commands, readable only by its owner. */
  sessionFile: string;
  /** The API to sign in to when the command line names none, from TEORIPROFFS_API_URL. */
  apiUrl?: string | undefined;
}

/** A date such as 2027-02-08. */
const isoDate = /^\d{4}-\d{2}-\d{2}$/;

interface StoredSession {
  apiUrl: string;
  email: string;
  token: string;
}

export const usage = `Usage: pnpm admin <command>

  sign-in <email> [--api <url>]   Sign in with a staff account and a code by email
  invite --until <date> [--file <path>] [<email>...]
                                  Invite testers until the date, such as 2027-03-31
  invitations                     List the invitations: sent, used or expired
  end-access <email>              End the access that the tester was given
  move-account <email> <new email>
                                  Move a tester's account to a new address
  update-publish [--from <folder>] [--key <file>] [--platform android|ios]
                 [--runtime-version <version>]
                                  Export, sign and publish an update of the app
  update-rollback <id> [--key <file>]
                                  Publish an earlier update again, signed anew
  updates                         List the app's updates and their requests
  reports                         List the error reports, the newest first
  report <id> <state>             Set an error report to accepted, rejected or fixed
  prices                          Show the prices of the packages and the bundle
  price <product> <months> <kronor>
                                  Set the price with VAT for 3, 6 or 12 months
  coach                           Show the AI cost of the month, the cap and the daily limit
  coach-limit <number>            Set the daily number of coach questions per learner
  coach-cap <dollars>             Set the monthly cap in US dollars before VAT, at most 36
  survey-create <file>            Create a survey from a JSON file (see the README)
  surveys                         List the surveys with their answers and dismissals
  survey <id>                     Show the answers to each question of a survey
  survey-close <id>               Close a survey, so that the app no longer shows it
  stop-reasons                    Show the reasons for stopping and the learners' words
  crash-free [<date>]             Show the share of the app sessions without a crash
                                  in the week of the date, by default this week
  metrics [--from <date>] [--to <date>] [--csv <file>]
                                  Show the daily product metrics, by default of the
                                  30 days up to yesterday, or write them to a CSV file
  sign-out                        Sign out and forget the session

The API is the one given with --api or in TEORIPROFFS_API_URL at sign-in.`;

/** Runs one admin command and returns the exit code. */
export async function runAdmin(args: readonly string[], io: AdminIo): Promise<number> {
  const [command, ...rest] = args;
  try {
    switch (command) {
      case 'sign-in':
        return await signIn(rest, io);
      case 'sign-out':
        return await signOut(io);
      case 'invite':
        return await invite(rest, io);
      case 'invitations':
        return await listInvitations(io);
      case 'end-access':
        return await endAccess(rest, io);
      case 'move-account':
        return await moveAccount(rest, io);
      case 'update-publish':
        return await publishUpdate(rest, io, connectFor(io));
      case 'update-rollback':
        return await rollBackUpdate(rest, io, connectFor(io));
      case 'updates':
        return await listUpdates(rest, io, connectFor(io));
      case 'reports':
        return await listReports(io);
      case 'report':
        return await setReportState(rest, io);
      case 'prices':
        return await showPrices(rest, io, () => signedInClient(io));
      case 'price':
        return await setPrice(rest, io, () => signedInClient(io));
      case 'coach':
        return await showCoach(rest, io);
      case 'coach-limit':
        return await setCoachLimit(rest, io);
      case 'coach-cap':
        return await setCoachCap(rest, io);
      case 'survey-create':
        return await createSurvey(rest, io);
      case 'surveys':
        return await listSurveys(rest, io);
      case 'survey':
        return await showSurvey(rest, io);
      case 'survey-close':
        return await closeSurvey(rest, io);
      case 'stop-reasons':
        return await showStopReasons(rest, io);
      case 'crash-free':
        return await showCrashFree(rest, io);
      case 'metrics':
        return await showMetrics(rest, io);
      default:
        io.print(usage);
        return 2;
    }
  } catch (error) {
    if (error instanceof AdminError) {
      io.print(`Error: ${error.message}`);
      if (error.status === 401) io.print('Sign in again: pnpm admin sign-in <email>');
      return 1;
    }
    if (
      error instanceof TypeError &&
      'code' in error &&
      error.code === 'ERR_PARSE_ARGS_UNKNOWN_OPTION'
    ) {
      io.print(`Error: ${error.message}`);
      io.print(usage);
      return 2;
    }
    throw error;
  }
}

async function readSession(io: AdminIo): Promise<StoredSession | undefined> {
  try {
    return JSON.parse(await readFile(io.sessionFile, 'utf8')) as StoredSession;
  } catch {
    return undefined;
  }
}

/** The client with the stored session, or undefined after telling how to sign in. */
async function signedInClient(io: AdminIo): Promise<AdminClient | undefined> {
  return (await connectFor(io)())?.client;
}

/** Connects with the stored session for the commands that also need the API's address. */
function connectFor(io: AdminIo): Connect {
  return async () => {
    const session = await readSession(io);
    if (session === undefined) {
      io.print('Sign in first: pnpm admin sign-in <email>');
      return undefined;
    }
    const client = adminClient({ apiUrl: session.apiUrl, token: session.token, fetch: io.fetch });
    return { client, apiUrl: session.apiUrl };
  };
}

async function signIn(args: readonly string[], io: AdminIo): Promise<number> {
  const { values, positionals } = parseArgs({
    args: [...args],
    options: { api: { type: 'string' } },
    allowPositionals: true,
  });
  const [email] = positionals;
  const apiUrl = values.api ?? io.apiUrl;
  if (email === undefined || positionals.length > 1 || apiUrl === undefined) {
    io.print('Usage: pnpm admin sign-in <email> --api <url>, or set TEORIPROFFS_API_URL.');
    return 2;
  }
  const client = adminClient({ apiUrl, fetch: io.fetch });
  await client.requestCode(email);
  const code = (await io.ask(`The sign-in code sent to ${email}: `)).trim();
  const token = await client.signIn(email, code);
  await mkdir(path.dirname(io.sessionFile), { recursive: true, mode: 0o700 });
  const session: StoredSession = { apiUrl, email, token };
  await writeFile(io.sessionFile, JSON.stringify(session), { mode: 0o600 });
  io.print(`Signed in as ${email} at ${apiUrl}.`);
  return 0;
}

async function signOut(io: AdminIo): Promise<number> {
  const session = await readSession(io);
  if (session !== undefined) {
    // The API ends the session too, so that the token no longer works anywhere.
    await io
      .fetch(new URL('/api/auth/sign-out', session.apiUrl).toString(), {
        method: 'POST',
        headers: { authorization: `Bearer ${session.token}`, 'content-type': 'application/json' },
        body: '{}',
      })
      .catch(() => undefined);
  }
  await rm(io.sessionFile, { force: true });
  io.print('Signed out.');
  return 0;
}

/** The addresses in a list such as a file: one or more on each line, with # for comments. */
export function addressesIn(text: string): string[] {
  return text
    .split('\n')
    .map((line) => line.replace(/#.*/, ''))
    .flatMap((line) => line.split(/[\s,;]+/))
    .filter((address) => address !== '');
}

async function invite(args: readonly string[], io: AdminIo): Promise<number> {
  const { values, positionals } = parseArgs({
    args: [...args],
    options: { until: { type: 'string' }, file: { type: 'string' } },
    allowPositionals: true,
  });
  const fromFile =
    values.file === undefined ? [] : addressesIn(await readFile(values.file, 'utf8'));
  const emails = [...positionals, ...fromFile];
  if (values.until === undefined || emails.length === 0) {
    io.print('Usage: pnpm admin invite --until <date> [--file <path>] [<email>...]');
    return 2;
  }
  const client = await signedInClient(io);
  if (client === undefined) return 2;
  const { sent, failed } = await client.invite(emails, values.until);
  for (const invitation of sent) io.print(`Sent to ${invitation.email}`);
  for (const { email, error } of failed) io.print(`Not sent to ${email}: ${error}`);
  io.print(
    `${String(sent.length)} sent, ${String(failed.length)} not sent. The access ends after ${values.until}.`,
  );
  return failed.length === 0 ? 0 : 1;
}

/** A time as it reads in Sweden, such as 2027-02-10 10:00. */
function swedishTime(iso: string): string {
  return new Intl.DateTimeFormat('sv-SE', {
    dateStyle: 'short',
    timeStyle: 'short',
    timeZone: 'Europe/Stockholm',
  }).format(new Date(iso));
}

async function listInvitations(io: AdminIo): Promise<number> {
  const client = await signedInClient(io);
  if (client === undefined) return 2;
  const invitations = await client.invitations();
  if (invitations.length === 0) {
    io.print('No invitations yet.');
    return 0;
  }
  const width = Math.max(...invitations.map((invitation) => invitation.email.length));
  io.print(`${'State'.padEnd(8)}${'Email'.padEnd(width + 2)}${'Sent'.padEnd(18)}Access until`);
  for (const invitation of invitations) {
    io.print(
      `${invitation.state.padEnd(8)}${invitation.email.padEnd(width + 2)}${swedishTime(invitation.sentAt).padEnd(18)}${invitation.accessEndsOn}`,
    );
  }
  const count = (state: string) =>
    String(invitations.filter((invitation) => invitation.state === state).length);
  io.print(
    `${String(invitations.length)} invitations: ${count('sent')} sent, ${count('used')} used, ${count('expired')} expired.`,
  );
  return 0;
}

/** How long a report took to resolve, or has been open, such as "2 d 5 h". */
function duration(from: string, to: string): string {
  const hours = Math.floor((Date.parse(to) - Date.parse(from)) / (60 * 60 * 1000));
  if (hours < 1) return 'less than an hour';
  const days = Math.floor(hours / 24);
  return days === 0 ? `${String(hours)} h` : `${String(days)} d ${String(hours % 24)} h`;
}

/**
 * The error reports, the newest first, with their question, category,
 * comment, content version and language, and state (SWR-ADM-004). A resolved
 * report shows how long it took, and an open report older than 7 days is
 * marked (SWR-ADM-006, D-040).
 */
async function listReports(io: AdminIo): Promise<number> {
  const client = await signedInClient(io);
  if (client === undefined) return 2;
  const reports = await client.errorReports();
  if (reports.length === 0) {
    io.print('No error reports.');
    return 0;
  }
  const now = new Date().toISOString();
  for (const report of reports) {
    const status =
      report.resolvedAt === null
        ? `open for ${duration(report.reportedAt, now)}${report.overdue ? ', OVER 7 DAYS' : ''}`
        : `resolved after ${duration(report.reportedAt, report.resolvedAt)}`;
    io.print(
      `${report.state.padEnd(9)}${swedishTime(report.reportedAt)}  ${report.questionId} version ${String(report.contentVersion)} (${report.contentLanguage})  ${report.category}  ${status}`,
    );
    if (report.comment !== '') io.print(`         "${report.comment}"`);
    io.print(`         id ${report.id}`);
  }
  const open = reports.filter((report) => report.resolvedAt === null);
  const overdue = open.filter((report) => report.overdue);
  io.print(
    `${String(reports.length)} error reports: ${String(open.length)} open, ${String(overdue.length)} of them for more than 7 days.`,
  );
  return 0;
}

/** Sets an error report to accepted, rejected or fixed (SWR-ADM-005). */
async function setReportState(args: readonly string[], io: AdminIo): Promise<number> {
  const [id, state, ...rest] = args;
  if (id === undefined || state === undefined || rest.length > 0) {
    io.print('Usage: pnpm admin report <id> <accepted|rejected|fixed>');
    return 2;
  }
  const client = await signedInClient(io);
  if (client === undefined) return 2;
  const report = await client.setReportState(id, state);
  io.print(
    report.resolvedAt === null
      ? `The report on ${report.questionId} is now ${report.state}.`
      : `The report on ${report.questionId} is now ${report.state}, resolved after ${duration(report.reportedAt, report.resolvedAt)}.`,
  );
  return 0;
}

async function endAccess(args: readonly string[], io: AdminIo): Promise<number> {
  const [email, ...rest] = args;
  if (email === undefined || rest.length > 0) {
    io.print('Usage: pnpm admin end-access <email>');
    return 2;
  }
  const client = await signedInClient(io);
  if (client === undefined) return 2;
  const current = (await client.entitlements(email)).filter((entitlement) => entitlement.current);
  if (current.length === 0) {
    io.print(`${email} has no current access to end.`);
    return 0;
  }
  for (const entitlement of current) {
    const ended = await client.endEntitlement(entitlement.id);
    io.print(
      `Ended ${ended.package} from the ${ended.source}, which ran until ${ended.endsOn}, at ${swedishTime(ended.endedAt ?? '')}.`,
    );
  }
  io.print(`${email} keeps the account and can sign in, but has no access.`);
  return 0;
}

/** A sum in US dollars, such as $28.80. */
async function moveAccount(args: readonly string[], io: AdminIo): Promise<number> {
  const [from, to, ...rest] = args;
  if (from === undefined || to === undefined || rest.length > 0) {
    io.print('Usage: pnpm admin move-account <email> <new email>');
    return 2;
  }
  const client = await signedInClient(io);
  if (client === undefined) return 2;
  const moved = await client.moveAccount(from, to);
  io.print(`Moved the account of ${from} to ${moved.email}. Its access and answers stay with it.`);
  io.print(
    `${String(moved.endedSessions)} device sessions ended, so the tester signs in again with ${moved.email}.`,
  );
  return 0;
}

/** The group of a survey in words. */
function surveyGroup(survey: SurveySummary): string {
  const { accountsOpenedFrom: from, accountsOpenedTo: to } = survey;
  if (from === null && to === null) return 'every account';
  if (from === null) return `the accounts opened until ${to ?? ''}`;
  if (to === null) return `the accounts opened from ${from}`;
  return `the accounts opened from ${from} to ${to}`;
}

/** Whether the app shows a survey, in words. */
function surveyState(survey: SurveySummary): string {
  if (survey.closedAt !== null) return `closed at ${swedishTime(survey.closedAt)}`;
  return survey.active ? `shown until ${survey.endsOn}` : `ended on ${survey.endsOn}`;
}

/** Creates a survey from a JSON file with its name, questions, last day and group (SWR-ADM-013). */
async function createSurvey(args: readonly string[], io: AdminIo): Promise<number> {
  const [file, ...rest] = args;
  if (file === undefined || rest.length > 0) {
    io.print('Usage: pnpm admin survey-create <file>, such as tools/admin/example-survey.json');
    return 2;
  }
  let survey: unknown;
  try {
    survey = JSON.parse(await readFile(file, 'utf8'));
  } catch (error) {
    io.print(`Error: cannot read the survey in ${file}: ${(error as Error).message}`);
    return 2;
  }
  if (typeof survey !== 'object' || survey === null) {
    io.print(`Error: ${file} holds no survey.`);
    return 2;
  }
  const client = await signedInClient(io);
  if (client === undefined) return 2;
  const created = await client.createSurvey(survey);
  io.print(
    `Created the survey "${created.name}" for ${surveyGroup(created)}, ${surveyState(created)}.`,
  );
  io.print(`id ${created.id}`);
  return 0;
}

/** Lists the surveys, the newest first, with their answers and dismissals. */
async function listSurveys(args: readonly string[], io: AdminIo): Promise<number> {
  if (args.length > 0) {
    io.print('Usage: pnpm admin surveys');
    return 2;
  }
  const client = await signedInClient(io);
  if (client === undefined) return 2;
  const surveys = await client.surveys();
  if (surveys.length === 0) {
    io.print('No surveys.');
    return 0;
  }
  for (const survey of surveys) {
    io.print(
      `"${survey.name}" for ${surveyGroup(survey)}, ${surveyState(survey)}: ${String(survey.answered)} answered, ${String(survey.dismissed)} dismissed.`,
    );
    io.print(`  id ${survey.id}`);
  }
  return 0;
}

/** The share of a count in whole percent. */
function percent(count: number, total: number): string {
  return `${String(total === 0 ? 0 : Math.round((100 * count) / total))}%`;
}

/** Prints the answers to one question of a survey. */
function printQuestion(result: QuestionResult, number: number, wouldPay: number[], io: AdminIo) {
  const heading = `${String(number)}. ${result.text}`;
  switch (result.kind) {
    case 'single-choice': {
      io.print(`${heading} (${String(result.answers)} answers)`);
      const width = Math.max(...result.options.map(({ option }) => option.length));
      for (const { option, count } of result.options) {
        io.print(
          `   ${option.padEnd(width)}  ${String(count).padStart(4)}  ${percent(count, result.answers).padStart(4)}`,
        );
      }
      if (wouldPay.length > 0) {
        const yes = wouldPay.reduce((sum, option) => sum + (result.options[option]?.count ?? 0), 0);
        io.print(
          `   Would pay: ${String(yes)} of ${String(result.answers)}, ${percent(yes, result.answers)} (D-040 asks for at least 60%).`,
        );
      }
      return;
    }
    case 'rating': {
      const mean = result.mean === null ? 'no mean' : `mean ${result.mean.toFixed(2)}`;
      io.print(`${heading} (${String(result.answers)} answers, ${mean})`);
      for (const [index, count] of result.counts.entries()) {
        io.print(`   ${String(index + 1)}  ${String(count).padStart(4)}`);
      }
      return;
    }
    case 'free-text':
      io.print(`${heading} (${String(result.texts.length)} answers)`);
      for (const { text, repliedAt } of result.texts) {
        io.print(`   ${swedishTime(repliedAt)}  "${text}"`);
      }
      return;
  }
}

/** Shows the answers to each question of a survey (SWR-ADM-014). */
async function showSurvey(args: readonly string[], io: AdminIo): Promise<number> {
  const [id, ...rest] = args;
  if (id === undefined || rest.length > 0) {
    io.print('Usage: pnpm admin survey <id>');
    return 2;
  }
  const client = await signedInClient(io);
  if (client === undefined) return 2;
  const { survey, questions } = await client.surveyResults(id);
  io.print(
    `"${survey.name}" for ${surveyGroup(survey)}, ${surveyState(survey)}: ${String(survey.answered)} answered, ${String(survey.dismissed)} dismissed.`,
  );
  for (const [index, result] of questions.entries()) {
    const question = survey.questions[index];
    const wouldPay = question?.kind === 'single-choice' ? (question.wouldPay ?? []) : [];
    io.print('');
    printQuestion(result, index + 1, wouldPay, io);
  }
  return 0;
}

/** Closes a survey before its last day. */
async function closeSurvey(args: readonly string[], io: AdminIo): Promise<number> {
  const [id, ...rest] = args;
  if (id === undefined || rest.length > 0) {
    io.print('Usage: pnpm admin survey-close <id>');
    return 2;
  }
  const client = await signedInClient(io);
  if (client === undefined) return 2;
  const survey = await client.closeSurvey(id);
  io.print(`Closed the survey "${survey.name}". The app no longer shows it.`);
  return 0;
}

/** The reasons for stopping as the app offers them, in words. */
const stopReasonTexts: Record<string, string> = {
  'passed-the-test': 'Passed the test',
  'took-a-break': 'Took a break',
  'did-not-help': 'The app did not help',
  'other-app-or-book': 'Uses another app or a book',
  'something-else': 'Something else',
};

/** Shows the reasons for stopping with the count of each and the learners' words (SWR-ADM-015). */
async function showStopReasons(args: readonly string[], io: AdminIo): Promise<number> {
  if (args.length > 0) {
    io.print('Usage: pnpm admin stop-reasons');
    return 2;
  }
  const client = await signedInClient(io);
  if (client === undefined) return 2;
  const { answers, reasons, texts } = await client.stopReasons();
  if (answers === 0) {
    io.print('No reasons for stopping yet.');
    return 0;
  }
  io.print(`Reasons for stopping in ${String(answers)} answers:`);
  const labels = reasons.map(({ reason }) => stopReasonTexts[reason] ?? reason);
  const width = Math.max(...labels.map((label) => label.length));
  for (const [index, { count }] of reasons.entries()) {
    io.print(`   ${(labels[index] ?? '').padEnd(width)}  ${String(count).padStart(4)}`);
  }
  if (texts.length > 0) {
    io.print('');
    io.print("The learners' own words, the newest first:");
    for (const { text, occasion, givenAt } of texts) {
      const when = occasion === 'break' ? 'after a break' : 'at deletion';
      io.print(`   ${swedishTime(givenAt)}  ${when}  "${text}"`);
    }
  }
  return 0;
}

function dollars(amount: number): string {
  return `$${amount.toFixed(2)}`;
}

/** The coach's cost and limits as the business owner reads them (SWR-ADM-003). */
function printCoach(view: CoachCostView, io: AdminIo): void {
  io.print(
    `AI cost of ${view.month}: ${dollars(view.cost)} of the cap of ${dollars(view.monthlyCap)} (${String(Math.round(view.shareUsed * 100))} %), in US dollars before VAT.`,
  );
  io.print(`Daily limit: ${String(view.dailyLimit)} coach questions per learner.`);
}

async function showCoach(args: readonly string[], io: AdminIo): Promise<number> {
  if (args.length > 0) {
    io.print('Usage: pnpm admin coach');
    return 2;
  }
  const client = await signedInClient(io);
  if (client === undefined) return 2;
  printCoach(await client.coachCosts(), io);
  return 0;
}

/** Sets the daily number of coach questions per learner (SWR-ADM-001). */
async function setCoachLimit(args: readonly string[], io: AdminIo): Promise<number> {
  const [limit, ...rest] = args;
  if (limit === undefined || !/^\d+$/.test(limit) || rest.length > 0) {
    io.print('Usage: pnpm admin coach-limit <number>, such as 20');
    return 2;
  }
  const client = await signedInClient(io);
  if (client === undefined) return 2;
  printCoach(await client.setCoachLimits({ dailyLimit: Number(limit) }), io);
  return 0;
}

/** Sets the monthly cap of the AI cost (SWR-ADM-002). */
async function setCoachCap(args: readonly string[], io: AdminIo): Promise<number> {
  const [cap, ...rest] = args;
  if (cap === undefined || !/^\d+(\.\d{1,2})?$/.test(cap) || rest.length > 0) {
    io.print(
      'Usage: pnpm admin coach-cap <dollars>, such as 36 or 12.50, in US dollars before VAT',
    );
    return 2;
  }
  const client = await signedInClient(io);
  if (client === undefined) return 2;
  printCoach(await client.setCoachLimits({ monthlyCap: Number(cap) }), io);
  return 0;
}

/**
 * Shows the app sessions of a week, those with a crash and the share
 * without one (SWR-API-075), against the target of at least 99.5% (SYS-132).
 */
async function showCrashFree(args: readonly string[], io: AdminIo): Promise<number> {
  const [date, ...rest] = args;
  if ((date !== undefined && !isoDate.test(date)) || rest.length > 0) {
    io.print('Usage: pnpm admin crash-free [<date>], such as 2027-02-08');
    return 2;
  }
  const client = await signedInClient(io);
  if (client === undefined) return 2;
  const { week, sessions, crashed, crashFree } = await client.crashFree(date);
  if (crashFree === null) {
    io.print(`Week of ${week}: no app sessions.`);
    return 0;
  }
  // In whole numbers, so that a share that rounds to 99.5 but is lower does not pass.
  const meets = 1000 * (sessions - crashed) >= 995 * sessions;
  io.print(`Week of ${week}: ${String(sessions)} app sessions, ${String(crashed)} with a crash.`);
  io.print(
    `Crash-free: ${crashFree.toFixed(1)}%, ${meets ? 'which meets' : 'BELOW'} the target of at least 99.5% (SYS-132).`,
  );
  return 0;
}

/** The columns of the daily metrics: the name in the CSV file, the heading in the table and the field. */
const metricColumns = [
  ['day', 'Day', 'day'],
  ['new_accounts', 'New', 'newAccounts'],
  ['daily_active', 'DAU', 'dailyActive'],
  ['weekly_active', 'WAU', 'weeklyActive'],
  ['monthly_active', 'MAU', 'monthlyActive'],
  ['active_free', 'Free', 'activeFree'],
  ['purchases', 'Bought', 'purchases'],
  ['paying', 'Paying', 'paying'],
  ['cohort', 'Cohort', 'cohort'],
  ['converted', 'Converted', 'converted'],
  ['conversion_percent', 'Conv. %', 'conversion'],
] as const satisfies readonly (readonly [string, string, keyof DailyMetricsView])[];

/** A value of the metrics as text, a share with one decimal, or the text for no share. */
function cell(day: DailyMetricsView, field: keyof DailyMetricsView, noShare: string): string {
  const value = day[field];
  if (value === null) return noShare;
  return field === 'conversion' ? Number(value).toFixed(1) : String(value);
}

/** What the columns of the table mean. */
const metricsLegend = [
  'DAU, WAU, MAU: accounts with an app session on the day, in the 7 days and in the 30 days up to it.',
  'Free: accounts of the DAU without access. Bought: purchases on the day.',
  'Paying: accounts with paid access at the end of the day.',
  'Cohort: accounts opened 30 days before the day without given access.',
  'Converted: accounts of the cohort that bought within 30 days of opening.',
];

/** The metrics as a CSV file with a header line and one line for each day (SWR-ADM-010). */
function metricsCsv(days: readonly DailyMetricsView[]): string {
  const lines = [
    metricColumns.map(([name]) => name).join(','),
    ...days.map((day) => metricColumns.map(([, , field]) => cell(day, field, '')).join(',')),
  ];
  return `${lines.join('\n')}\n`;
}

/**
 * Shows the daily product metrics of a period (SWR-API-069), and the share
 * of the free accounts that bought within 30 days against the target of at
 * least 8% (D-041), or writes the metrics to a CSV file (SWR-ADM-010).
 */
async function showMetrics(args: readonly string[], io: AdminIo): Promise<number> {
  const { values, positionals } = parseArgs({
    args: [...args],
    options: { from: { type: 'string' }, to: { type: 'string' }, csv: { type: 'string' } },
    allowPositionals: true,
  });
  const dates = [values.from, values.to].filter((date) => date !== undefined);
  if (positionals.length > 0 || dates.some((date) => !isoDate.test(date)) || values.csv === '') {
    io.print('Usage: pnpm admin metrics [--from <date>] [--to <date>] [--csv <file>]');
    return 2;
  }
  const client = await signedInClient(io);
  if (client === undefined) return 2;
  const { from, to, days } = await client.metrics(values.from, values.to);
  if (values.csv !== undefined) {
    await writeFile(values.csv, metricsCsv(days));
    io.print(
      `Wrote the metrics of ${String(days.length)} days from ${from} to ${to} to ${values.csv}.`,
    );
    return 0;
  }
  if (days.length === 0) {
    io.print(`No metrics from ${from} to ${to}. The daily job counts each day after it has ended.`);
    return 0;
  }
  io.print(`The product metrics from ${from} to ${to}, in Swedish days:`);
  const rows = [
    metricColumns.map(([, heading]) => heading),
    ...days.map((day) => metricColumns.map(([, , field]) => cell(day, field, '-'))),
  ];
  const widths = metricColumns.map((_, column) =>
    Math.max(...rows.map((row) => row[column]?.length ?? 0)),
  );
  for (const row of rows) {
    io.print(row.map((value, column) => value.padStart(widths[column] ?? 0)).join('  '));
  }
  io.print('');
  for (const line of metricsLegend) io.print(line);
  const cohort = days.reduce((sum, day) => sum + day.cohort, 0);
  const converted = days.reduce((sum, day) => sum + day.converted, 0);
  if (cohort === 0) {
    io.print('Conversion: no cohort in the period yet.');
    return 0;
  }
  // In whole numbers, so that a share that rounds to 8.0 but is lower does not pass.
  const meets = 100 * converted >= 8 * cohort;
  const share = ((100 * converted) / cohort).toFixed(1);
  io.print(
    `Conversion: ${String(converted)} of ${String(cohort)} free accounts bought within 30 days, ${share}%, ${meets ? 'which meets' : 'BELOW'} the target of at least 8% (D-041).`,
  );
  return 0;
}
