// The device's side of the sync with the API (WP-026): the answer events
// that the API has not confirmed go up, the changes from the learner's other
// devices and a survey for the learner come down, and the waiting reports
// are sent (SWR-APP-078, SWR-APP-085, SWR-APP-086, SWR-APP-054,
// SWR-APP-120). The answers that the learner gave without an account go up
// marked at the first sync after the sign-in (SWR-APP-097, WP-087), and the
// answers of a new learner's first questions follow the account like the
// settings (SWR-APP-154, WP-134). The purchases of the account come down too,
// for their receipts (SWR-APP-332). The API's side is in
// services/api/src/sync.ts. The app starts a sync; this module only runs it.
import { answerFrom, type AnswerRow, type StoredAnswer } from './answers.ts';
import type { Database } from './database.ts';
import {
  reportRoutes,
  requestBody,
  sendWaitingReports,
  type Delivery,
  type WaitingReport,
} from './outbox.ts';
import { takePurchases, type DevicePurchase } from './purchases.ts';
import { takeSurvey, type DeviceSurvey } from './surveys.ts';

/** The most answer events in one request, as the API takes them. */
export const maxEventsPerRequest = 1000;

/**
 * The learner's settings, or the answers of the first questions, with the
 * time of their last change. The store does not read the values.
 */
export interface SettingsSnapshot {
  values: Record<string, unknown>;
  /** In milliseconds since 1970. */
  changedAt: number;
}

/** An entitlement as the API gives it with every sync (SWR-API-007). */
export interface DeviceEntitlement {
  package: string;
  /** The last day of the access, in Swedish time, such as 2027-06-30. */
  endsOn: string;
}

/** Access to a package that the device had and that a sync no longer gave. */
export interface EndedAccess {
  package: string;
  /** The last day that the access had, such as 2027-06-30. */
  endsOn: string;
  /**
   * When the device heard that it had gone, in milliseconds since 1970: after
   * its last day, or before it when it was refunded or ended by the business
   * owner.
   */
  goneAt: number;
}

/** An answer event as the device sends it to the API. */
export interface UploadedAnswer extends StoredAnswer {
  /**
   * Whether the learner gave the answer without an account, before the
   * sign-in, so that the API adds it only when its question is in the free
   * tier of its release (SWR-APP-097, SWR-API-105).
   */
  withoutAccount: boolean;
}

export interface SyncRequestBody {
  /** The last change that the device has, or null before the first sync, which restores everything. */
  cursor: number | null;
  events: UploadedAnswer[];
  settings: SettingsSnapshot | null;
  /** The answers of the first questions (S31), or null when the device sends none. */
  profile: SettingsSnapshot | null;
}

export interface SyncResponseBody {
  cursor: number;
  confirmed: string[];
  /**
   * The answer events given without an account that the API will never add,
   * because their questions are not in the free tier of their release
   * (SWR-API-105). An API without the free tier leaves it out.
   */
  refused?: string[];
  events: StoredAnswer[];
  settings: SettingsSnapshot | null;
  /**
   * The answers of the first questions when they changed since the cursor,
   * or null (SWR-API-106). An API without them leaves it out.
   */
  profile?: SettingsSnapshot | null;
  entitlements: DeviceEntitlement[];
  /**
   * The purchases of the account that are paid or wait (SWR-API-110). An API
   * without them leaves it out.
   */
  purchases?: DevicePurchase[];
  /**
   * A survey of the learner's group that the account has not replied to, or
   * null for none (SWR-API-072). An API without surveys leaves it out.
   */
  survey?: DeviceSurvey | null;
}

/** The way to the API. Each call answers whether the API took the request. */
export interface SyncConnection {
  /** Sends one sync request, or answers 'offline' when the API cannot take it now. */
  sync(request: SyncRequestBody): Promise<SyncResponseBody | 'offline'>;
  /** Hands one waiting report to the API. */
  deliver(report: WaitingReport): Promise<Delivery>;
}

/**
 * The app's settings, or the answers of the first questions, which live
 * outside the store.
 */
export interface SettingsPort {
  /** The values on the device, or null before the learner changed any. */
  local(): SettingsSnapshot | null;
  /** Takes values that another device changed later. */
  apply(settings: SettingsSnapshot): void;
}

/** A port for values that the device does not keep. */
const nothing: SettingsPort = { local: () => null, apply: () => undefined };

