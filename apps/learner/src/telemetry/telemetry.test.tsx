// The app's session starts and crash reports through the app's real layout
// and local store (WP-034). The store's side and TC-APP-100 against the API
// are in packages/local-store/test/telemetry.test.ts.
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { waitingReports, type WaitingReport } from '@teoriproffs/local-store';
import { act, renderRouter } from 'expo-router/testing-library';
import { AppState, type AppStateStatus } from 'react-native';

import RootLayout from '../../app/_layout';
import { StartScreen } from '../screens/StartScreen';
import { openStore } from '../store/StoreProvider';
import { clearStoredChoices, deleteStore, setDeviceLanguage } from '../test/device';

import { trackRejections } from './telemetry';

const routes = { _layout: RootLayout, index: StartScreen };
const minute = 60_000;
const start = Date.UTC(2026, 11, 13, 9);

function reportsOf(kind: WaitingReport['kind']): WaitingReport[] {
  return waitingReports(openStore()).filter((report) => report.kind === kind);
}

/**
 * Moves the clock on without running timers. renderRouter() turns on Jest's
 * fake timers, so the app reads the time from the fake clock.
 */
function wait(ms: number) {
  jest.setSystemTime(Date.now() + ms);
}

/** Handlers of the app's foreground and background changes. */
let appStateHandlers: ((state: AppStateStatus) => void)[];

/** React Native's global error handler, which a test may replace. */
let globalHandler: ReturnType<typeof ErrorUtils.getGlobalHandler>;

/** Moves the app to the background or the foreground, as the system does. */
async function changeState(state: AppStateStatus) {
  await act(() => {
    for (const handler of appStateHandlers) handler(state);
  });
}

beforeEach(() => {
  clearStoredChoices();
  deleteStore();
  setDeviceLanguage('sv');
  jest.useFakeTimers({ now: start });
  globalHandler = ErrorUtils.getGlobalHandler();
  appStateHandlers = [];
  jest.spyOn(AppState, 'addEventListener').mockImplementation((type, handler) => {
    if (type === 'change') appStateHandlers.push(handler);
    return { remove: () => undefined };
  });
});

afterEach(() => {
  ErrorUtils.setGlobalHandler(globalHandler);
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe('app sessions (SWR-APP-131)', () => {
  it('queues the start of a session with the app version, the platform and the system version', async () => {
    await renderRouter(routes, { initialUrl: '/' });

    const [session] = reportsOf('app-session');
    expect(reportsOf('app-session')).toHaveLength(1);
    expect(session?.report).toEqual({
      id: expect.any(String),
      startedAt: start,
      appVersion: expect.any(String),
      platform: 'ios',
      osVersion: expect.any(String),
    });
  });

  it('starts a new session after 30 minutes in the background, and not after a shorter break', async () => {
    await renderRouter(routes, { initialUrl: '/' });

    await changeState('background');
    wait(29 * minute);
    await changeState('active');
    expect(reportsOf('app-session')).toHaveLength(1);

    await changeState('background');
    wait(30 * minute);
    await changeState('active');
    expect(reportsOf('app-session')).toHaveLength(2);
    expect(reportsOf('app-session')[1]?.createdAt).toBe(start + 59 * minute);
  });
});

describe('crash reports (SWR-APP-132)', () => {
  it('reports an error that reaches the global handler in the current session, and passes it on', async () => {
    const passedOn = jest.fn();
    ErrorUtils.setGlobalHandler(passedOn);
    await renderRouter(routes, { initialUrl: '/' });
    const sessionId = (reportsOf('app-session')[0]?.report as { id: string }).id;

    const error = new RangeError('Invalid time for tester@example.org');
    await act(() => {
      ErrorUtils.getGlobalHandler()(error, true);
    });

    expect(reportsOf('crash-report').map((report) => report.report)).toEqual([
      expect.objectContaining({
        sessionId,
        fatal: true,
        errorName: 'RangeError',
        message: 'Invalid time for [email]',
        platform: 'ios',
      }),
    ]);
    expect(passedOn).toHaveBeenCalledWith(error, true);
  });

  it('reports a promise rejection that nothing handles, in a release build', async () => {
    await renderRouter(routes, { initialUrl: '/' });
    let onUnhandled: ((id: number, rejection: unknown) => void) | undefined;
    trackRejections({
      enablePromiseRejectionTracker: (options) => {
        onUnhandled = options.onUnhandled;
      },
    });

    await act(() => {
      onUnhandled?.(1, new TypeError('Network request failed'));
    });

    expect(reportsOf('crash-report').map((report) => report.report)).toEqual([
      expect.objectContaining({
        fatal: false,
        errorName: 'TypeError',
        message: 'Network request failed',
      }),
    ]);
  });
});
