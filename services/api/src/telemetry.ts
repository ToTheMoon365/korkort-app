// The app's own measures (WP-034): the start of each app session
// (SWR-APP-131) under the account's analytics ID and never its ID
// (SWR-API-070), the crash reports (SWR-APP-132), and the share of app
// sessions without a crash in each week (SWR-API-075). The device's side is
// in packages/local-store/src/telemetry.ts.
import { and, countDistinct, eq, gte, lt } from 'drizzle-orm';
import { z } from 'zod';

import type { Database } from './db/database.ts';
import { appPlatforms, appSessions, crashReports, users } from './db/schema.ts';

const day = 24 * 60 * 60 * 1000;

/** How long the API keeps a crash report (PD-014). */
export const crashReportDays = 90;

/** A version such as 1.2.0, 35 or 18.2. */
const version = z
  .string()
  .min(1)
  .max(40)
  .regex(/^[\w.+ -]+$/, { error: 'must be a version such as 1.2.0' });

/** A time in milliseconds since 1970. */
const time = z.number().int().min(0);

/** The start of an app session as the app sends it. */
export const appSessionRequest = z.object({
  id: z.uuid(),
  startedAt: time,
  appVersion: version,
  platform: z.enum(appPlatforms),
  osVersion: version,
});

/** A crash report as the app sends it, without personal data (SWR-APP-133). */
export const crashReportRequest = z.object({
  id: z.uuid(),
  sessionId: z.uuid(),
  occurredAt: time,
  fatal: z.boolean(),
  appVersion: version,
  platform: z.enum(appPlatforms),
  osVersion: version,
  errorName: z.string().max(100),
  message: z.string().max(500),
  stack: z.string().max(8000),
});

export type TelemetryResult = 'stored' | 'future';

/** Whether a time has not come yet, with a day's margin for clocks. */
function fromTheFuture(at: number, now: Date): boolean {
  return at > now.getTime() + day;
}

/**
 * Stores the start of an app session under the account's analytics ID. A
 * session that the API has already is not stored twice, because the app
 * sends it again when an answer got lost.
 */
export async function storeAppSession(
  db: Database,
  userId: string,
  session: z.output<typeof appSessionRequest>,
  now: Date,
): Promise<TelemetryResult> {
  if (fromTheFuture(session.startedAt, now)) return 'future';
  const [account] = await db
    .select({ analyticsId: users.analyticsId })
    .from(users)
    .where(eq(users.id, userId));
  if (account === undefined) throw new Error(`There is no account ${userId}.`);
  await db
    .insert(appSessions)
    .values({
      ...session,
      analyticsId: account.analyticsId,
      startedAt: new Date(session.startedAt),
    })
    .onConflictDoNothing();
  return 'stored';
}

/** Stores a crash report once, named only by its app session. */
export async function storeCrashReport(
  db: Database,
  report: z.output<typeof crashReportRequest>,
  now: Date,
): Promise<TelemetryResult> {
  if (fromTheFuture(report.occurredAt, now)) return 'future';
  await db
    .insert(crashReports)
    .values({ ...report, occurredAt: new Date(report.occurredAt) })
    .onConflictDoNothing();
  return 'stored';
}

/** The share of the app sessions of a week that ended without a crash (SWR-API-075). */
export interface CrashFreeWeek {
  /** The Monday that starts the week, such as 2026-12-07. */
  week: string;
  sessions: number;
  /** The sessions with at least one crash, an error that ended the app. */
  crashed: number;
  /** The share without a crash in percent, with one decimal, or null for a week without sessions. */
  crashFree: number | null;
}

/** The Monday of the week that holds the date, in UTC. */
export function mondayOf(date: Date): Date {
  const monday = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  monday.setUTCDate(monday.getUTCDate() - ((monday.getUTCDay() + 6) % 7));
  return monday;
}

/** Counts the app sessions that started in the week of the date, and those with a crash. */
export async function crashFreeWeek(db: Database, date: Date): Promise<CrashFreeWeek> {
  const start = mondayOf(date);
  const end = new Date(start.getTime() + 7 * day);
  const inWeek = and(gte(appSessions.startedAt, start), lt(appSessions.startedAt, end));
  const [all] = await db
    .select({ sessions: countDistinct(appSessions.id) })
    .from(appSessions)
    .where(inWeek);
  const [withCrash] = await db
    .select({ crashed: countDistinct(appSessions.id) })
    .from(appSessions)
    .innerJoin(
      crashReports,
      and(eq(crashReports.sessionId, appSessions.id), eq(crashReports.fatal, true)),
    )
    .where(inWeek);
  const sessions = all?.sessions ?? 0;
  const crashed = withCrash?.crashed ?? 0;
  return {
    week: start.toISOString().slice(0, 10),
    sessions,
    crashed,
    crashFree: sessions === 0 ? null : Math.round((1000 * (sessions - crashed)) / sessions) / 10,
  };
}

/** Deletes the crash reports that are older than 90 days (PD-014), and returns how many. */
export async function deleteOldCrashReports(db: Database, now: Date): Promise<number> {
  const deleted = await db
    .delete(crashReports)
    .where(lt(crashReports.occurredAt, new Date(now.getTime() - crashReportDays * day)))
    .returning({ id: crashReports.id });
  return deleted.length;
}
