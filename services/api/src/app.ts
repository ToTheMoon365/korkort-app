import { Hono } from 'hono';

import { adminRoutes, type AdminOptions } from './admin.ts';
import { learnerRoutes } from './learner.ts';

export type AppOptions = AdminOptions;

/**
 * The API's routes. Better Auth serves sign-in and sessions under
 * /api/auth, the admin functions are under /api/admin, and the learner's
 * reports are under /api.
 */
export function createApp(options: AppOptions): Hono {
  const app = new Hono();
  app.get('/health', (c) => c.json({ ok: true }));
  app.on(['GET', 'POST'], '/api/auth/*', (c) => options.auth.handler(c.req.raw));
  app.route('/api/admin', adminRoutes(options));
  app.route('/api', learnerRoutes(options));
  return app;
}
