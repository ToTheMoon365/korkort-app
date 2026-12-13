// A test API on PGlite, PostgreSQL built for WebAssembly, with every
// migration run and a mailbox in memory instead of the email service.
import { randomBytes } from 'node:crypto';
import path from 'node:path';

import { PGlite } from '@electric-sql/pglite';
import { eq } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';

import {
  addStaff,
  createApp,
  createAuth,
  schema,
  type CoachOptions,
  type Email,
  type Logger,
  type Mailer,
} from '../src/index.ts';
import { codeOf, stepOf, unseal } from '../src/totp.ts';

export type TestApi = Awaited<ReturnType<typeof testApi>>;

const day = 24 * 60 * 60 * 1000;

/** The download page that the test API's invitations link to. */
export const testAppUrl = 'https://kortklar.example/app';

/**
 * A test API on a new database. `undeliverable` lists addresses to which the
 * email service refuses to send, as it does when an address does not exist.
 * The coach is off unless `coach` is given, and the API logs to `log`, or
 * by default to the console.
 */
export async function testApi(
  options: { undeliverable?: readonly string[]; coach?: CoachOptions; log?: Logger } = {},
) {
  const client = new PGlite();
  const db = drizzle({ client, schema });
  await migrate(db, { migrationsFolder: path.join(import.meta.dirname, '..', 'drizzle') });
  const mailbox: Email[] = [];
  const mailer: Mailer = {
    send(email) {
      if (options.undeliverable?.includes(email.to) === true) {
        return Promise.reject(new Error(`The email service refused ${email.to}.`));
      }
      mailbox.push(email);
      return Promise.resolve();
    },
  };
  // The service's secret, which also seals the keys of the staff's authenticator apps.
  const secret = randomBytes(32).toString('hex');
  const auth = createAuth({
    db,
    mailer,
    secret,
    baseURL: 'http://localhost',
    ...(options.log === undefined ? {} : { log: options.log }),
  });
  const app = createApp({
    db,
    auth,
    mailer,
    appUrl: testAppUrl,
    coach: options.coach,
    ...(options.log === undefined ? {} : { log: options.log }),
  });
  return { db, auth, app, mailbox, secret, close: () => client.close() };
}

/** Adds an invitation as the admin will send it (SWR-ADM-007). */
export async function invite(
  api: TestApi,
  email: string,
  options: { daysAgo?: number; accessEndsOn?: string; used?: boolean } = {},
): Promise<string> {
  const sentAt = new Date(Date.now() - (options.daysAgo ?? 1) * day);
  const [invitation] = await api.db
    .insert(schema.invitations)
    .values({
      email,
      sentAt,
      accessEndsOn: options.accessEndsOn ?? '2027-06-30',
      usedAt: options.used === true ? sentAt : null,
    })
    .returning();
  if (invitation === undefined) throw new Error('The invitation was not stored.');
  return invitation.id;
}

