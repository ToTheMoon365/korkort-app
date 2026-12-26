// The reports that wait on the device until the API has them (SWR-APP-054).
import { describe, expect, it } from 'vitest';

import {
  migrate,
  queueReport,
  schemaVersion,
  sendWaitingReports,
  waitingReports,
  type Delivery,
  type WaitingReport,
} from '../src/index.ts';

import { requestBody } from '../src/outbox.ts';

import { memoryDatabase } from './sqlite.ts';

function newStore() {
  const db = memoryDatabase();
  migrate(db);
  return db;
}

const start = Date.UTC(2026, 11, 12, 9);
const random = new Uint8Array(10).fill(7);

const errorReport = {
  kind: 'error-report',
  report: {
    questionId: 'se-b-q-0007',
    contentVersion: 2,
    contentLanguage: 'so',
    category: 'translation',
    comment: 'The Somali stem says left.',
  },
} as const;

const officialResult = {
  kind: 'official-result',
  report: {
    testDate: '2026-12-11',
    licenceCategory: 'B',
    attempt: 1,
    passed: false,
    readiness: 72,
  },
} as const;

describe('the outbox', () => {
  it('keeps the reports on the device, oldest first, with what they report', () => {
    const db = newStore();
    const first = queueReport(db, errorReport, { now: start, random });
    const second = queueReport(db, officialResult, { now: start + 1000, random });

    expect(waitingReports(db)).toEqual([first, second]);
    expect(first).toMatchObject({
      kind: 'error-report',
      report: errorReport.report,
      createdAt: start,
    });
  });

  it('sends the waiting reports in order and keeps none that the API took or refused', async () => {
    const db = newStore();
    queueReport(db, errorReport, { now: start, random });
    queueReport(
      db,
      { ...errorReport, report: { ...errorReport.report, comment: '' } },
      {
        now: start + 1000,
        random,
      },
    );
    queueReport(db, officialResult, { now: start + 2000, random });
    const outcomes: Delivery[] = ['sent', 'refused', 'sent'];
    const delivered: WaitingReport[] = [];

    const sent = await sendWaitingReports(db, (report) => {
      delivered.push(report);
      return Promise.resolve(outcomes[delivered.length - 1] ?? 'retry');
    });

    expect(sent).toBe(2);
    expect(delivered.map((report) => report.kind)).toEqual([
      'error-report',
      'error-report',
      'official-result',
    ]);
    expect(waitingReports(db)).toEqual([]);
    expect(db.getAllSync('SELECT id FROM outbox', [])).toEqual([]);
  });

  it('stops at a report that the API cannot take now, and keeps it and the rest for the next sync', async () => {
    const db = newStore();
    const first = queueReport(db, errorReport, { now: start, random });
    const second = queueReport(db, officialResult, { now: start + 1000, random });
    let calls = 0;

    const sent = await sendWaitingReports(db, () => {
      calls += 1;
      return Promise.resolve('retry');
    });

    expect(sent).toBe(0);
    expect(calls).toBe(1);
    expect(waitingReports(db)).toEqual([first, second]);
  });

  it('sends an error report and an official result with the ID that the device gave them (SWR-APP-054)', () => {
    const db = newStore();
    const report = queueReport(db, errorReport, { now: start, random });
    const result = queueReport(db, officialResult, { now: start + 1000, random });
    const session = queueReport(
      db,
      {
        kind: 'app-session',
        report: {
          id: '0193b2c4-0000-7000-8000-000000000003',
          startedAt: start,
          appVersion: '0.1.0',
          platform: 'android',
          osVersion: '35',
        },
      },
      { now: start + 2000, random },
    );

    // The API then stores a report that the device sends again once.
    expect(requestBody(report)).toEqual({ id: report.id, ...errorReport.report });
    expect(requestBody(result)).toEqual({ id: result.id, ...officialResult.report });
    // An app session carries its own ID.
    expect(requestBody(session)).toBe(session.report);
  });

  it('removes on the upgrade to version 6 the reports that earlier versions kept after sending them', () => {
    const db = newStore();
    const waiting = queueReport(db, errorReport, { now: start, random });
    queueReport(db, officialResult, { now: start + 1000, random });
    // Takes the store back to version 5, where a sent report stayed with its state.
    db.runSync("UPDATE outbox SET state = 'sent', settled_at = ? WHERE kind = 'official-result'", [
      start + 2000,
    ]);
    db.execSync(`
      DROP TABLE situations;
      DROP TABLE ended_access;
      DROP TABLE purchases;
      DROP TABLE sign_answers;
      DROP TABLE exam_marks;
      DROP TABLE coach_exchanges;
      DROP TABLE study_time;
      DROP TABLE check_answers;
      DROP TABLE lessons;
      DROP TABLE moments;
      DROP TABLE refused_events;
      ALTER TABLE exams DROP COLUMN free;
      ALTER TABLE exams DROP COLUMN without_account;
      ALTER TABLE answer_events DROP COLUMN without_account;
      DROP TABLE app_use;
      DROP TABLE surveys;
      PRAGMA user_version = 5;
    `);

    migrate(db);

    expect(schemaVersion).toBe(14);
    expect(waitingReports(db)).toEqual([waiting]);
    expect(db.getAllSync('SELECT id FROM outbox', [])).toEqual([{ id: waiting.id }]);
  });
});
