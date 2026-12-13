// The app's own measures (WP-034): it reports the start of each app session
// (SWR-APP-131) and each crash and unhandled error (SWR-APP-132) through the
// outbox of the local store, which the next sync empties. A fatal error is
// written to the store before the app ends, so it is sent at the next start.
import {
  reportCrash,
  startAppSession,
  type Database,
  type DeviceInfo,
} from '@kortklar/local-store';
import Constants from 'expo-constants';
import { getRandomBytes } from 'expo-crypto';
import { Platform } from 'react-native';

import { noteChange } from '../sync/changes';

/** After this long in the background, the return to the foreground starts a new app session. */
export const sessionGapMs = 30 * 60_000;

/** The random bytes of an ID. */
const idBytes = 10;

/** The app's version and the device's platform and system version. */
export function deviceInfo(): DeviceInfo {
  const system: unknown = Platform.Version;
  return {
    appVersion: Constants.expoConfig?.version ?? 'unknown',
    platform: Platform.OS === 'ios' ? 'ios' : 'android',
    osVersion:
      typeof system === 'number' || typeof system === 'string' ? String(system) : 'unknown',
  };
}

/** The store and the app session that crash reports belong to. */
let current: { db: Database; sessionId: string } | undefined;

/** Whether the store has its app session already, as when React runs an effect twice. */
export function hasSession(db: Database): boolean {
  return current?.db === db;
}

/** Starts an app session and queues its start for the API (SWR-APP-131). */
export function beginSession(db: Database, now = Date.now()): void {
  const sessionId = startAppSession(db, deviceInfo(), { now, random: getRandomBytes(idBytes) });
  current = { db, sessionId };
  noteChange();
}

/**
 * Queues a report of a crash or an unhandled error in the current session
 * (SWR-APP-132). It never throws, so that a report cannot cause a crash of
 * its own.
 */
export function noteCrash(error: unknown, fatal: boolean): void {
  if (current === undefined) return;
  try {
    reportCrash(
      current.db,
      { sessionId: current.sessionId, error, fatal, device: deviceInfo() },
      { now: Date.now(), random: getRandomBytes(idBytes) },
    );
    if (!fatal) noteChange();
  } catch {
    // The store could not take the report. The app goes on.
  }
}

export interface RejectionTracker {
  enablePromiseRejectionTracker?: (options: {
    allRejections: boolean;
    onUnhandled: (id: number, rejection: unknown) => void;
    onHandled: (id: number) => void;
  }) => void;
}

/** The handler that was in place before ours, which still gets every error. */
let previous: ReturnType<typeof ErrorUtils.getGlobalHandler> | undefined;

function reportAndPassOn(error: unknown, isFatal?: boolean): void {
  noteCrash(error, isFatal ?? false);
  previous?.(error, isFatal);
}

/** Reports every error that reaches React Native's global handler, and passes it on. */
export function catchErrors(): void {
  const handler = ErrorUtils.getGlobalHandler();
  if (handler === reportAndPassOn) return;
  previous = handler;
  ErrorUtils.setGlobalHandler(reportAndPassOn);
}

let tracking = false;

/**
 * Reports every promise rejection that nothing handles. React Native tracks
 * those itself only in development, where it shows them on screen, so a
 * release build passes the tracker of Hermes.
 */
export function trackRejections(hermes: RejectionTracker | null | undefined): void {
  if (tracking || hermes?.enablePromiseRejectionTracker === undefined) return;
  tracking = true;
  hermes.enablePromiseRejectionTracker({
    allRejections: true,
    onUnhandled: (_id, rejection) => {
      noteCrash(rejection, false);
    },
    onHandled: () => undefined,
  });
}
