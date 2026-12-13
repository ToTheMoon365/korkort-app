// The daily product metrics (SWR-API-069): the new accounts, the daily,
// weekly and monthly active users, the active free-tier users, the
// purchases, the paying users and the share of free-tier users who bought
// within 30 days. A daily job counts them for the previous day in Swedish
// time, from the accounts, the app sessions and the entitlements, and keeps
// only the counts (SWR-API-070). The admin reads them for a period
// (SWR-ADM-010).
import {
  and,
  count,
  countDistinct,
  eq,
  exists,
  gte,
  inArray,
  isNotNull,
  isNull,
  lt,
  lte,
  max,
  notExists,
  notInArray,
  or,
  sql,
} from 'drizzle-orm';

import { addDays, startOfSwedishDay } from './days.ts';
import type { Database } from './db/database.ts';
import { appSessions, dailyMetrics, entitlements, users } from './db/schema.ts';
import { swedishDate } from './invitations.ts';

/**
 * The sources of access that someone paid for (SWR-API-041). An invitation,
 * a school licence and a free access code give access without a purchase by
 * the learner. In the pilot, every entitlement comes from an invitation.
 */
export const paidSources = [
  'web-purchase',
  'store-purchase',
  'guardian-purchase',
  'gift-code',
] as const;

/** The metrics of one day, as the admin shows them. */
export interface DailyMetricsView {
  /** The day in Swedish time, such as 2027-02-10. */
  day: string;
  /** The accounts created on the day. */
  newAccounts: number;
  /** The accounts with an app session that started on the day. */
  dailyActive: number;
  /** The accounts with an app session in the 7 days up to and including the day. */
  weeklyActive: number;
  /** The accounts with an app session in the 30 days up to and including the day. */
  monthlyActive: number;
  /** The daily active accounts without access to any package at the end of the day. */
  activeFree: number;
  /** The purchases made on the day. */
  purchases: number;
  /** The accounts with access from a purchase at the end of the day. */
  paying: number;
  /** The accounts created 30 days before the day without access given to them. */
  cohort: number;
  /** The accounts of the cohort that bought within 30 days of their creation. */
  converted: number;
  /** The converted share of the cohort in percent, with one decimal, or null for an empty cohort. */
  conversion: number | null;
}

/** The metrics of a period of days, as the admin route answers. */
export interface MetricsPeriod {
  /** The first day of the period. */
  from: string;
  /** The last day of the period. */
  to: string;
  /** The days of the period that the daily job has counted, in order. */
  days: DailyMetricsView[];
}

/** The counts of a day, which the daily job stores. */
type DailyCounts = Omit<DailyMetricsView, 'day' | 'conversion'>;

/** Counts the metrics of a day in Swedish time. */
async function countDailyMetrics(db: Database, day: string): Promise<DailyCounts> {
  const start = startOfSwedishDay(day);
  const end = startOfSwedishDay(addDays(day, 1));
  const paid = [...paidSources];

  /** The accounts with an app session that started from the first day to the end of the day. */
  async function active(firstDay: string): Promise<number> {
    const [row] = await db
      .select({ value: countDistinct(appSessions.analyticsId) })
      .from(appSessions)
      .where(
        and(
          isNotNull(appSessions.analyticsId),
          gte(appSessions.startedAt, startOfSwedishDay(firstDay)),
          lt(appSessions.startedAt, end),
        ),
      );
    return row?.value ?? 0;
  }

  /** Whether an entitlement gives access at the end of the day. */
  const holdsAtEnd = and(
    lt(entitlements.createdAt, end),
    gte(entitlements.endsOn, day),
    or(isNull(entitlements.endedAt), gte(entitlements.endedAt, end)),
  );

  const [newAccounts] = await db
    .select({ value: count() })
    .from(users)
    .where(and(gte(users.createdAt, start), lt(users.createdAt, end)));

  const [activeFree] = await db
    .select({ value: countDistinct(appSessions.analyticsId) })
    .from(appSessions)
    .where(
      and(
        isNotNull(appSessions.analyticsId),
        gte(appSessions.startedAt, start),
        lt(appSessions.startedAt, end),
        notExists(
          db
            .select({ one: sql`1` })
            .from(entitlements)
            .innerJoin(users, eq(entitlements.userId, users.id))
            .where(and(eq(users.analyticsId, appSessions.analyticsId), holdsAtEnd)),
        ),
      ),
    );

  // A purchase gives one or more entitlements at the same time: a country
  // bundle gives one for each package (SWR-API-038).
  const [purchases] = await db
    .select({ value: countDistinct(sql`(${entitlements.userId}, ${entitlements.createdAt})`) })
    .from(entitlements)
    .where(
      and(
        inArray(entitlements.source, paid),
        gte(entitlements.createdAt, start),
        lt(entitlements.createdAt, end),
      ),
    );

  const [paying] = await db
    .select({ value: countDistinct(entitlements.userId) })
    .from(entitlements)
    .where(and(inArray(entitlements.source, paid), holdsAtEnd));

  // The free-tier accounts created 30 days before: those that no invitation
  // or code gave access to.
  const cohortDay = addDays(day, -30);
  const inCohort = and(
    gte(users.createdAt, startOfSwedishDay(cohortDay)),
    lt(users.createdAt, startOfSwedishDay(addDays(cohortDay, 1))),
    notExists(
      db
        .select({ one: sql`1` })
        .from(entitlements)
        .where(
          and(
            eq(entitlements.userId, users.id),
            notInArray(entitlements.source, paid),
            lt(entitlements.createdAt, end),
          ),
        ),
    ),
  );
  const [cohort] = await db.select({ value: count() }).from(users).where(inCohort);
  const [converted] = await db
    .select({ value: count() })
    .from(users)
    .where(
      and(
        inCohort,
        exists(
          db
            .select({ one: sql`1` })
            .from(entitlements)
            .where(
              and(
                eq(entitlements.userId, users.id),
                inArray(entitlements.source, paid),
                lt(entitlements.createdAt, sql`${users.createdAt} + interval '720 hours'`),
              ),
            ),
        ),
      ),
    );

  return {
    newAccounts: newAccounts?.value ?? 0,
    dailyActive: await active(day),
    weeklyActive: await active(addDays(day, -6)),
    monthlyActive: await active(addDays(day, -29)),
    activeFree: activeFree?.value ?? 0,
    purchases: purchases?.value ?? 0,
    paying: paying?.value ?? 0,
    cohort: cohort?.value ?? 0,
    converted: converted?.value ?? 0,
  };
}

