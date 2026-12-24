// The AI gateway's module of the API (ADR-005): the coach route, which runs
// the core of @teoriproffs/coach, the storage of its counts, costs and
// conversations, the cap warning and the retention of conversations.
import {
  askCoach,
  coachQuestionSchema,
  defaultDailyLimit,
  modelTimeoutMs,
  pilotMonthlyCap,
  removeContactDetails,
  swedishDay,
  swedishMonth,
  type Coach,
  type CoachLimits,
  type CoachLogEntry,
  type CoachModel,
  type CoachQuestion,
  type CoachStore,
  type CoachTurn,
  type ModelSettings,
  type PriceTable,
} from '@teoriproffs/coach';
import type { ContentRelease } from '@teoriproffs/content-schema';
import { and, desc, eq, gt, gte, isNull, lt, sql } from 'drizzle-orm';
import { Hono } from 'hono';
import { stream } from 'hono/streaming';
import { z } from 'zod';

import type { Auth } from './auth.ts';
import type { Database } from './db/database.ts';
import {
  coachConversations,
  coachMonths,
  coachQuestionCounts,
  coachSettings,
  coachTurns,
} from './db/schema.ts';
import { validEntitlements } from './entitlements.ts';
import type { LogEntry, Logger, LogLevel } from './log.ts';
import { capWarningEmail, type Mailer } from './mail.ts';

/** The highest monthly cap that D-042 approves, about SEK 500 a month with VAT (ADR-005, section 5). */
export const maxMonthlyCap = pilotMonthlyCap;

/** The highest daily limit that the admin accepts, far above what a learner needs. */
export const maxDailyLimit = 1000;

/** The share of the cap at which the business owner gets the warning (SWR-AI-014, SYS-039). */
export const warningShare = 0.8;

/** How many days a conversation is kept after its last message (SWR-AI-024, SYS-143). */
export const conversationRetentionDays = 90;

/**
 * How many of the latest turns of a conversation go to the model with a new
 * question (SWR-AI-002). Three keep a follow-up question in context, and the
 * request stays near the size that the cost estimate of ADR-005 assumes.
 */
export const earlierTurnsSent = 3;

const day = 24 * 60 * 60 * 1000;

/** What the API needs to serve the coach. Without it, the coach route answers that the coach is off. */
export interface CoachOptions {
  /** The Bedrock adapter in production, and recorded answers in the tests. */
  model: CoachModel;
  modelSettings: ModelSettings;
  prices: PriceTable;
  /** The content release with the number in the package, or undefined when the API has none. */
  releases: (packageId: string, release: number) => ContentRelease | undefined;
  /** The business owner's address, to which the cap warning goes (SWR-AI-014). */
  ownerEmail: string;
  /** How long the gateway waits for the model's next event. The default is 10 seconds (SWR-AI-008). */
  timeoutMs?: number;
}

/** The business owner's limits, or the defaults when none are set (SWR-ADM-001, SWR-ADM-002). */
async function coachLimits(db: Database): Promise<CoachLimits> {
  const [row] = await db.select().from(coachSettings);
  return row === undefined
    ? { dailyLimit: defaultDailyLimit, monthlyCap: pilotMonthlyCap }
    : { dailyLimit: row.dailyLimit, monthlyCap: row.monthlyCap };
}

export const coachLimitChanges = z
  .strictObject({
    dailyLimit: z.int().min(0).max(maxDailyLimit).optional(),
    monthlyCap: z.number().positive().max(maxMonthlyCap).optional(),
  })
  .refine((changes) => changes.dailyLimit !== undefined || changes.monthlyCap !== undefined);

/** Changes the daily limit, the monthly cap or both, and returns the limits that apply. */
export async function changeCoachLimits(
  db: Database,
  changes: z.output<typeof coachLimitChanges>,
  now: Date,
): Promise<CoachLimits> {
  const current = await coachLimits(db);
  const next: CoachLimits = {
    dailyLimit: changes.dailyLimit ?? current.dailyLimit,
    monthlyCap: changes.monthlyCap ?? current.monthlyCap,
  };
  await db
    .insert(coachSettings)
    .values({ id: 1, ...next, changedAt: now })
    .onConflictDoUpdate({ target: coachSettings.id, set: { ...next, changedAt: now } });
  return next;
}

