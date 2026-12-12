import { Hono, type Context } from 'hono';
import { z } from 'zod';

import type { Auth } from './auth.ts';
import type { Database } from './db/database.ts';
import {
  errorReportRequest,
  officialResultRequest,
  storeErrorReport,
  storeOfficialResult,
} from './reports.ts';
import { sync, syncRequest } from './sync.ts';

export interface LearnerOptions {
  db: Database;
  auth: Auth;
}

/**
 * The learner's routes: the sync of answers, settings and entitlements
 * (WP-025), error reports (SWR-API-001) and official test results
 * (SWR-API-004). Each needs the session of the learner's device, sent as a
 * bearer token.
 */
export function learnerRoutes({ db, auth }: LearnerOptions): Hono {
  const learner = new Hono();

  /** The signed-in account, or undefined. */
  async function accountOf(c: Context): Promise<string | undefined> {
    const session = await auth.api.getSession({ headers: c.req.raw.headers });
    return session?.user.id;
  }

  learner.post('/error-reports', async (c) => {
    const userId = await accountOf(c);
    if (userId === undefined) return c.json({ error: 'Sign in to report an error.' }, 401);
    const report = errorReportRequest.safeParse(await c.req.json().catch(() => null));
    if (!report.success) {
      return c.json({ error: 'Invalid error report.', issues: z.flattenError(report.error) }, 400);
    }
    const id = await storeErrorReport(db, userId, report.data, new Date());
    return c.json({ id }, 201);
  });

  learner.post('/official-results', async (c) => {
    const userId = await accountOf(c);
    if (userId === undefined) return c.json({ error: 'Sign in to report a result.' }, 401);
    const result = officialResultRequest.safeParse(await c.req.json().catch(() => null));
    if (!result.success) {
      return c.json({ error: 'Invalid result.', issues: z.flattenError(result.error) }, 400);
    }
    const stored = await storeOfficialResult(db, userId, result.data, new Date());
    if ('refused' in stored)
      return c.json({ error: 'The date of the test is in the future.' }, 400);
    return c.json({ id: stored.stored }, 201);
  });

  learner.post('/sync', async (c) => {
    const userId = await accountOf(c);
    if (userId === undefined) return c.json({ error: 'Sign in to sync.' }, 401);
    const request = syncRequest.safeParse(await c.req.json().catch(() => null));
    if (!request.success) {
      return c.json({ error: 'Invalid sync.', issues: z.flattenError(request.error) }, 400);
    }
    const result = await sync(db, userId, request.data, new Date());
    if ('refused' in result) return c.json({ error: 'An answer has a time in the future.' }, 400);
    return c.json(result.synced);
  });

  return learner;
}