export interface SyncOutcome {
  /** Whether every request reached the API. Otherwise the rest waits for the next sync. */
  completed: boolean;
  /** The answer events from this device that the API confirmed now. */
  uploaded: number;
  /** The answer events given without an account that the API refused now. They stay on the device and are not sent again. */
  refused: number;
  /** The answer events that came from other devices. */
  received: number;
  /** The waiting reports that the API took. */
  reportsSent: number;
  /** The packages whose access ended since the previous sync, for the notice of SWR-APP-144. */
  endedPackages: string[];
}

interface CursorRow {
  cursor: number;
}

/** The last change that the device has from the API, or null before the first sync. */
export function syncCursor(db: Database): number | null {
  const [row] = db.getAllSync<CursorRow>('SELECT cursor FROM sync_state WHERE id = 1', []);
  return row?.cursor ?? null;
}

/** The entitlements of the last sync, by package. */
export function deviceEntitlements(db: Database): DeviceEntitlement[] {
  return db
    .getAllSync<{ package: string; ends_on: string }>(
      'SELECT package, ends_on FROM entitlements ORDER BY package',
      [],
    )
    .map((row) => ({ package: row.package, endsOn: row.ends_on }));
}

/** The access that has gone since the device had it, by package. */
export function endedAccess(db: Database): EndedAccess[] {
  return db
    .getAllSync<{ package: string; ends_on: string; gone_at: number }>(
      'SELECT package, ends_on, gone_at FROM ended_access ORDER BY package',
      [],
    )
    .map((row) => ({ package: row.package, endsOn: row.ends_on, goneAt: row.gone_at }));
}

/** Takes the entitlements of a sync, and remembers the access that went with them. */
function takeEntitlements(
  db: Database,
  entitlements: readonly DeviceEntitlement[],
  now: number,
): void {
  const before = deviceEntitlements(db);
  db.runSync('DELETE FROM entitlements', []);
  for (const { package: packageId, endsOn } of entitlements) {
    db.runSync('INSERT INTO entitlements (package, ends_on) VALUES (?, ?)', [packageId, endsOn]);
    db.runSync('DELETE FROM ended_access WHERE package = ?', [packageId]);
  }
  const has = new Set(entitlements.map((entitlement) => entitlement.package));
  for (const { package: packageId, endsOn } of before) {
    if (has.has(packageId)) continue;
    db.runSync('INSERT OR REPLACE INTO ended_access (package, ends_on, gone_at) VALUES (?, ?, ?)', [
      packageId,
      endsOn,
      now,
    ]);
  }
}

/**
 * The answer events of this device that the API has neither confirmed nor
 * refused, oldest first, each with whether the learner gave it without an
 * account.
 */
export function unconfirmedEvents(db: Database): UploadedAnswer[] {
  return db
    .getAllSync<AnswerRow>(
      `SELECT * FROM answer_events
       WHERE id NOT IN (SELECT id FROM synced_events)
         AND id NOT IN (SELECT id FROM refused_events)
       ORDER BY answered_at, id`,
      [],
    )
    .map((row) => ({ ...answerFrom(row), withoutAccount: row.without_account === 1 }));
}

