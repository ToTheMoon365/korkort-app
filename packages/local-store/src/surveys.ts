// The pilot's surveys and the reason after a break on the device (WP-035).
// A sync brings a survey of the learner's group (SWR-API-072), which the app
// shows once, at the next app start (SWR-APP-120). When the learner opens the
// app after 14 days or more without use, the app asks why (SWR-APP-121). The
// replies wait in the outbox until the next sync hands them to the API, which
// keeps them under the analytics ID only (SWR-API-073, SWR-API-074).
import type { Database } from './database.ts';
import { uuidV7 } from './ids.ts';
import { queueReport } from './outbox.ts';

/** A question of a survey as the API gives it. */
export type SurveyQuestion =
  | { kind: 'single-choice'; text: string; options: string[] }
  | { kind: 'rating'; text: string }
  | { kind: 'free-text'; text: string };

/** A survey as the sync gives it (SWR-API-072). */
export interface DeviceSurvey {
  id: string;
  /** The last day when the app shows the survey, in Swedish time, such as 2027-03-31. */
  endsOn: string;
  questions: SurveyQuestion[];
}

/**
 * The answer to one question: the number of the chosen option from 0, the
 * rating from 1 to 5, the text, or null when the learner gave none.
 */
export type SurveyAnswer = number | string | null;

/** The reply to a survey as the API takes it: the answers, or null when the learner dismissed it. */
export interface SurveyReply {
  surveyId: string;
  answers: SurveyAnswer[] | null;
  /** In milliseconds since 1970. */
  repliedAt: number;
}

/** The reasons for a break that the learner can choose, as the API takes them (S23 of the UX specification). */
export const stopReasonOptions = [
  'passed-the-test',
  'took-a-break',
  'did-not-help',
  'other-app-or-book',
  'something-else',
] as const;

export type StopReasonOption = (typeof stopReasonOptions)[number];

/** The reasons for stopping as the API takes them (SWR-API-074). */
export interface StopReason {
  /** The answer's ID, a UUID version 7. */
  id: string;
  /** A break, or the deletion of the account. */
  occasion: 'break' | 'deletion';
  reasons: StopReasonOption[];
  /** The learner's own words, at most 500 characters, or empty. */
  text: string;
  /** In milliseconds since 1970. */
  givenAt: number;
}

/** The longest text in an answer or a reason, as the API takes it. */
export const maxFreeTextLength = 500;

/** After this long without use, the app asks for the reason of the break (SWR-APP-121). */
export const breakMs = 14 * 24 * 60 * 60 * 1000;

interface Clock {
  now: number;
  /** At least 10 random bytes, for the IDs. */
  random: Uint8Array;
}

interface SurveyRow {
  id: string;
  ends_on: string;
  questions: string;
}

function isText(value: unknown): value is string {
  return typeof value === 'string';
}

function isQuestion(value: unknown): value is SurveyQuestion {
  if (typeof value !== 'object' || value === null) return false;
  const kind: unknown = Reflect.get(value, 'kind');
  if (!isText(Reflect.get(value, 'text'))) return false;
  if (kind === 'rating' || kind === 'free-text') return true;
  const options: unknown = Reflect.get(value, 'options');
  return kind === 'single-choice' && Array.isArray(options) && options.every(isText);
}

/** Whether a value from the API is a survey that the app can show. */
function isSurvey(value: unknown): value is DeviceSurvey {
  if (typeof value !== 'object' || value === null) return false;
  const questions: unknown = Reflect.get(value, 'questions');
  const endsOn: unknown = Reflect.get(value, 'endsOn');
  return (
    isText(Reflect.get(value, 'id')) &&
    isText(endsOn) &&
    /^\d{4}-\d{2}-\d{2}$/.test(endsOn) &&
    Array.isArray(questions) &&
    questions.length > 0 &&
    questions.every(isQuestion)
  );
}

/**
 * Takes the survey of a sync response. A new survey waits for the next app
 * start. A waiting survey that the API no longer gives, because the business
 * owner closed it, its last day passed or the learner replied on another
 * device, is dropped. A survey that the app has shown keeps its state. A
 * response of an API without surveys (undefined) changes nothing.
 */
