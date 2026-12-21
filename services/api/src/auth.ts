import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { APIError, createAuthMiddleware } from 'better-auth/api';
import { bearer } from 'better-auth/plugins/bearer';
import { emailOTP } from 'better-auth/plugins/email-otp';
import { z } from 'zod';

import { recordCodeRequest } from './codes.ts';
import type { Database } from './db/database.ts';
import { accounts, sessions, users, verifications } from './db/schema.ts';
import { claimInvitations, hasValidInvitation, maySignIn } from './invitations.ts';
import { jsonLogger, type Logger } from './log.ts';
import { emailChangeCodeEmail, emailChangedNotice, signInCodeEmail, type Mailer } from './mail.ts';
import { chosenName } from './sync.ts';

/** The rules of the sign-in codes (SWR-API-009, SWR-API-010). */
export const signInCodes = { digits: 6, validMinutes: 10, allowedAttempts: 5 } as const;
/** A device session ends after this many days without a request (SWR-API-014). */
export const sessionDays = 90;
const day = 24 * 60 * 60;

export interface AuthOptions {
  db: Database;
  mailer: Mailer;
  /** At least 32 random characters from the service's secrets. */
  secret: string;
  /** The public address of the API. */
  baseURL: string;
  /** Where a failed notice of a changed address is logged. By default, the console. */
  log?: Logger;
}

const codeRequest = z.object({ email: z.string() });
/** The part of Better Auth's answer to a right sign-in code that the hook reads. */
const signedIn = z.looseObject({ token: z.string(), user: z.looseObject({ id: z.string() }) });
const emailChangeRequest = z.object({ newEmail: z.string() });

/**
 * Sign-in with Better Auth (tools landscape, section 6): one-time codes by
 * email, and device sessions that the app sends as bearer tokens. In the
 * pilot only invited testers can get an account (SWR-API-012). A signed-in
 * learner changes the address with a code sent to the new address, and the
 * old address gets a notice (SWR-API-015). The answer to a right code says
 * whether the code created the account, and gives the name that the learner
 * chose (SWR-API-107, SWR-API-108).
 */
export function createAuth({ db, mailer, secret, baseURL, log = jsonLogger }: AuthOptions) {
  // The accounts that a sign-in has created and whose answer has not gone
  // out yet. Only a right code creates an account through Better Auth, and
  // its answer takes the account out again.
  const created = new Set<string>();
  return betterAuth({
    secret,
    baseURL,
    database: drizzleAdapter(db, {
      provider: 'pg',
      schema: { user: users, session: sessions, account: accounts, verification: verifications },
    }),
    advanced: { database: { generateId: 'uuid' } },
    // Better Auth's warnings and errors go to the API's log as JSON lines,
    // with the name of an error but not its message, which may quote a
    // query with a session token (SWR-API-091).
    logger: {
      log(level, message, ...args: unknown[]) {
        log(level === 'error' || level === 'warn' ? level : 'info', {
          event: 'auth.message',
          message,
          error: args.find((arg) => arg instanceof Error)?.name ?? null,
        });
      },
    },
    // An unexpected error goes on to the app, which logs it in the same way
    // and answers 500, instead of to the console with its message.
    onAPIError: { throw: true },
    session: {
      expiresIn: sessionDays * day,
      // Every request moves the end of the session, so that it ends exactly
      // 90 days after the last request.
      updateAge: 0,
    },
    plugins: [
      emailOTP({
        otpLength: signInCodes.digits,
        expiresIn: signInCodes.validMinutes * 60,
        allowedAttempts: signInCodes.allowedAttempts,
        storeOTP: 'hashed',
        // The code goes to the new address only. Better Auth sends none when
        // another account has the address, and answers the same either way.
        changeEmail: { enabled: true },
        async sendVerificationOTP({ email, otp, type }) {
          if (type === 'change-email') {
            await mailer.send(emailChangeCodeEmail(email, otp, signInCodes.validMinutes));
            return;
          }
          // A code goes only to an address that can sign in, but the answer
          // to the request is the same either way.
          if (type === 'sign-in' && (await maySignIn(db, email, new Date()))) {
            await mailer.send(signInCodeEmail(email, otp, signInCodes.validMinutes));
          }
        },
      }),
      bearer(),
    ],
    hooks: {
      // The limit per address is checked before Better Auth makes a new code,
      // so that a refused request does not replace the code sent last. A code
      // for a new address counts against the same limit.
      before: createAuthMiddleware(async (ctx) => {
        const address =
          ctx.path === '/email-otp/send-verification-otp'
            ? codeRequest.safeParse(ctx.body).data?.email
            : ctx.path === '/email-otp/request-email-change'
              ? emailChangeRequest.safeParse(ctx.body).data?.newEmail
              : undefined;
        if (address === undefined) return;
        if (!(await recordCodeRequest(db, address.toLowerCase(), new Date()))) {
          throw new APIError('TOO_MANY_REQUESTS', {
            message: 'This address has had too many codes. Try again in an hour.',
          });
        }
      }),
      after: createAuthMiddleware(async (ctx) => {
        // The answer to a right code says whether the code created the
        // account, and gives the chosen name, or null (SWR-API-107,
        // SWR-API-108). A refused code keeps its answer.
        if (ctx.path === '/sign-in/email-otp') {
          const answer = signedIn.safeParse(ctx.context.returned);
          if (!answer.success) return undefined;
          const { id } = answer.data.user;
          return ctx.json({
            ...answer.data,
            newAccount: created.delete(id),
            chosenName: await chosenName(db, id),
          });
        }
        // After a change of address, the notice goes to the old address. The
        // session of the request still holds the old address, and the new
        // session the new one.
        if (ctx.path !== '/email-otp/change-email' || ctx.context.returned instanceof Error) {
          return undefined;
        }
        const before = ctx.context.session?.user.email;
        const after = ctx.context.newSession?.user.email;
        if (before === undefined || after === undefined || before === after) return undefined;
        try {
          await mailer.send(emailChangedNotice(before));
        } catch {
          // The address has changed. The log names no address (SWR-API-091).
          log('error', { event: 'email-change-notice-failed' });
        }
        return undefined;
      }),
    },
    databaseHooks: {
      user: {
        create: {
          // A new account keeps no name or picture address from the request:
          // the chosen name and picture are answers that the sync keeps,
          // checked (SWR-API-106, G-2 of the data inventory).
          async before(user) {
            if (!(await hasValidInvitation(db, user.email.toLowerCase(), new Date()))) {
              throw new APIError('FORBIDDEN', { message: 'This address has no valid invitation.' });
            }
            return { data: { ...user, name: '', image: null } };
          },
          after(user) {
            created.add(user.id);
            return Promise.resolve();
          },
        },
      },
      session: {
        create: {
          // The API keeps no IP address or user agent of a session.
          before() {
            return Promise.resolve({ data: { ipAddress: null, userAgent: null } });
          },
          async after(session) {
            await claimInvitations(db, session.userId, new Date());
          },
        },
      },
    },
  });
}

export type Auth = ReturnType<typeof createAuth>;
