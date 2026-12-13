import { Hono } from 'hono';
import { z } from 'zod';

import { moveAccount } from './accounts.ts';
import type { Auth } from './auth.ts';
import { pilotCatalogue, type Catalogue } from './catalogue.ts';
import { changeCoachLimits, coachCostView, coachLimitChanges } from './coach.ts';
import { addDays } from './days.ts';
import type { Database } from './db/database.ts';
import { endEntitlement, entitlementsOf } from './entitlements.ts';
import { invitationList, sendInvitations, swedishDate } from './invitations.ts';
import type { Mailer } from './mail.ts';
import { dailyMetricsBetween, previousSwedishDay, type MetricsPeriod } from './metrics.ts';
import { priceList, priceRequest, setPrice } from './prices.ts';
import { changeReportState, editorStates, errorReportList } from './reports.ts';
import { isStaff } from './staff.ts';
import {
  closeSurvey,
  createSurvey,
  stopReasonSummary,
  surveyList,
  surveyRequest,
  surveyResults,
} from './surveys.ts';
import { crashFreeWeek } from './telemetry.ts';
import { storeUpdate, updateList, updateRequest, updateWithManifest } from './updates.ts';

export interface AdminOptions {
  db: Database;
  auth: Auth;
  mailer: Mailer;
  /** The web page where testers download the app, which the invitation links to. */
  appUrl: string;
  /** The packages that the API sells, by default the pilot's car B package. */
  catalogue?: Catalogue;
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

/** A period of days, the 30 days up to yesterday in Sweden by default. */
const periodQuery = z.object({
  from: z.iso.date({ error: 'must be a date such as 2027-02-01' }).optional(),
  to: z.iso.date({ error: 'must be a date such as 2027-02-28' }).optional(),
});

/** The most days of metrics in one request: a year with a leap day. */
const maxMetricDays = 366;

const refusals = {
  'not found': { status: 404, error: 'There is no such entitlement.' },
  'not given': {
    status: 409,
    error: 'Only access that the business owner gave can be ended. A purchase ends with a refund.',
  },
  'not current': { status: 409, error: 'The access has already ended.' },
} as const;

/**
 * The admin functions of the pilot (ADR-001): invitations, the ending of
 * given access, the move of an account to a new address, the handling of
 * error reports, the share of app sessions without a crash, the daily
 * product metrics, the surveys and the reasons for stopping, the coach's
 * limits and costs, the prices, and the publishing of the app's updates.
 * Every route needs the session of a staff account (SYS-149), which the
 * admin scripts in `tools/admin` send as a bearer token.
 */
export function adminRoutes({
  db,
  auth,
  mailer,
  appUrl,
  catalogue = pilotCatalogue,
}: AdminOptions): Hono {
  const admin = new Hono();

  admin.use('*', async (c, next) => {
    const session = await auth.api.getSession({ headers: c.req.raw.headers });
    if (session === null) return c.json({ error: 'Sign in with a staff account.' }, 401);
    if (!(await isStaff(db, session.user.id))) {
      return c.json({ error: 'This account is not a staff account.' }, 403);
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
    if (found === undefined) {
      return c.json({ error: 'There is no account with that address.' }, 404);
    }
    return c.json({ entitlements: found });
  });

  // Ends given access before its end date (SWR-ADM-026, SWR-API-103).
  admin.post('/entitlements/:id/end', async (c) => {
    const id = z.uuid().safeParse(c.req.param('id'));
    if (!id.success) return c.json({ error: refusals['not found'].error }, 404);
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

  // Creates a survey for a group of accounts (SWR-ADM-013).
  admin.post('/surveys', async (c) => {
    const request = surveyRequest.safeParse(await c.req.json().catch(() => null));
    if (!request.success) {
      const problems = z.prettifyError(request.error);
      return c.json(
        { error: `Invalid survey.\n${problems}`, issues: z.flattenError(request.error) },
        400,
      );
    }
    const survey = await createSurvey(db, request.data, new Date());
    if (survey === 'ended') return c.json({ error: 'The last day of the survey has passed.' }, 400);
    return c.json({ survey }, 201);
  });

  // The surveys, the newest first, with their replies.
  admin.get('/surveys', async (c) => {
    return c.json({ surveys: await surveyList(db, new Date()) });
  });

  // The answers to each question of a survey (SWR-ADM-014).
  admin.get('/surveys/:id', async (c) => {
    const id = z.uuid().safeParse(c.req.param('id'));
    const results = id.success ? await surveyResults(db, id.data, new Date()) : undefined;
    if (results === undefined) return c.json({ error: 'There is no such survey.' }, 404);
    return c.json(results);
  });

  // Closes a survey before its last day, so that the app no longer shows it.
  admin.post('/surveys/:id/close', async (c) => {
    const id = z.uuid().safeParse(c.req.param('id'));
    const closed = id.success ? await closeSurvey(db, id.data, new Date()) : 'not found';
    if (closed === 'not found') return c.json({ error: 'There is no such survey.' }, 404);
    if (closed === 'closed') return c.json({ error: 'The survey is already closed.' }, 409);
    return c.json({ survey: closed });
  });

  // The reasons for stopping with the count of each and the free texts (SWR-ADM-015).
  admin.get('/stop-reasons', async (c) => {
    return c.json(await stopReasonSummary(db));
  });

  // The share of the app sessions of a week that ended without a crash (SWR-API-075).
  admin.get('/crash-free', async (c) => {
    const query = weekQuery.safeParse(c.req.query());
    if (!query.success) {
      return c.json({ error: 'Invalid week.', issues: z.flattenError(query.error) }, 400);
    }
    return c.json(await crashFreeWeek(db, query.data.week ?? swedishDate(new Date())));
  });

  // The daily product metrics of a period (SWR-API-069, SWR-ADM-010).
  admin.get('/metrics', async (c) => {
    const query = periodQuery.safeParse(c.req.query());
    if (!query.success) {
      return c.json({ error: 'Invalid period.', issues: z.flattenError(query.error) }, 400);
    }
    const to = query.data.to ?? previousSwedishDay(new Date());
    const from = query.data.from ?? addDays(to, -29);
    if (from > to) return c.json({ error: 'The period ends before it starts.' }, 400);
    if (addDays(from, maxMetricDays) <= to) {
      return c.json({ error: `A period has at most ${String(maxMetricDays)} days.` }, 400);
    }
    const period: MetricsPeriod = { from, to, days: await dailyMetricsBetween(db, from, to) };
    return c.json(period);
  });

  // Publishes an update of the app that the publish command signed (SWR-API-100, SWR-API-101).
  admin.post('/updates', async (c) => {
    const request = updateRequest.safeParse(await c.req.json().catch(() => null));
    if (!request.success) {
      return c.json({ error: 'Invalid update.', issues: z.flattenError(request.error) }, 400);
    }
    const result = await storeUpdate(db, request.data);
    if ('refused' in result) {
      const malformed = result.refused === 'invalid manifest' || result.refused === 'wrong file';
      return c.json({ error: result.reason, refused: result.refused }, malformed ? 400 : 409);
    }
    return c.json({ update: result.stored }, 201);
  });

  // The app's updates, the newest first, with the requests that got each (PD-023).
  admin.get('/updates', async (c) => {
    return c.json({ updates: await updateList(db) });
  });

  // An update with its manifest, which a rollback serves again.
  admin.get('/updates/:id', async (c) => {
    const id = z.uuid().safeParse(c.req.param('id'));
    const found = id.success ? await updateWithManifest(db, id.data) : undefined;
    if (found === undefined) return c.json({ error: 'There is no such update.' }, 404);
    return c.json(found);
  });

  // The price of every package and country bundle for each access period (SWR-ADM-016).
  admin.get('/prices', async (c) => {
    return c.json({ prices: await priceList(db, catalogue) });
  });

  // Sets the price of a package or a country's bundle for an access period (SWR-ADM-016).
  admin.post('/prices', async (c) => {
    const request = priceRequest.safeParse(await c.req.json().catch(() => null));
    if (!request.success) {
      const error = `Invalid price.\n${z.prettifyError(request.error)}`;
      return c.json({ error, issues: z.flattenError(request.error) }, 400);
    }
    const price = await setPrice(db, catalogue, request.data, new Date());
    if (price === 'unknown product') {
      return c.json({ error: `There is no package or bundle ${request.data.product}.` }, 404);
    }
    return c.json({ price });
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
