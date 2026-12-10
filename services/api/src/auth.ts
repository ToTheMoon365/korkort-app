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
import { signInCodeEmail, type Mailer } from './mail.ts';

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
}

const codeRequest = z.object({ email: z.string() });

/**
 * Sign-in with Better Auth (tools landscape, section 6): one-time codes by
 * email, and device sessions that the app sends as bearer tokens. In the
 * pilot only invited testers can get an account (SWR-API-012).
 */
export function createAuth({ db, mailer, secret, baseURL }: AuthOptions) {
  return betterAuth({
    secret,
    baseURL,
    database: drizzleAdapter(db, {
      provider: 'pg',
      schema: { user: users, session: sessions, account: accounts, verification: verifications },
    }),
    advanced: { database: { generateId: 'uuid' } },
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
        async sendVerificationOTP({ email, otp, type }) {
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
      // so that a refused request does not replace the code sent last.
      before: createAuthMiddleware(async (ctx) => {
        if (ctx.path !== '/email-otp/send-verification-otp') return;
        const request = codeRequest.safeParse(ctx.body);
        if (!request.success) return;
        if (!(await recordCodeRequest(db, request.data.email.toLowerCase(), new Date()))) {
          throw new APIError('TOO_MANY_REQUESTS', {
            message: 'This address has had too many sign-in codes. Try again in an hour.',
          });
        }
      }),
    },
    databaseHooks: {
      user: {
        create: {
          async before(user) {
            if (!(await hasValidInvitation(db, user.email.toLowerCase(), new Date()))) {
              throw new APIError('FORBIDDEN', { message: 'This address has no valid invitation.' });
            }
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
