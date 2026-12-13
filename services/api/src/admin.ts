import { Hono } from 'hono';
import { z } from 'zod';

import { moveAccount } from './accounts.ts';
import type { Auth } from './auth.ts';
import { changeCoachLimits, coachCostView, coachLimitChanges } from './coach.ts';
import type { Database } from './db/database.ts';
import { endEntitlement, entitlementsOf } from './entitlements.ts';
import { invitationList, sendInvitations, swedishDate } from './invitations.ts';
import type { Mailer } from './mail.ts';
import { changeReportState, editorStates, errorReportList } from './reports.ts';
import {
  accountWithAddress,
  confirmSession,
  holderOfEntitlement,
  logStaffAccess,
  maxWrongCodes,
  maxWrongCodesOfAccount,
  staffState,
} from './staff.ts';
import { crashFreeWeek } from './telemetry.ts';

export interface AdminOptions {
  db: Database;
  auth: Auth;
  mailer: Mailer;
  /** The web page where testers download the app, which the invitation links to. */
  appUrl: string;
}

/** The most addresses in one request, well above the pilot's testers. */
const maxInvitations = 500;

const address = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email({ error: 'must be an email address' }));

const invitationRequest = z.object({
  emails: z.array(address).min(1).max(maxInvitations),
  accessEndsOn: z.iso.date({ error: 'must be a date such as 2027-03-31' }),
});

const entitlementQuery = z.object({ email: address });

const moveRequest = z
  .object({ from: address, to: address })
  .refine((move) => move.from !== move.to, { error: 'The new address is the old one.' });

const moveRefusals = {
  'not found': { status: 404, error: 'There is no account with the old address.' },
  'in use': { status: 409, error: 'Another account has the new address.' },
} as const;

/** A day of the week to count, the current week by default. */
const weekQuery = z.object({
  week: z.iso.date({ error: 'must be a date such as 2026-12-07' }).optional(),
});

const refusals = {
  'not found': { status: 404, error: 'There is no such entitlement.' },
  'not given': {
    status: 409,
    error: 'Only access that the business owner gave can be ended. A purchase ends with a refund.',
  },
  'not current': { status: 409, error: 'The access has already ended.' },
} as const;

/** What the admin's middleware knows about the request. */
interface AdminEnv {
  Variables: {
    /** The staff account and its device session. */
    staff: { userId: string; sessionId: string };
    /** Whether a code from the authenticator app confirmed the session (SWR-API-088). */
    confirmed: boolean;
    /** The account that the request concerns, for the access log (SWR-API-089). */
    affected: string | null;
  };
}

const twoFactorRequest = z.object({ code: z.string().max(20) });

/**
 * The admin functions of the pilot (ADR-001): invitations, the ending of
 * given access, the move of an account to a new address, the handling of
 * error reports, the share of app sessions without a crash, and the coach's
 * limits and costs. Every route needs the session of a staff account
 * (SYS-149), which the admin scripts in `tools/admin` send as a bearer
 * token, confirmed with a code from the staff member's authenticator app in
 * the last 12 hours (SWR-API-088, ADR-012). Every request is logged with
 * the staff account, the time, the action and the account that it concerns
 * (SWR-API-089).
 */