/** The converted share of a cohort in percent, with one decimal, or null for an empty cohort. */
function conversionOf({ cohort, converted }: { cohort: number; converted: number }): number | null {
  return cohort === 0 ? null : Math.round((1000 * converted) / cohort) / 10;
}

/** The last day that has ended in Sweden: the day that the daily job counts. */
export function previousSwedishDay(now: Date): string {
  return addDays(swedishDate(now), -1);
}

/** The most days that the daily job counts in one run. */
const maxDaysPerRun = 31;

/**
 * The days that the daily job counts: the last day that has ended in
 * Sweden, and the days before it that the job missed since the last day it
 * counted, such as while the service was down, at most 31 days in all.
 */
export async function daysToCount(db: Database, now: Date): Promise<string[]> {
  const last = previousSwedishDay(now);
  const [latest] = await db
    .select({ day: max(dailyMetrics.day) })
    .from(dailyMetrics)
    .where(lt(dailyMetrics.day, last));
  const earliest = addDays(last, 1 - maxDaysPerRun);
  let day = latest?.day == null ? last : addDays(latest.day, 1);
  if (day < earliest) day = earliest;
  const days: string[] = [];
  for (; day <= last; day = addDays(day, 1)) days.push(day);
  return days;
}

/**
 * Counts the metrics of a day that has ended in Sweden and stores them. It
 * counts the day again when the job runs a second time, such as after a
 * failure.
 */
export async function storeDailyMetrics(
  db: Database,
  day: string,
  now: Date,
): Promise<DailyMetricsView> {
  if (day >= swedishDate(now)) throw new Error(`The day ${day} has not ended in Sweden.`);
  const counts = await countDailyMetrics(db, day);
  await db
    .insert(dailyMetrics)
    .values({ day, ...counts, computedAt: now })
    .onConflictDoUpdate({ target: dailyMetrics.day, set: { ...counts, computedAt: now } });
  return { day, ...counts, conversion: conversionOf(counts) };
}

/** The stored metrics of the days from one day to another, in the order of the days. */
export async function dailyMetricsBetween(
  db: Database,
  from: string,
  to: string,
): Promise<DailyMetricsView[]> {
  const rows = await db
    .select({
      day: dailyMetrics.day,
      newAccounts: dailyMetrics.newAccounts,
      dailyActive: dailyMetrics.dailyActive,
      weeklyActive: dailyMetrics.weeklyActive,
      monthlyActive: dailyMetrics.monthlyActive,
      activeFree: dailyMetrics.activeFree,
      purchases: dailyMetrics.purchases,
      paying: dailyMetrics.paying,
      cohort: dailyMetrics.cohort,
      converted: dailyMetrics.converted,
    })
    .from(dailyMetrics)
    .where(and(gte(dailyMetrics.day, from), lte(dailyMetrics.day, to)))
    .orderBy(dailyMetrics.day);
  return rows.map((row) => ({ ...row, conversion: conversionOf(row) }));
}