/** Stores what one response brought, in one transaction, and counts the events that came and those refused. */
function storeResponse(
  db: Database,
  sent: readonly UploadedAnswer[],
  response: SyncResponseBody,
  now: number,
): { received: number; refused: number } {
  let received = 0;
  let refusedNow = 0;
  db.withTransactionSync(() => {
    const confirmed = new Set(response.confirmed);
    const refused = new Set(response.refused);
    for (const event of sent) {
      if (confirmed.has(event.id)) {
        db.runSync("INSERT OR IGNORE INTO synced_events (id, origin) VALUES (?, 'this device')", [
          event.id,
        ]);
      } else if (refused.has(event.id) && event.withoutAccount) {
        db.runSync('INSERT OR IGNORE INTO refused_events (id) VALUES (?)', [event.id]);
        refusedNow += 1;
      }
    }
    for (const event of response.events) {
      const stored = db.runSync(
        `INSERT OR IGNORE INTO answer_events
           (id, package, question_id, question_version, release, answer, correct, session_id, answered_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          event.id,
          event.package,
          event.questionId,
          event.questionVersion,
          event.release,
          event.answer,
          event.correct ? 1 : 0,
          event.sessionId,
          event.answeredAt,
        ],
      ) as { changes?: number } | undefined;
      db.runSync("INSERT OR IGNORE INTO synced_events (id, origin) VALUES (?, 'other device')", [
        event.id,
      ]);
      if (stored?.changes !== 0) received += 1;
    }
    db.runSync(
      'INSERT INTO sync_state (id, cursor) VALUES (1, ?) ON CONFLICT (id) DO UPDATE SET cursor = excluded.cursor',
      [response.cursor],
    );
    takeEntitlements(db, response.entitlements, now);
    if (response.purchases !== undefined) takePurchases(db, response.purchases);
    takeSurvey(db, response.survey, now);
  });
  return { received, refused: refusedNow };
}

/**
 * Runs one sync: the unconfirmed answer events go up in requests of at most
 * 1000, oldest first, and an event counts as confirmed only when the API has
 * confirmed it (SWR-APP-078). Those given without an account go up marked,
 * and one that the API refused stays on the device and is not sent again
 * (SWR-APP-097). Each response brings the changes from the
 * learner's other devices since the cursor, which the first sync of a device
 * takes as a restore (SWR-APP-085). Settings and answers of the first
 * questions that another device changed later replace the local ones
 * (SWR-APP-154), and a survey for the learner waits for the
 * next app start (SWR-APP-120). Then the waiting reports are sent
 * (SWR-APP-054). When the API cannot be reached, the rest waits for the next
 * sync, and nothing is lost.
 */
export async function syncWithApi(
  db: Database,
  connection: SyncConnection,
  settings: SettingsPort,
  now: () => number,
  profile: SettingsPort = nothing,
): Promise<SyncOutcome> {
  /** The packages that the device had as each response came. */
  const before = new Set<string>();
  const pending = unconfirmedEvents(db);
  const batches: UploadedAnswer[][] = [];
  for (let start = 0; start < pending.length; start += maxEventsPerRequest) {
    batches.push(pending.slice(start, start + maxEventsPerRequest));
  }
  if (batches.length === 0) batches.push([]);

  const local = settings.local();
  const localProfile = profile.local();
  const outcome: SyncOutcome = {
    completed: false,
    uploaded: 0,
    refused: 0,
    received: 0,
    reportsSent: 0,
    endedPackages: [],
  };
  let sentSettings = false;
  for (const events of batches) {
    const response = await connection.sync({
      cursor: syncCursor(db),
      events,
      settings: sentSettings ? null : local,
      profile: sentSettings ? null : localProfile,
    });
    if (response === 'offline') return outcome;
    sentSettings = true;
    for (const entitlement of deviceEntitlements(db)) before.add(entitlement.package);
    const stored = storeResponse(db, events, response, now());
    outcome.received += stored.received;
    outcome.refused += stored.refused;
    outcome.uploaded += events.filter((event) => response.confirmed.includes(event.id)).length;
    if (
      response.settings !== null &&
      (local === null || response.settings.changedAt > local.changedAt)
    ) {
      settings.apply(response.settings);
    }
    const synced = response.profile ?? null;
    if (synced !== null && (localProfile === null || synced.changedAt > localProfile.changedAt)) {
      profile.apply(synced);
    }
  }

  const after = new Set(deviceEntitlements(db).map((entitlement) => entitlement.package));
  outcome.endedPackages = [...before].filter((packageId) => !after.has(packageId)).sort();
  outcome.reportsSent = await sendWaitingReports(db, (report) => connection.deliver(report));
  outcome.completed = true;
  return outcome;
}

/** The part of a `fetch` response that the connection reads. */
export interface FetchResponse {
  status: number;
  json(): Promise<unknown>;
}

/**
 * The part of `fetch` that the connection uses, so that tests can pass the
 * API itself. The store has no DOM types, because it runs on Hermes.
 */
export type Fetch = (
  url: string,
  init: { method: 'POST'; headers: Record<string, string>; body: string },
) => Promise<FetchResponse>;

/**
 * The connection to the API over HTTP, with the session token of the device.
 * A request that fails or gets no success answer is 'offline' for the sync
 * and 'retry' for a report, so it is tried again; a report that the API finds
 * invalid (400) is 'refused' and leaves the queue.
 */
export function httpConnection({
  apiUrl,
  token,
  fetch: send,
}: {
  apiUrl: string;
  token: string;
  fetch: Fetch;
}): SyncConnection {
  async function post(route: string, body: unknown): Promise<FetchResponse | undefined> {
    try {
      return await send(`${apiUrl.replace(/\/$/, '')}${route}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
        body: JSON.stringify(body),
      });
    } catch {
      return undefined;
    }
  }
  return {
    async sync(request) {
      const response = await post('/api/sync', request);
      if (response?.status !== 200) return 'offline';
      return (await response.json()) as SyncResponseBody;
    },
    async deliver(report) {
      const response = await post(reportRoutes[report.kind], requestBody(report));
      if (response === undefined) return 'retry';
      if (response.status === 201) return 'sent';
      if (response.status === 400) return 'refused';
      return 'retry';
    },
  };
}