/** The AI cost of the month as the admin shows it (SWR-ADM-003). Sums are US dollars before VAT. */
export interface CoachCostView {
  month: string;
  cost: number;
  monthlyCap: number;
  /** The cost as a share of the cap, where 1 is the whole cap. */
  shareUsed: number;
  dailyLimit: number;
}

export async function coachCostView(db: Database, now: Date): Promise<CoachCostView> {
  const month = swedishMonth(now);
  const limits = await coachLimits(db);
  const [row] = await db.select().from(coachMonths).where(eq(coachMonths.month, month));
  const cost = row?.cost ?? 0;
  return {
    month,
    cost,
    monthlyCap: limits.monthlyCap,
    shareUsed: cost / limits.monthlyCap,
    dailyLimit: limits.dailyLimit,
  };
}

/**
 * The gateway's counts and costs in the database. Each change is a single
 * statement, so parallel questions cannot pass the daily limit. `afterCost`
 * runs after each cost is added.
 */
function databaseCoachStore(db: Database, afterCost: (month: string) => Promise<void>): CoachStore {
  const ofDay = (learnerId: string, date: string) =>
    and(eq(coachQuestionCounts.userId, learnerId), eq(coachQuestionCounts.day, date));
  return {
    async questionsAsked(learnerId, date) {
      const [row] = await db
        .select({ count: coachQuestionCounts.count })
        .from(coachQuestionCounts)
        .where(ofDay(learnerId, date));
      return row?.count ?? 0;
    },
    async countQuestion(learnerId, date, dailyLimit) {
      if (dailyLimit <= 0) return undefined;
      const [row] = await db
        .insert(coachQuestionCounts)
        .values({ userId: learnerId, day: date, count: 1 })
        .onConflictDoUpdate({
          target: [coachQuestionCounts.userId, coachQuestionCounts.day],
          set: { count: sql`${coachQuestionCounts.count} + 1` },
          setWhere: sql`${coachQuestionCounts.count} < ${dailyLimit}`,
        })
        .returning({ count: coachQuestionCounts.count });
      return row?.count;
    },
    async uncountQuestion(learnerId, date) {
      await db
        .update(coachQuestionCounts)
        .set({ count: sql`${coachQuestionCounts.count} - 1` })
        .where(and(ofDay(learnerId, date), gt(coachQuestionCounts.count, 0)));
    },
    async monthCost(month) {
      const [row] = await db
        .select({ cost: coachMonths.cost })
        .from(coachMonths)
        .where(eq(coachMonths.month, month));
      return row?.cost ?? 0;
    },
    async addCost(month, dollars) {
      await db
        .insert(coachMonths)
        .values({ month, cost: dollars })
        .onConflictDoUpdate({
          target: coachMonths.month,
          set: { cost: sql`${coachMonths.cost} + ${dollars}::double precision` },
        });
      await afterCost(month);
    },
  };
}

/**
 * Sends the business owner one warning in the month when its cost first
 * reaches 80% of the cap (SWR-AI-014). The month is marked before the email
 * goes, so that parallel calls send one, and unmarked if the email fails,
 * so that the next call tries again.
 */
