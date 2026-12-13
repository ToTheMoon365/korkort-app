import { useEffect, type ReactNode } from 'react';
import { AppState } from 'react-native';

import { useStore } from '../store/StoreProvider';

import {
  beginSession,
  catchErrors,
  hasSession,
  sessionGapMs,
  trackRejections,
  type RejectionTracker,
} from './telemetry';

/** The promise rejection tracker of Hermes, which React Native uses only in development. */
const hermes = __DEV__
  ? undefined
  : (globalThis as { HermesInternal?: RejectionTracker | null }).HermesInternal;

/**
 * Starts an app session when the app starts, and again when it returns to
 * the foreground after 30 minutes or more in the background (SWR-APP-131).
 * It also reports crashes and unhandled errors (SWR-APP-132).
 */
export function TelemetryProvider({ children }: { children: ReactNode }) {
  const db = useStore();

  useEffect(() => {
    catchErrors();
    trackRejections(hermes);
    if (!hasSession(db)) beginSession(db);
    let backgroundSince: number | undefined;
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'background') {
        backgroundSince ??= Date.now();
      } else if (state === 'active') {
        if (backgroundSince !== undefined && Date.now() - backgroundSince >= sessionGapMs) {
          beginSession(db);
        }
        backgroundSince = undefined;
      }
    });
    return () => {
      subscription.remove();
    };
  }, [db]);

  return children;
}
