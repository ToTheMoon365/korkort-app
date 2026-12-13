// The app's own measures (WP-034): the start of each app session
// (SWR-APP-131) and a report of each crash and unhandled error
// (SWR-APP-132). Both wait in the outbox until the next sync hands them to
// the API, so a crash that ends the app is sent at the next start. A crash
// report carries no email address, sign-in code, session token, coach text
// or free text of the learner (SWR-APP-133).
import type { Database } from './database.ts';
import { uuidV7 } from './ids.ts';
import { queueReport } from './outbox.ts';

/** What the app knows about itself and the device. */
export interface DeviceInfo {
  appVersion: string;
  platform: 'android' | 'ios';
  /** The version of the operating system, such as 35 for Android 15. */
  osVersion: string;
}

/** The start of an app session as the API takes it. */
export interface AppSessionReport extends DeviceInfo {
  /** The session's ID, a UUID version 7. */
  id: string;
  /** In milliseconds since 1970. */
  startedAt: number;
}

/** A crash or an unhandled error as the API takes it. */
export interface CrashReport extends DeviceInfo {
  /** The report's ID, a UUID version 7. */
  id: string;
  /** The app session in which the error happened. */
  sessionId: string;
  /** In milliseconds since 1970. */
  occurredAt: number;
  /** Whether the error ended the app. */
  fatal: boolean;
  /** The kind of error, such as TypeError. */
  errorName: string;
  message: string;
  stack: string;
}

/** The most characters of a message and of a stack trace that a report keeps, as the API takes them. */
export const maxMessageLength = 500;
export const maxStackLength = 8000;

interface Clock {
  now: number;
  /** At least 10 random bytes, for the ID. */
  random: Uint8Array;
}

/** Queues the start of an app session for the API, and returns the session's ID. */
export function startAppSession(db: Database, device: DeviceInfo, { now, random }: Clock): string {
  const id = uuidV7(now, random);
  queueReport(
    db,
    { kind: 'app-session', report: { ...device, id, startedAt: now } },
    { now, random },
  );
  return id;
}

/**
 * Patterns of personal data that an error message or a stack trace could
 * hold, and what replaces them (SWR-APP-133). A token is a long run of
 * letters and digits; a long name of code has no digits and stays. A quoted
 * text with a space in it could be something that the learner wrote; a
 * quoted name of code has no space and stays, as in "Cannot read property
 * 'length' of undefined".
 */
const personalData: [RegExp, string][] = [
  [/[\w.%+-]+@[\w-]+(?:\.[\w-]+)+/g, '[email]'],
  [/bearer\s+\S+/gi, 'Bearer [token]'],
  [/\b(?=[\w-]*\d)(?=[\w-]*[a-z])[\w-]{24,}\b/gi, '[token]'],
  [/(?<![\d:.])\b\d{6}\b(?![:.]\d)/g, '[code]'],
  [/"[^"\n]*\s[^"\n]*"/g, '"[text]"'],
  [/'[^'\n]*\s[^'\n]*'/g, "'[text]'"],
  [/“[^”\n]*”/g, '“[text]”'],
];

/** The text without the personal data that it could hold (SWR-APP-133). */
export function withoutPersonalData(text: string): string {
  return personalData.reduce((result, [pattern, mark]) => result.replace(pattern, mark), text);
}

/** The name, message and stack trace of whatever was thrown. */
function describeError(error: unknown): { errorName: string; message: string; stack: string } {
  if (error instanceof Error) {
    // Hermes starts a stack trace with the name and the message, which the
    // report has already; the frames follow.
    const stack = error.stack ?? '';
    const header = error.message === '' ? error.name : `${error.name}: ${error.message}`;
    const frames = stack.startsWith(header) ? stack.slice(header.length).replace(/^\n/, '') : stack;
    return { errorName: error.name, message: error.message, stack: frames };
  }
  return { errorName: typeof error, message: '', stack: '' };
}

/** Queues a report of a crash or an unhandled error for the API. */
export function reportCrash(
  db: Database,
  {
    sessionId,
    error,
    fatal,
    device,
  }: { sessionId: string; error: unknown; fatal: boolean; device: DeviceInfo },
  { now, random }: Clock,
): CrashReport {
  const described = describeError(error);
  const report: CrashReport = {
    ...device,
    id: uuidV7(now, random),
    sessionId,
    occurredAt: now,
    fatal,
    errorName: withoutPersonalData(described.errorName).slice(0, 100),
    message: withoutPersonalData(described.message).slice(0, maxMessageLength),
    stack: withoutPersonalData(described.stack).slice(0, maxStackLength),
  };
  queueReport(db, { kind: 'crash-report', report }, { now, random });
  return report;
}