export function takeSurvey(db: Database, survey: unknown, now: number): void {
  if (survey === undefined) return;
  const given = isSurvey(survey) ? survey : undefined;
  db.runSync("DELETE FROM surveys WHERE state = 'waiting' AND id IS NOT ?", [given?.id ?? null]);
  if (given === undefined) return;
  db.runSync(
    'INSERT OR IGNORE INTO surveys (id, ends_on, questions, received_at) VALUES (?, ?, ?, ?)',
    [given.id, given.endsOn, JSON.stringify(given.questions), now],
  );
}

/**
 * The survey to show at an app start: the first waiting one that a sync
 * brought before the start, and whose last day has not passed. A survey
 * that a sync brings while the app runs waits for the next start.
 */
export function surveyToShow(
  db: Database,
  { today, startedAt }: { today: string; startedAt: number },
): DeviceSurvey | undefined {
  const [row] = db.getAllSync<SurveyRow>(
    "SELECT id, ends_on, questions FROM surveys WHERE state = 'waiting' AND ends_on >= ? AND received_at < ? ORDER BY received_at, id LIMIT 1",
    [today, startedAt],
  );
  if (row === undefined) return undefined;
  return {
    id: row.id,
    endsOn: row.ends_on,
    questions: JSON.parse(row.questions) as SurveyQuestion[],
  };
}

/** Notes that the app shows the survey, so that it never shows again (SWR-APP-120). */
export function markSurveyShown(db: Database, surveyId: string): void {
  db.runSync("UPDATE surveys SET state = 'shown' WHERE id = ? AND state = 'waiting'", [surveyId]);
}

/**
 * Queues the learner's answers to a survey for the API, or its dismissal
 * when the answers are null. A survey gets one reply: a second one changes
 * nothing.
 */
export function replyToSurvey(
  db: Database,
  surveyId: string,
  answers: SurveyAnswer[] | null,
  { now, random }: Clock,
): void {
  db.withTransactionSync(() => {
    const [row] = db.getAllSync<{ state: string }>('SELECT state FROM surveys WHERE id = ?', [
      surveyId,
    ]);
    if (row === undefined || row.state === 'answered' || row.state === 'dismissed') return;
    db.runSync('UPDATE surveys SET state = ? WHERE id = ?', [
      answers === null ? 'dismissed' : 'answered',
      surveyId,
    ]);
    queueReport(
      db,
      { kind: 'survey-reply', report: { surveyId, answers, repliedAt: now } },
      { now, random },
    );
  });
}

/**
 * Dismisses each survey that the app showed without a reply, as when the app
 * ended while it showed one, and returns how many. Run it when the app starts.
 */
export function dismissUnrepliedSurveys(db: Database, clock: Clock): number {
  const shown = db.getAllSync<{ id: string }>(
    "SELECT id FROM surveys WHERE state = 'shown' ORDER BY received_at, id",
    [],
  );
  for (const { id } of shown) replyToSurvey(db, id, null, clock);
  return shown.length;
}

/** When the app was last in use, in milliseconds since 1970, or undefined before its first use. */
export function lastUse(db: Database): number | undefined {
  const [row] = db.getAllSync<{ last_used_at: number }>(
    'SELECT last_used_at FROM app_use WHERE id = 1',
    [],
  );
  return row?.last_used_at;
}

/** Notes that the app is in use at the time. */
export function noteUse(db: Database, now: number): void {
  db.runSync(
    'INSERT INTO app_use (id, last_used_at) VALUES (1, ?) ON CONFLICT (id) DO UPDATE SET last_used_at = excluded.last_used_at',
    [now],
  );
}

/**
 * Queues the learner's reasons for a break or for deleting the account for
 * the API, with the text trimmed to 500 characters, and returns them. A skip,
 * with no reason and no text, is not sent: it returns undefined.
 */
export function giveStopReason(
  db: Database,
  answer: { occasion: StopReason['occasion']; reasons: readonly StopReasonOption[]; text: string },
  { now, random }: Clock,
): StopReason | undefined {
  const reasons = stopReasonOptions.filter((option) => answer.reasons.includes(option));
  const text = answer.text.trim().slice(0, maxFreeTextLength);
  if (reasons.length === 0 && text === '') return undefined;
  const reason: StopReason = {
    id: uuidV7(now, random),
    occasion: answer.occasion,
    reasons,
    text,
    givenAt: now,
  };
  queueReport(db, { kind: 'stop-reason', report: reason }, { now, random });
  return reason;
}
