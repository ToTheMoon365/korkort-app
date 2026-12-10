// A test API on PGlite, PostgreSQL built for WebAssembly, with every
// migration run and a mailbox in memory instead of the email service.
import { randomBytes } from 'node:crypto';
import path from 'node:path';

import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';

import { createApp, createAuth, schema, type Email } from '../src/index.ts';

export type TestApi = Awaited<ReturnType<typeof testApi>>;

const day = 24 * 60 * 60 * 1000;

export async function testApi() {
  const client = new PGlite();
  const db = drizzle({ client, schema });
  await migrate(db, { migrationsFolder: path.join(import.meta.dirname, '..', 'drizzle') });
  const mailbox: Email[] = [];
  const auth = createAuth({
    db,
    mailer: {
      send(email) {
        mailbox.push(email);
        return Promise.resolve();
      },
    },
    secret: randomBytes(32).toString('hex'),
    baseURL: 'http://localhost',
  });
  return { db, auth, app: createApp(auth), mailbox, close: () => client.close() };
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
