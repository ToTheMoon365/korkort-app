import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';

import { adminRoutes, type AdminOptions } from './admin.ts';
import { coachRoutes, type CoachOptions } from './coach.ts';
import { databaseAnswers } from './health.ts';
import { learnerRoutes } from './learner.ts';
import { jsonLogger, type Logger } from './log.ts';

export interface AppOptions extends AdminOptions {
  /** The coach, or undefined while it is off (ADR-005, section 3). */
  coach?: CoachOptions | undefined;
  /** Where the API logs. The default writes JSON lines. */
  log?: Logger;
}

/**
 * The API's routes. The health check is at /health, Better Auth serves
 * sign-in and sessions under /api/auth, the admin functions are under
 * /api/admin, the coach is at /api/coach, and the learner's sync and
 * reports are under /api.
 */
export function createApp(options: AppOptions): Hono {
  const app = new Hono();
  const log = options.log ?? jsonLogger;
  // An unexpected error is logged with its name only, because its message
  // may quote a query with a session token (SWR-API-091).
  app.onError((error, c) => {
    if (error instanceof HTTPException) return error.getResponse();
    log('error', { event: 'request.failed', error: error.name });
    return c.json({ error: 'The API failed. Try again later.' }, 500);
  });
  app.get('/health', async (c) =>
    (await databaseAnswers(options.db, log)) ? c.json({ ok: true }) : c.json({ ok: false }, 503),
  );
  app.on(['GET', 'POST'], '/api/auth/*', (c) => options.auth.handler(c.req.raw));
  app.route('/api/admin', adminRoutes(options));
  app.route(
    '/api/coach',
    coachRoutes({ ...options, log: options.log ?? jsonLogger, coach: options.coach }),
  );
  app.route('/api', learnerRoutes(options));
  return app;
}
