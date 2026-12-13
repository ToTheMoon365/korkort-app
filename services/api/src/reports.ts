// Error reports and official test results from the learners (WP-023). The
// API stores them (SWR-API-001, SWR-API-002, SWR-API-004), and the admin
// lists the error reports and changes their states (SWR-ADM-004 to
// SWR-ADM-006). D-040 asks that every reported content error is resolved
// within 7 days.
import { asc, desc, eq, inArray } from 'drizzle-orm';
import { z } from 'zod';

import type { Database } from './db/database.ts';
import {
  errorReportCategories,
  errorReportChanges,
  errorReports,
  errorReportStates,
  officialResults,
  users,
} from './db/schema.ts';
import { swedishDate } from './invitations.ts';

/** The longest comment of an error report (SYS-048). */
export const maxCommentLength = 500;
/** An error report that is still open after this many days is overdue (D-040, SWR-ADM-006). */
export const resolutionDays = 7;

const day = 24 * 60 * 60 * 1000;

type ReportState = (typeof errorReportStates)[number];
/** The states that the content editor sets (SWR-ADM-005). */
export const editorStates = ['accepted', 'rejected', 'fixed'] as const;
/** The states in which a report is resolved. */
const resolved: readonly ReportState[] = ['rejected', 'fixed'];

/** An error report as the app sends it. */
export const errorReportRequest = z.object({
  /**
   * The ID that the device gave the report. A report that the device sends
   * again, because the API's response was lost, is then stored once
   * (SWR-APP-054). An app that sends none gets a new ID.
   */
  id: z.uuid().optional(),
  questionId: z
    .string()
    .max(100)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, { error: 'must be a question ID' }),
  contentVersion: z.number().int().min(1),
  contentLanguage: z.enum(['sv', 'en', 'ar', 'so']),
  category: z.enum(errorReportCategories),
  comment: z.string().trim().max(maxCommentLength).default(''),
});

/** An official result as the app sends it. */
export const officialResultRequest = z.object({
  /** The ID that the device gave the result, so that a result sent again is stored once. */
  id: z.uuid().optional(),
  testDate: z.iso.date({ error: 'must be a date such as 2027-03-31' }),
  licenceCategory: z
    .string()
    .regex(/^[A-Z][A-Z0-9]*$/, { error: 'must be a licence category such as B' }),
  attempt: z.number().int().min(1).max(99),
  passed: z.boolean(),
  /** The readiness estimate on the test date in percent, or null when the app had none. */
  readiness: z.number().int().min(0).max(100).nullable(),
});

/**
 * Stores an error report, named by the account's analytics ID and not by its
 * ID (SWR-API-001). It starts as new (SWR-API-002). A report with the ID of
 * one that the API holds is the same report sent again, which is stored once.
 */
export async function storeErrorReport(
  db: Database,
  userId: string,
  report: z.output<typeof errorReportRequest>,
  now: Date,
): Promise<string> {
  const [account] = await db
    .select({ analyticsId: users.analyticsId })
    .from(users)
    .where(eq(users.id, userId));
  if (account === undefined) throw new Error(`There is no account ${userId}.`);
  const [stored] = await db
    .insert(errorReports)
    .values({ ...report, analyticsId: account.analyticsId, reportedAt: now })
    .onConflictDoNothing()
    .returning({ id: errorReports.id });
  const id = stored?.id ?? report.id;
  if (id === undefined) throw new Error('The error report was not stored.');
  return id;
}

/** An error report as the admin shows it. */
export interface ErrorReportView {
  id: string;
  questionId: string;
  category: (typeof errorReportCategories)[number];
  comment: string;
  contentVersion: number;
  contentLanguage: string;
  state: ReportState;
  reportedAt: string;
  /** When the report was rejected or fixed, or null while it is open. */
  resolvedAt: string | null;
  /** Whether the report has been open for more than 7 days (SWR-ADM-006). */
  overdue: boolean;
}

/** Every error report, the newest first (SWR-ADM-004). */
export async function errorReportList(db: Database, now: Date): Promise<ErrorReportView[]> {
  const reports = await db.select().from(errorReports).orderBy(desc(errorReports.reportedAt));
  const changes =
    reports.length === 0
      ? []
      : await db
          .select()
          .from(errorReportChanges)
          .where(
            inArray(
              errorReportChanges.reportId,
              reports.map((report) => report.id),
            ),
          )
          .orderBy(asc(errorReportChanges.changedAt));
  return reports.map((report) => {
    const isResolved = resolved.includes(report.state);
    // The report was resolved by the last change to the state it has now.
    const resolvedAt = isResolved
      ? changes.findLast((change) => change.reportId === report.id && change.state === report.state)
          ?.changedAt
      : undefined;
    return {
      id: report.id,
      questionId: report.questionId,
      category: report.category,
      comment: report.comment,
      contentVersion: report.contentVersion,
      contentLanguage: report.contentLanguage,
      state: report.state,
      reportedAt: report.reportedAt.toISOString(),
      resolvedAt: resolvedAt?.toISOString() ?? null,
      overdue: !isResolved && now.getTime() - report.reportedAt.getTime() > resolutionDays * day,
    };
  });
}

export type StateChange = { changed: ErrorReportView } | { refused: 'not found' | 'same state' };

/**
 * Changes the state of an error report and records the time of the change
 * (SWR-API-002, SWR-ADM-005).
 */
export async function changeReportState(
  db: Database,
  id: string,
  state: (typeof editorStates)[number],
  now: Date,
): Promise<StateChange> {
  const [report] = await db.select().from(errorReports).where(eq(errorReports.id, id));
  if (report === undefined) return { refused: 'not found' };
  if (report.state === state) return { refused: 'same state' };
  await db.transaction(async (tx) => {
    await tx.update(errorReports).set({ state }).where(eq(errorReports.id, id));
    await tx.insert(errorReportChanges).values({ reportId: id, state, changedAt: now });
  });
  const view = (await errorReportList(db, now)).find((candidate) => candidate.id === id);
  if (view === undefined) throw new Error(`The error report ${id} disappeared.`);
  return { changed: view };
}

export type ResultStorage = { stored: string } | { refused: 'future date' };

/**
 * Stores an official result report with the account (SWR-API-004), once
 * when the device sends it again with the same ID.
 */
export async function storeOfficialResult(
  db: Database,
  userId: string,
  result: z.output<typeof officialResultRequest>,
  now: Date,
): Promise<ResultStorage> {
  if (result.testDate > swedishDate(now)) return { refused: 'future date' };
  const [stored] = await db
    .insert(officialResults)
    .values({ ...result, userId, reportedAt: now })
    .onConflictDoNothing()
    .returning({ id: officialResults.id });
  const id = stored?.id ?? result.id;
  if (id === undefined) throw new Error('The official result was not stored.');
  return { stored: id };
}
