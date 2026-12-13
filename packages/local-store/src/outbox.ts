// The reports that the device sends to the API, kept on the device until
// the API has them (SWR-APP-054): the learner's error reports (SWR-APP-053)
// and official results (SWR-APP-056), the app's own session starts and
// crash reports (SWR-APP-131, SWR-APP-132), and the replies to surveys and
// the reasons for a break (SWR-APP-120, SWR-APP-121). The app can report
// without a connection, and the next sync sends what waits, oldest first.
import type { Database } from './database.ts';
import { uuidV7 } from './ids.ts';
import type { StopReason, SurveyReply } from './surveys.ts';
import type { AppSessionReport, CrashReport } from './telemetry.ts';

/** An error report as the API takes it (SWR-API-001). */
export interface ErrorReport {
  questionId: string;
  contentVersion: number;
  contentLanguage: string;
  category: string;
  /** Up to 500 characters, and empty when the learner wrote none. */
  comment: string;
}

/** An official result as the API takes it (SWR-API-004). */
export interface OfficialResult {
  /** The date of the test, such as 2027-03-31. */
  testDate: string;
  licenceCategory: string;
  attempt: number;
  passed: boolean;
  /** The readiness estimate on the test date in percent, or null when there was none. */
  readiness: number | null;
}

export type OutboxReport =
  | { kind: 'error-report'; report: ErrorReport }
  | { kind: 'official-result'; report: OfficialResult }
  | { kind: 'app-session'; report: AppSessionReport }
  | { kind: 'crash-report'; report: CrashReport }
  | { kind: 'survey-reply'; report: SurveyReply }
  | { kind: 'stop-reason'; report: StopReason };

/** The API's route for each kind of report. */
export const reportRoutes: Record<OutboxReport['kind'], string> = {
  'error-report': '/api/error-reports',
  'official-result': '/api/official-results',
  'app-session': '/api/app-sessions',
  'crash-report': '/api/crash-reports',
  'survey-reply': '/api/survey-replies',
  'stop-reason': '/api/stop-reasons',
};

/** A report on the device that the API does not have yet. */
export type WaitingReport = OutboxReport & { id: string; createdAt: number };

/**
 * The kinds of report that the API stores under the ID that the device gave
 * them, so that a report that the device sends again, because the API's
 * response was lost, is stored once. The other kinds carry an ID of their
 * own, or the API keeps one reply per survey and account.
 */
const sentWithTheirId: ReadonlySet<OutboxReport['kind']> = new Set([
  'error-report',
  'official-result',
]);

/** The body of the request that hands a waiting report to the API's route. */
export function requestBody(report: WaitingReport): unknown {
  return sentWithTheirId.has(report.kind) ? { id: report.id, ...report.report } : report.report;
}

/** What happened when the app tried to hand a report to the API. */
export type Delivery = 'sent' | 'refused' | 'retry';

interface OutboxRow {
  id: string;
  kind: OutboxReport['kind'];
  report: string;
  created_at: number;
}

/** The random bytes that a UUID version 7 needs. */
const idBytes = 10;

/** Keeps a report on the device until the API has it, and returns it. */
export function queueReport(
  db: Database,
  report: OutboxReport,
  { now, random }: { now: number; random: Uint8Array },
): WaitingReport {
  if (random.length < idBytes) throw new Error(`An ID needs ${String(idBytes)} random bytes.`);
  const id = uuidV7(now, random);
  db.runSync('INSERT INTO outbox (id, kind, report, created_at) VALUES (?, ?, ?, ?)', [
    id,
    report.kind,
    JSON.stringify(report.report),
    now,
  ]);
  return { ...report, id, createdAt: now };
}

/** The reports that wait for the API, oldest first. */
export function waitingReports(db: Database): WaitingReport[] {
  const rows = db.getAllSync<OutboxRow>(
    "SELECT id, kind, report, created_at FROM outbox WHERE state = 'waiting' ORDER BY created_at, id",
    [],
  );
  return rows.map(
    (row) =>
      ({
        id: row.id,
        kind: row.kind,
        report: JSON.parse(row.report) as unknown,
        createdAt: row.created_at,
      }) as WaitingReport,
  );
}

/**
 * Hands the waiting reports to the API, oldest first. A report that the API
 * took or refused leaves the device, which keeps no report that it no longer
 * needs (data inventory, PD-009 and PD-013 to PD-016); a report that the API
 * could not take now, because there is no connection or no session, stops
 * the round, and it and the rest wait for the next sync. Returns how many
 * the API took.
 */
export async function sendWaitingReports(
  db: Database,
  deliver: (report: WaitingReport) => Promise<Delivery>,
): Promise<number> {
  let sent = 0;
  for (const report of waitingReports(db)) {
    const delivery = await deliver(report);
    if (delivery === 'retry') break;
    db.runSync('DELETE FROM outbox WHERE id = ?', [report.id]);
    if (delivery === 'sent') sent += 1;
  }
  return sent;
}
