import { Hono } from 'hono';

import { adminRoutes, type AdminOptions } from './admin.ts';
import { pilotCatalogue } from './catalogue.ts';
import { coachRoutes, type CoachOptions } from './coach.ts';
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
}

/**
 * The API's routes. Better Auth serves sign-in and sessions under
 * /api/auth, the admin functions are under /api/admin, the coach is at
 * /api/coach, the app's updates are under /api/updates (ADR-010), and the
 * prices, orders, Mollie's webhook and the learner's sync and reports are
 * under /api.
 */
export function createApp(options: AppOptions): Hono {
  if ((options.phase ?? 'pilot') === 'pilot' && options.payments?.provider.mode === 'live') {
    throw new Error(
      "The pilot moves no real money: give Mollie's test key, which starts with test_ (SWR-API-039, D-039).",
    );
  }
  const log = options.log ?? jsonLogger;
  const catalogue = options.catalogue ?? pilotCatalogue;
  const app = new Hono();
  app.get('/health', (c) => c.json({ ok: true }));
  app.on(['GET', 'POST'], '/api/auth/*', (c) => options.auth.handler(c.req.raw));
  app.route('/api/admin', adminRoutes(options));
  app.route('/api/coach', coachRoutes({ ...options, log, coach: options.coach }));
  app.route('/api/updates', updateRoutes(options));
  app.route('/api', orderRoutes({ ...options, catalogue, payments: options.payments, log }));
  app.route('/api', learnerRoutes(options));
  return app;
}