export function adminRoutes({ db, auth, mailer, appUrl }: AdminOptions): Hono<AdminEnv> {
  const admin = new Hono<AdminEnv>();

  // Every request needs the session of a staff account with an authenticator
  // app, and every request that a staff account makes is logged.
  admin.use('*', async (c, next) => {
    const session = await auth.api.getSession({ headers: c.req.raw.headers });
    if (session === null) return c.json({ error: 'Sign in with a staff account.' }, 401);
    const staff = { userId: session.user.id, sessionId: session.session.id };
    const state = await staffState(db, staff.userId, staff.sessionId, new Date());
    if (state === 'not staff') {
      return c.json({ error: 'This account is not a staff account.' }, 403);
    }
    if (state === 'no authenticator') {
      return c.json(
        {
          error:
            'This staff account has no authenticator app yet. The operator sets it up with pnpm --filter @kortklar/api staff:add.',
        },
        403,
      );
    }
    c.set('staff', staff);
    c.set('confirmed', state === 'confirmed');
    c.set('affected', null);
    await next();
    await logStaffAccess(db, {
      staffUserId: staff.userId,
      at: new Date(),
      action: `${c.req.method} ${c.req.path}`,
      status: c.res.status,
      affectedUserId: c.get('affected'),
    });
    return undefined;
  });

  // Confirms the session with a code from the authenticator app (SWR-API-088).
  // It is the only route before the check below, so it works before that.
  admin.post('/two-factor', async (c) => {
    const request = twoFactorRequest.safeParse(await c.req.json().catch(() => null));
    if (!request.success) return c.json({ error: 'Give the code from the app.' }, 400);
    const confirmation = await confirmSession(
      db,
      c.get('staff'),
      request.data.code,
      new Date(),
      auth.options.secret,
    );
    switch (confirmation) {
      case 'confirmed':
        return c.json({ confirmed: true });
      case 'wrong code':
        return c.json(
          {
            error: `The code is wrong or was used already. After ${String(maxWrongCodes)} wrong codes the session ends.`,
          },
          401,
        );
      case 'session ended':
        return c.json(
          { error: 'Too many wrong codes. The session has ended: sign in again.' },
          401,
        );
      case 'locked':
        return c.json(
          {
            error: `${String(maxWrongCodesOfAccount)} wrong codes in a row have locked the account. The operator gives it a new key with pnpm --filter @kortklar/api staff:add --new-authenticator.`,
          },
          403,
        );
      case 'no authenticator':
        return c.json({ error: 'This staff account has no authenticator app yet.' }, 403);
    }
  });

  // Every other route needs a session that a code confirmed in the last 12
  // hours. The admin scripts then ask for the code and call again.
  admin.use('*', async (c, next) => {
    if (!c.get('confirmed')) {
      return c.json(
        {
          error: 'Confirm the session with the code from your authenticator app.',
          twoFactor: 'required',
        },
        403,
      );
    }
    await next();
    return undefined;
  });

  // Invites testers to the pilot and sends the invitations (SWR-ADM-007).
  admin.post('/invitations', async (c) => {
    const now = new Date();
    const request = invitationRequest.safeParse(await c.req.json().catch(() => null));
    if (!request.success) {
      return c.json({ error: 'Invalid invitations.', issues: z.flattenError(request.error) }, 400);
    }
    if (request.data.accessEndsOn < swedishDate(now)) {
      return c.json({ error: 'The end date of the access has passed.' }, 400);
    }
    const emails = [...new Set(request.data.emails)];
    const result = await sendInvitations(
      db,
      mailer,
      { emails, accessEndsOn: request.data.accessEndsOn, appUrl },
      now,
    );
    return c.json(result, result.sent.length > 0 ? 201 : 502);
  });

  // The invitations with their states: sent, used or expired (SWR-ADM-008).
  admin.get('/invitations', async (c) => {
    return c.json({ invitations: await invitationList(db, new Date()) });
  });

  // The entitlements of an account, found by its address.
  admin.get('/entitlements', async (c) => {
    const query = entitlementQuery.safeParse(c.req.query());
    if (!query.success) return c.json({ error: 'Give the email address of an account.' }, 400);
    const found = await entitlementsOf(db, query.data.email, new Date());
    c.set('affected', await accountWithAddress(db, query.data.email));
    if (found === undefined) {
      return c.json({ error: 'There is no account with that address.' }, 404);
    }
    return c.json({ entitlements: found });
  });

  // Ends given access before its end date (SWR-ADM-026, SWR-API-103).
  admin.post('/entitlements/:id/end', async (c) => {
    const id = z.uuid().safeParse(c.req.param('id'));
    if (!id.success) return c.json({ error: refusals['not found'].error }, 404);
    c.set('affected', await holderOfEntitlement(db, id.data));
    const result = await endEntitlement(db, id.data, new Date());
    if ('refused' in result) {
      const { status, error } = refusals[result.refused];
      return c.json({ error }, status);
    }
    return c.json({ entitlement: result.ended });
  });

  // Moves a tester's account to a new address: the account keeps its
  // entitlements and answers, and its device sessions end (SWR-ADM-009).
  admin.post('/accounts/move', async (c) => {
    const request = moveRequest.safeParse(await c.req.json().catch(() => null));
    if (!request.success) {
      return c.json({ error: 'Invalid move.', issues: z.flattenError(request.error) }, 400);
    }
    c.set('affected', await accountWithAddress(db, request.data.from));
    const result = await moveAccount(db, request.data, new Date());
    if ('refused' in result) {
      const { status, error } = moveRefusals[result.refused];
      return c.json({ error }, status);
    }
    return c.json(result);
  });

  // The error reports, the newest first, with the time of resolution and
  // the reports open for more than 7 days (SWR-ADM-004, SWR-ADM-006).
  admin.get('/error-reports', async (c) => {
    return c.json({ reports: await errorReportList(db, new Date()) });
  });

  // Sets an error report to accepted, rejected or fixed (SWR-ADM-005).
  admin.post('/error-reports/:id/state', async (c) => {
    const id = z.uuid().safeParse(c.req.param('id'));
    if (!id.success) return c.json({ error: 'There is no such error report.' }, 404);
    const body = z
      .object({ state: z.enum(editorStates) })
      .safeParse(await c.req.json().catch(() => null));
    if (!body.success) {
      return c.json({ error: 'The state must be accepted, rejected or fixed.' }, 400);
    }
    const result = await changeReportState(db, id.data, body.data.state, new Date());
    if ('refused' in result) {
      return result.refused === 'not found'
        ? c.json({ error: 'There is no such error report.' }, 404)
        : c.json({ error: 'The error report already has that state.' }, 409);
    }
    return c.json({ report: result.changed });
  });

  // The share of the app sessions of a week that ended without a crash (SWR-API-075).
  admin.get('/crash-free', async (c) => {
    const query = weekQuery.safeParse(c.req.query());
    if (!query.success) {
      return c.json({ error: 'Invalid week.', issues: z.flattenError(query.error) }, 400);
    }
    const day =
      query.data.week === undefined ? new Date() : new Date(`${query.data.week}T00:00:00Z`);
    return c.json(await crashFreeWeek(db, day));
  });

  // The AI cost of the month, the cap, the share used and the daily limit (SWR-ADM-003).
  admin.get('/coach', async (c) => {
    return c.json(await coachCostView(db, new Date()));
  });

  // Sets the daily limit of coach questions, the monthly cap or both (SWR-ADM-001, SWR-ADM-002).
  admin.post('/coach/limits', async (c) => {
    const changes = coachLimitChanges.safeParse(await c.req.json().catch(() => null));
    if (!changes.success) {
      return c.json(
        {
          error:
            'Give dailyLimit, a whole number from 0 to 1000, or monthlyCap, in US dollars before VAT above 0 and at most 36, which is about SEK 500 with VAT (D-042).',
        },
        400,
      );
    }
    const now = new Date();
    await changeCoachLimits(db, changes.data, now);
    return c.json(await coachCostView(db, now));
  });

  return admin;
}
