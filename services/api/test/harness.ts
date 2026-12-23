// A test API on PGlite, PostgreSQL built for WebAssembly, with every
// migration run and a mailbox in memory instead of the email service.
import { randomBytes } from 'node:crypto';
import path from 'node:path';

import { PGlite } from '@electric-sql/pglite';
import type { ContentRelease } from '@teoriproffs/content-schema';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';

import {
  addStaff,
  contentReleases,
  createApp,
  createAuth,
  schema,
  type Catalogue,
  type CoachOptions,
  type Email,
  type Logger,
  type Mailer,
  type PaymentOptions,
} from '../src/index.ts';

export { fakeMollie, type FakeMollie } from './fake-mollie.ts';

export type TestApi = Awaited<ReturnType<typeof testApi>>;

const day = 24 * 60 * 60 * 1000;

/** The download page that the test API's invitations link to. */
export const testAppUrl = 'https://teoriproffs.example/app';

/**
 * A test API on a new database. `undeliverable` lists addresses to which the
 * email service refuses to send, as it does when an address does not exist.
 * The coach and the payments are off unless `coach` and `payments` are
 * given, the API sells the packages of `catalogue`, by default the pilot's,
 * holds the content `releases`, by default none, and it logs to `log`, or by
 * default to the console.
 */
export async function testApi(
  options: {
    undeliverable?: readonly string[];
    coach?: CoachOptions;
    payments?: PaymentOptions;
    catalogue?: Catalogue;
    log?: Logger;
    releases?: readonly ContentRelease[];
  } = {},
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
  const auth = createAuth({
    db,
    mailer,
    secret: randomBytes(32).toString('hex'),
    baseURL: 'http://localhost',
    ...(options.log === undefined ? {} : { log: options.log }),
  });
  const app = createApp({
    db,
    auth,
    mailer,
    appUrl: testAppUrl,
    coach: options.coach,
    payments: options.payments,
    ...(options.catalogue === undefined ? {} : { catalogue: options.catalogue }),
    ...(options.log === undefined ? {} : { log: options.log }),
    releases: contentReleases(options.releases ?? []),
  });
  return { db, auth, app, mailbox, close: () => client.close() };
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

/** Makes the address a staff account, signs it in and returns the session token. */
export async function staffSignedIn(api: TestApi, email: string): Promise<string> {
  await addStaff(api.db, email, new Date());
  return signedIn(api, email);
}

/** Calls an admin route with a session token, as the admin scripts do. */
export function adminRequest(
  api: TestApi,
  token: string | undefined,
  method: 'GET' | 'POST',
  route: string,
  body?: object,
) {
  const headers: Record<string, string> = { 'content-type': 'application/json' };
  if (token !== undefined) headers.authorization = `Bearer ${token}`;
  return api.app.request(`/api/admin${route}`, {
    method,
    headers,
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}

/**
 * The manifest part of an answer of the update server (SWR-API-099): its
 * text and its expo-signature header, or null for an answer without one.
 */
export async function manifestIn(
  response: Response,
): Promise<{ manifest: string; signature: string } | null> {
  const boundary = /boundary=([^;]+)/.exec(response.headers.get('content-type') ?? '')?.[1];
  if (boundary === undefined) return null;
  const body = await response.text();
  for (const part of body.split(`--${boundary}`)) {
    const [head, ...rest] = part.replace(/^\r\n/, '').split('\r\n\r\n');
    if (head?.includes('name="manifest"') !== true) continue;
    const signature = /^expo-signature: (.*)$/m.exec(head)?.[1]?.trim() ?? '';
    return { manifest: rest.join('\r\n\r\n').replace(/\r\n$/, ''), signature };
  }
  return null;
}
