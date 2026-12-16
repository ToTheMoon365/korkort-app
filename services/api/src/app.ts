import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';

import { adminRoutes, type AdminOptions } from './admin.ts';
import { pilotCatalogue } from './catalogue.ts';
import { coachRoutes, type CoachOptions } from './coach.ts';
import { contentReleases, contentRoutes, type ContentReleases } from './content.ts';
import { databaseAnswers } from './health.ts';
import { learnerRoutes } from './learner.ts';
import { jsonLogger, type Logger } from './log.ts';
import { orderRoutes, type PaymentOptions } from './orders.ts';
import { updateRoutes } from './updates.ts';

export interface AppOptions extends AdminOptions {
  /** The coach, or undefined while it is off (ADR-005, section 3). */
  coach?: CoachOptions | undefined;
  /** Mollie and the addresses of the checkout, or undefined while payments are off. */
  payments?: PaymentOptions | undefined;
  /**
   * The phase of the service, by default the pilot, in which no real money
   * moves: the API refuses to start with Mollie's live key (SWR-API-039).
   */
  phase?: 'pilot' | 'launch';
  /** Where the API logs. The default writes JSON lines. */
  log?: Logger;
  /**
   * The content releases that the API holds, by default none. They give the
   * free tier that the API serves without sign-in (SWR-API-062), and decide
   * which answers made without an account join it (SWR-API-105).
   */
  releases?: ContentReleases | undefined;
}

/**
 * The API's routes. The health check is at /health, Better Auth serves
 * sign-in and sessions under /api/auth, the admin functions are under
 * /api/admin, the coach is at /api/coach, the app's updates are under
 * /api/updates (ADR-010), and the prices, orders, Mollie's webhook, the free
 * tier of each package and the learner's sync and reports are under /api.
 */
export function createApp(options: AppOptions): Hono {
  if ((options.phase ?? 'pilot') === 'pilot' && options.payments?.provider.mode === 'live') {
    throw new Error(
      "The pilot moves no real money: give Mollie's test key, which starts with test_ (SWR-API-039, D-039).",
    );
  }
  const log = options.log ?? jsonLogger;
  const catalogue = options.catalogue ?? pilotCatalogue;
  const releases = options.releases ?? contentReleases([]);
  const app = new Hono();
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
  app.route('/api/coach', coachRoutes({ ...options, log, coach: options.coach }));
  app.route('/api/updates', updateRoutes(options));
  app.route('/api', orderRoutes({ ...options, catalogue, payments: options.payments, log }));
  app.route('/api', contentRoutes({ releases }));
  app.route('/api', learnerRoutes({ ...options, releases }));
  return app;
}