async function warnNearCap(
  db: Database,
  warning: { mailer: Mailer; log: Logger; ownerEmail: string; monthlyCap: number },
  month: string,
  now: Date,
): Promise<void> {
  const { mailer, log, ownerEmail, monthlyCap } = warning;
  const [marked] = await db
    .update(coachMonths)
    .set({ warnedAt: now })
    .where(
      and(
        eq(coachMonths.month, month),
        isNull(coachMonths.warnedAt),
        gte(coachMonths.cost, warningShare * monthlyCap),
      ),
    )
    .returning({ cost: coachMonths.cost });
  if (marked === undefined) return;
  try {
    await mailer.send(capWarningEmail(ownerEmail, { month, cost: marked.cost, monthlyCap }));
    log('warn', { event: 'coach.cap-warning-sent', month, cost: marked.cost, monthlyCap });
  } catch (error) {
    await db.update(coachMonths).set({ warnedAt: null }).where(eq(coachMonths.month, month));
    log('error', { event: 'coach.cap-warning-failed', month, error: errorName(error) });
  }
}

/**
 * The month's AI cost total in the database, for the evaluation runner in
 * `tools/eval` (SWR-AI-013). The model calls of an evaluation run add to the
 * same total as the learners' questions, so the same monthly cap and the
 * same warning at 80% of it cover them (SWR-AI-012, SWR-AI-014).
 */
export function coachCostTotal(options: {
  db: Database;
  mailer: Mailer;
  log: Logger;
  ownerEmail: string;
}): Pick<CoachStore, 'monthCost' | 'addCost'> {
  const { db } = options;
  return databaseCoachStore(db, async (month) => {
    const { monthlyCap } = await coachLimits(db);
    await warnNearCap(db, { ...options, monthlyCap }, month, new Date());
  });
}

/** The latest turns of the learner's conversation about the practice question, the oldest first. */
async function earlierTurns(
  db: Database,
  userId: string,
  question: CoachQuestion,
): Promise<CoachTurn[]> {
  const rows = await db
    .select({ question: coachTurns.question, answer: coachTurns.answer })
    .from(coachTurns)
    .innerJoin(coachConversations, eq(coachTurns.conversationId, coachConversations.id))
    .where(
      and(
        eq(coachConversations.userId, userId),
        eq(coachConversations.package, question.packageId),
        eq(coachConversations.questionId, question.questionId),
      ),
    )
    .orderBy(desc(coachTurns.askedAt))
    .limit(earlierTurnsSent);
  return rows.reverse();
}

/** Stores an answered question in the learner's conversation about the practice question. */
async function storeTurn(
  db: Database,
  userId: string,
  question: CoachQuestion,
  answer: string,
  at: Date,
): Promise<void> {
  await db.transaction(async (tx) => {
    const [conversation] = await tx
      .insert(coachConversations)
      .values({
        userId,
        package: question.packageId,
        questionId: question.questionId,
        lastMessageAt: at,
      })
      .onConflictDoUpdate({
        target: [
          coachConversations.userId,
          coachConversations.package,
          coachConversations.questionId,
        ],
        set: { lastMessageAt: at },
      })
      .returning({ id: coachConversations.id });
    if (conversation === undefined) throw new Error('The conversation was not stored.');
    await tx.insert(coachTurns).values({
      conversationId: conversation.id,
      // The model never got the contact details, so they are not kept either (SWR-AI-023).
      question: removeContactDetails(question.text),
      answer,
      askedAt: at,
    });
  });
}

/**
 * Deletes the conversations whose last message is more than 90 days old,
 * with their turns (SWR-AI-024). The hosting runs it every day. Returns the
 * number deleted.
 */
export async function deleteOldConversations(db: Database, now: Date): Promise<number> {
  const before = new Date(now.getTime() - conversationRetentionDays * day);
  const deleted = await db
    .delete(coachConversations)
    .where(lt(coachConversations.lastMessageAt, before))
    .returning({ id: coachConversations.id });
  return deleted.length;
}

/**
 * Deletes the counts of questions of the days before today in Swedish time,
 * which the daily limit no longer needs. The hosting runs it with the
 * retention of conversations. Returns the number deleted.
 */
export async function deleteOldQuestionCounts(db: Database, now: Date): Promise<number> {
  const deleted = await db
    .delete(coachQuestionCounts)
    .where(lt(coachQuestionCounts.day, swedishDay(now)))
    .returning({ day: coachQuestionCounts.day });
  return deleted.length;
}

