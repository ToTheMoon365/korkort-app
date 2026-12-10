import { Hono } from 'hono';

import type { Auth } from './auth.ts';

/** The API's routes. Better Auth serves sign-in and sessions under /api/auth. */
export function createApp(auth: Auth): Hono {
  const app = new Hono();
  app.get('/health', (c) => c.json({ ok: true }));
  app.on(['GET', 'POST'], '/api/auth/*', (c) => auth.handler(c.req.raw));
  return app;
}
