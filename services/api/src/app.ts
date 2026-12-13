import { Hono } from 'hono';

import { adminRoutes, type AdminOptions } from './admin.ts';
import { coachRoutes, type CoachOptions } from './coach.ts';
import { learnerRoutes } from './learner.ts';
import { jsonLogger, type Logger } from './log.ts';
import { updateRoutes } from './updates.ts';

export interface AppOptions extends AdminOptions {
  /** The coach, or undefined while it is off (ADR-005, section 3). */
  coach?: CoachOptions | undefined;
  /** Where the API logs. The default writes JSON lines. */
  log?: Logger;
}

/**
 * The API's routes. Better Auth serves sign-in and sessions under
 * /api/auth, the admin functions are under /api/admin, the coach is at
 * /api/coach, the app's updates are under /api/updates (ADR-010), and the
 * learner's sync and reports are under /api.
 */
export function createApp(options: AppOptions): Hono {
  const app = new Hono();
  app.get('/health', (c) => c.json({ ok: true }));
  app.on(['GET', 'POST'], '/api/auth/*', (c) => options.auth.handler(c.req.raw));
  app.route('/api/admin', adminRoutes(options));
  app.route(
    '/api/coach',
    coachRoutes({ ...options, log: options.log ?? jsonLogger, coach: options.coach }),
  );
  app.route('/api/updates', updateRoutes(options));
  app.route('/api', learnerRoutes(options));
  return app;
}