/** A log entry of the gateway with its level. It carries counts, costs and codes only (SWR-AI-025). */
function logEntry(entry: CoachLogEntry): [LogLevel, LogEntry] {
  switch (entry.event) {
    case 'question-refused':
      return ['info', { event: 'coach.question-refused', reason: entry.reason }];
    case 'model-failed':
      return [
        'error',
        { event: 'coach.model-failed', reason: entry.reason, error: entry.error ?? null },
      ];
    case 'citation-dropped':
      return [
        'warn',
        {
          event: 'coach.citation-dropped',
          citationType: entry.citation.type,
          documentIndex: entry.citation.documentIndex ?? null,
        },
      ];
    case 'event-invalid':
      return ['error', { event: 'coach.event-invalid', type: entry.type }];
    case 'model-call':
      return [
        'info',
        {
          event: 'coach.model-call',
          ...entry.usage,
          cost: entry.cost,
          stopReason: entry.stopReason,
        },
      ];
  }
}

/** The name of an error for the log. Its message may quote what was sent, so it stays out. */
function errorName(error: unknown): string {
  return error instanceof Error ? error.name : 'unknown';
}

export interface CoachRouteOptions {
  db: Database;
  auth: Auth;
  mailer: Mailer;
  log: Logger;
  coach: CoachOptions | undefined;
}

/**
 * The coach route (ADR-005). A signed-in learner with access to the package
 * sends a coach question, and the answer streams back as it arrives, one
 * event of the coach protocol per line (SWR-AI-006). An answered question
 * is stored in the conversation about the practice question, whose latest
 * turns go to the model with the next question.
 */
export function coachRoutes({ db, auth, mailer, log, coach: options }: CoachRouteOptions): Hono {
  const routes = new Hono();

  routes.post('/', async (c) => {
    const session = await auth.api.getSession({ headers: c.req.raw.headers });
    if (session === null) return c.json({ error: 'Sign in to ask the coach.' }, 401);
    const userId = session.user.id;
    const body = coachQuestionSchema.safeParse(await c.req.json().catch(() => null));
    if (!body.success) {
      return c.json({ error: 'Invalid coach question.', issues: z.flattenError(body.error) }, 400);
    }
    const question = body.data;
    const now = new Date();
    const access = await validEntitlements(db, userId, now);
    if (!access.some((entitlement) => entitlement.package === question.packageId)) {
      return c.json({ error: 'The account has no access to the package.' }, 403);
    }
    // The coach stays off until it has passed the quality gate (ADR-005, section 3).
    if (options === undefined) return c.json({ error: 'The coach is not switched on.' }, 503);

    const limits = await coachLimits(db);
    const warning = { mailer, log, ownerEmail: options.ownerEmail, monthlyCap: limits.monthlyCap };
    const gateway: Coach = {
      model: options.model,
      store: databaseCoachStore(db, (month) => warnNearCap(db, warning, month, new Date())),
      modelSettings: options.modelSettings,
      prices: options.prices,
      timeoutMs: options.timeoutMs ?? modelTimeoutMs,
      log: (entry) => {
        log(...logEntry(entry));
      },
    };
    const answer = askCoach(gateway, {
      learnerId: userId,
      question,
      release: options.releases(question.packageId, question.release),
      earlierTurns: await earlierTurns(db, userId, question),
      limits,
      at: now,
    });

    c.header('content-type', 'application/x-ndjson; charset=utf-8');
    c.header('cache-control', 'no-store');
    return stream(c, async (out) => {
      let next = await answer.next();
      while (next.done !== true) {
        await out.write(`${JSON.stringify(next.value)}\n`);
        if (out.aborted) {
          // Ends the model call. The core still adds its cost (SWR-AI-011).
          await answer.return({ result: 'unavailable' });
          return;
        }
        next = await answer.next();
      }
      if (next.value.result === 'answered') {
        await storeTurn(db, userId, question, next.value.answer, new Date());
      }
    });
  });

  return routes;
}