function post(api: TestApi, route: string, body: object, headers: Record<string, string> = {}) {
  return api.app.request(`/api/auth${route}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });
}

/** Asks for a sign-in code, as the app's sign-in screen does. */
export function requestCode(api: TestApi, email: string) {
  return post(api, '/email-otp/send-verification-otp', { email, type: 'sign-in' });
}

/** Signs in with a code, as the app's sign-in screen does. */
export function signIn(
  api: TestApi,
  email: string,
  code: string,
  headers: Record<string, string> = {},
) {
  return post(api, '/sign-in/email-otp', { email, otp: code }, headers);
}

/** The code in the newest email to the address. */
export function lastCode(api: TestApi, email: string): string {
  const text = api.mailbox.findLast((sent) => sent.to === email)?.text ?? '';
  const code = /\b(\d{6})\b/.exec(text)?.[1];
  if (code === undefined) throw new Error(`No sign-in code was sent to ${email}.`);
  return code;
}

/** Requests a code, signs in with it and returns the session token. */
export async function signedIn(api: TestApi, email: string): Promise<string> {
  await requestCode(api, email);
  const response = await signIn(api, email, lastCode(api, email));
  const { token } = (await response.json()) as { token?: string };
  if (response.status !== 200 || token === undefined) {
    throw new Error(`${email} could not sign in: ${String(response.status)}`);
  }
  return token;
}

/** The session that a token gives, as the app's requests send it, or null. */
export async function sessionOf(
  api: TestApi,
  token: string,
): Promise<{ user: { email: string } } | null> {
  const response = await api.app.request('/api/auth/get-session', {
    headers: { authorization: `Bearer ${token}` },
  });
  return (await response.json()) as { user: { email: string } } | null;
}

/** Makes the address a staff account with an authenticator app, as the operator does. */
export async function makeStaff(api: TestApi, email: string): Promise<void> {
  await addStaff(api.db, email, new Date(), { serviceSecret: api.secret });
}

/** The secret of the staff member's authenticator app, and the step of the last code used. */
async function authenticatorOf(
  api: TestApi,
  email: string,
): Promise<{ secret: Buffer; lastCodeStep: number | null }> {
  const [member] = await api.db
    .select({ authenticator: schema.staff.authenticator, lastCodeStep: schema.staff.lastCodeStep })
    .from(schema.staff)
    .innerJoin(schema.users, eq(schema.users.id, schema.staff.userId))
    .where(eq(schema.users.email, email));
  const secret =
    member?.authenticator === null || member?.authenticator === undefined
      ? undefined
      : unseal(member.authenticator, api.secret);
  if (member === undefined || secret === undefined) {
    throw new Error(`${email} has no authenticator app.`);
  }
  return { secret, lastCodeStep: member.lastCodeStep };
}

/**
 * The code that the staff member's authenticator app shows now, or the
 * next one when this one was used already, as a person waits for it.
 */
export async function authenticatorCode(api: TestApi, email: string): Promise<string> {
  const { secret, lastCodeStep } = await authenticatorOf(api, email);
  return codeOf(secret, Math.max(stepOf(new Date()), (lastCodeStep ?? -1) + 1));
}

/** A code that the authenticator app shows neither now nor 30 seconds before or after. */
export async function wrongAuthenticatorCode(api: TestApi, email: string): Promise<string> {
  const { secret } = await authenticatorOf(api, email);
  const step = stepOf(new Date());
  const valid = new Set([step - 1, step, step + 1].map((near) => codeOf(secret, near)));
  let code = 0;
  while (valid.has(String(code).padStart(6, '0'))) code += 1;
  return String(code).padStart(6, '0');
}

/** Confirms a staff session with the code from the authenticator app (SWR-API-088). */
export function confirmStaff(api: TestApi, token: string, code: string) {
  return api.app.request('/api/admin/two-factor', {
    method: 'POST',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify({ code }),
  });
}

/**
 * Makes the address a staff account, signs it in with a code by email and a
 * code from its authenticator app, and returns the session token.
 */
export async function staffSignedIn(api: TestApi, email: string): Promise<string> {
  await makeStaff(api, email);
  const token = await signedIn(api, email);
  const confirmed = await confirmStaff(api, token, await authenticatorCode(api, email));
  if (confirmed.status !== 200) {
    throw new Error(`${email} could not confirm the session: ${String(confirmed.status)}`);
  }
  return token;
}

/** The address of the account whose session the token holds. */
async function addressOfToken(api: TestApi, token: string): Promise<string | undefined> {
  const [account] = await api.db
    .select({ email: schema.users.email })
    .from(schema.sessions)
    .innerJoin(schema.users, eq(schema.users.id, schema.sessions.userId))
    .where(eq(schema.sessions.token, token));
  return account?.email;
}

/**
 * Calls an admin route with a session token, as the admin scripts do. When
 * the confirmation of a staff session has expired, it confirms the session
 * with the code from the authenticator app and calls again, as the scripts
 * ask the staff member for the code (ADR-012).
 */
export async function adminRequest(
  api: TestApi,
  token: string | undefined,
  method: 'GET' | 'POST',
  route: string,
  body?: object,
): Promise<Response> {
  const headers: Record<string, string> = { 'content-type': 'application/json' };
  if (token !== undefined) headers.authorization = `Bearer ${token}`;
  const send = () =>
    api.app.request(`/api/admin${route}`, {
      method,
      headers,
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  const response = await send();
  if (response.status !== 403 || token === undefined) return response;
  const refusal: unknown = await response
    .clone()
    .json()
    .catch(() => null);
  const email = await addressOfToken(api, token);
  if (
    typeof refusal !== 'object' ||
    refusal === null ||
    Reflect.get(refusal, 'twoFactor') !== 'required' ||
    email === undefined
  ) {
    return response;
  }
  await confirmStaff(api, token, await authenticatorCode(api, email));
  return send();
}
