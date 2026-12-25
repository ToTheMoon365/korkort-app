// The sync of a signed-in device through the app's real layout, router and
// local store (WP-026), with the reports that the learner made offline
// (WP-024). A fake API answers as `POST /api/sync` does
// (services/api/test/sync.test.ts) and takes the reports, and the device's
// clock and timers are simulated. The system test cases TC-APP-041,
// TC-APP-043, TC-APP-066 and TC-APP-067 check the same on emulators against
// the pilot's server.
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { parseRelease } from '@teoriproffs/content-schema';
import {
  answerEvents,
  recordAnswer,
  unconfirmedEvents,
  waitingReports,
  type StoredAnswer,
  type SyncRequestBody,
  type SyncResponseBody,
} from '@teoriproffs/local-store';
import { act, fireEvent, renderRouter, screen, within } from 'expo-router/testing-library';
import { AppState, type AppStateStatus } from 'react-native';

import RootLayout from '../../app/_layout';
import * as config from '../account/config';
import * as releases from '../content/releases';
import { readSpeed } from '../readAloud/speed';
import { openStore } from '../store/StoreProvider';
import { shownStore, storeOf } from '../store/stores';
import {
  clearStoredChoices,
  deleteStore,
  grantAccess,
  secureItems,
  setDeviceLanguage,
} from '../test/device';

import { PracticeScreen } from './PracticeScreen';
import { PracticeSessionScreen } from './PracticeSessionScreen';
import { ProgressScreen } from './ProgressScreen';
import { ResultReportScreen } from './ResultReportScreen';
import { SettingsScreen } from './SettingsScreen';
import { StartScreen } from './StartScreen';

const routes = {
  _layout: RootLayout,
  index: StartScreen,
  progress: ProgressScreen,
  settings: SettingsScreen,
  'practice/index': PracticeScreen,
  'practice/session': PracticeSessionScreen,
  'result-report': ResultReportScreen,
};

const apiUrl = 'https://api.teoriproffs.test';
const start = new Date('2027-03-10T09:00:00Z').getTime();

const testPackageOnly = releases
  .bundledReleases()
  .map(parseRelease)
  .filter((release) => release.package.id === 'test');

/** The API's side of the sync, in memory. */
interface FakeApi {
  online: boolean;
  /** Leaves the confirmations out of the next answer, as when it is lost on the way. */
  dropConfirmations: boolean;
  events: (StoredAnswer & { change: number })[];
  settings: SyncResponseBody['settings'];
  entitlements: SyncResponseBody['entitlements'];
  change: number;
  requests: SyncRequestBody[];
  /** The reports that the API took, with their route, such as `/api/error-reports`. */
  reports: { route: string; body: unknown }[];
  /** A route whose next response is lost on the way, after the API took the report. */
  loseResponseTo: string | undefined;
}

/** The API's routes for the reports of the outbox. */
const reportRoutes = [
  '/api/error-reports',
  '/api/official-results',
  '/api/app-sessions',
  '/api/crash-reports',
];

let api: FakeApi;

function sync(body: SyncRequestBody): SyncResponseBody {
  api.requests.push(body);
  const sent = new Set(body.events.map((event) => event.id));
  const fromOthers = api.events.filter(
    (event) => event.change > (body.cursor ?? 0) && !sent.has(event.id),
  );
  for (const event of body.events) {
    if (!api.events.some((stored) => stored.id === event.id)) {
      api.events.push({ ...event, change: (api.change += 1) });
    }
  }
  if (
    body.settings !== null &&
    (api.settings === null || body.settings.changedAt > api.settings.changedAt)
  ) {
    api.settings = body.settings;
  }
  const confirmed = api.dropConfirmations ? [] : body.events.map((event) => event.id);
  api.dropConfirmations = false;
  return {
    cursor: api.change,
    confirmed,
    events: fromOthers.map((event) => withoutChange(event)),
    settings: api.settings,
    entitlements: api.entitlements,
  };
}

/** An answer event as the API sends it, without its place in the API's order of changes. */
function withoutChange(event: StoredAnswer & { change: number }): StoredAnswer {
  const answer: Partial<typeof event> = { ...event };
  delete answer.change;
  return answer as StoredAnswer;
}

/** Handlers of the app's foreground and background changes. */
let appStateHandlers: ((state: AppStateStatus) => void)[];

beforeEach(() => {
  jest.useFakeTimers({ now: start });
  jest.spyOn(releases, 'bundledReleases').mockReturnValue(testPackageOnly);
  clearStoredChoices();
  deleteStore();
  setDeviceLanguage('sv');
  jest.spyOn(Math, 'random').mockReturnValue(0);
  jest.spyOn(config, 'apiUrl').mockReturnValue(apiUrl);
  api = {
    online: true,
    dropConfirmations: false,
    events: [],
    settings: null,
    entitlements: [{ package: 'test', endsOn: '2099-12-31' }],
    change: 0,
    requests: [],
    reports: [],
    loseResponseTo: undefined,
  };
  globalThis.fetch = jest.fn((url: string, init: { body: string }) => {
    if (!api.online) return Promise.reject(new TypeError('Network request failed'));
    const route = url.slice(apiUrl.length);
    if (reportRoutes.includes(route)) {
      api.reports.push({ route, body: JSON.parse(init.body) as unknown });
      if (api.loseResponseTo === route) {
        api.loseResponseTo = undefined;
        return Promise.reject(new TypeError('Network request failed'));
      }
      return Promise.resolve({ status: 201, json: () => Promise.resolve({}) });
    }
    if (route !== '/api/sync') {
      return Promise.resolve({ status: 404, json: () => Promise.resolve({}) });
    }
    const body = sync(JSON.parse(init.body) as SyncRequestBody);
    return Promise.resolve({ status: 200, json: () => Promise.resolve(body) });
  }) as unknown as typeof fetch;
  appStateHandlers = [];
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, handler) => {
    appStateHandlers.push(handler);
    return { remove: () => undefined };
  });
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

/** A device on which the learner is signed in, as after the sign-in of WP-011. */
function signedIn(email = 'tester@example.org') {
  secureItems().set('session.token', 'device-token');
  secureItems().set('session.email', email);
}

/** Lets the given time pass on the device's clock and its timers. */
async function wait(ms: number) {
  await act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });
}

async function press(name: string | RegExp) {
  await fireEvent.press(screen.getByRole('button', { name }));
}

let otherDeviceIds = 0;

/** An answer that the learner gave on another device, which the API holds. */
function fromOtherDevice(questionId: string): StoredAnswer & { change: number } {
  otherDeviceIds += 1;
  return {
    id: `0193b2c4-0000-7000-8000-${String(otherDeviceIds).padStart(12, '0')}`,
    package: 'test',
    questionId,
    questionVersion: 1,
    release: 1,
    answer: 'a',
    correct: true,
    sessionId: '0193b2c4-0000-7000-8000-ffffffffffff',
    answeredAt: start - 60_000,
    change: (api.change += 1),
  };
}

/** Answers the first question of test area 2 in practice. */
async function answerInPractice() {
  await fireEvent.press(screen.getByTestId('practice-area-area-2'));
  await fireEvent.press(screen.getByTestId('option-b'));
  await press('Svara');
}

describe('the sync of a signed-in device (WP-026)', () => {
  it('restores the answers, the settings and the entitlements at once after sign-in (SWR-APP-085)', async () => {
    api.events.push(fromOtherDevice('test-q-1-01'), fromOtherDevice('test-q-1-02'));
    api.settings = {
      values: { interfaceLanguage: 'en', secondaryLanguage: null, readAloudSpeed: 1.25 },
      changedAt: start - 60_000,
    };
    signedIn();

    await renderRouter(routes, { initialUrl: '/progress' });
    await wait(0);

    expect(api.requests[0]).toMatchObject({ cursor: null, events: [], settings: null });
    expect(answerEvents(openStore(), 'test')).toHaveLength(2);
    expect(screen.getByRole('header', { name: 'Where you stand' })).toBeOnTheScreen();
    expect(screen.getByTestId('progress-area-area-1').props.accessibilityLabel).toBe(
      'Test area 1, 2 answers',
    );
    expect(readSpeed()).toBe(1.25);
    // The store now holds this account's data, which secure storage remembers.
    expect(await storeOf('tester@example.org')).toBe(shownStore());
  });

  it('sends a new answer within 5 seconds, and syncs every 25 seconds in the foreground (SWR-APP-086)', async () => {
    signedIn();
    await renderRouter(routes, { initialUrl: '/practice' });
    await wait(0);
    expect(api.requests).toHaveLength(1);

    await answerInPractice();
    await wait(1_000);
    expect(api.requests).toHaveLength(1);
    await wait(1_000);
    expect(api.requests).toHaveLength(2);
    expect(api.requests[1]?.events).toEqual([
      expect.objectContaining({ questionId: 'test-q-2-01', answer: 'b' }),
    ]);

    api.events.push(fromOtherDevice('test-q-3-01'));
    await wait(25_000);
    expect(api.requests.length).toBeGreaterThanOrEqual(3);
    expect(answerEvents(openStore(), 'test').map((event) => event.questionId)).toContain(
      'test-q-3-01',
    );
  });

  it('sends a changed setting within 5 seconds, and keeps a later change from another device', async () => {
    signedIn();
    await renderRouter(routes, { initialUrl: '/settings' });
    await wait(0);

    await fireEvent.press(screen.getByTestId('settings-speed'));
    await fireEvent.press(screen.getByTestId('speed-1.25'));
    await fireEvent.press(screen.getByTestId('speed-sheet-done'));
    await wait(2_000);
    expect(api.requests.at(-1)?.settings).toEqual({
      values: { interfaceLanguage: 'sv', secondaryLanguage: null, readAloudSpeed: 1.25 },
      changedAt: start,
    });

    // Later, the learner chooses English and Arabic on another device.
    api.settings = {
      values: { interfaceLanguage: 'en', secondaryLanguage: 'ar', readAloudSpeed: 1.25 },
      changedAt: start + 10_000,
    };
    await wait(25_000);
    expect(screen.getByRole('header', { name: 'Settings' })).toBeOnTheScreen();
    expect(api.requests.at(-1)?.settings).toMatchObject({ changedAt: start });
    await wait(25_000);
    expect(api.requests.at(-1)?.settings).toMatchObject({
      values: { interfaceLanguage: 'en', secondaryLanguage: 'ar' },
      changedAt: start + 10_000,
    });
  });

  it('starts a sync at once when the app returns to the foreground (SWR-APP-087)', async () => {
    signedIn();
    await renderRouter(routes, { initialUrl: '/' });
    await wait(0);

    await act(() => {
      for (const handler of appStateHandlers) handler('background');
    });
    await wait(60_000);
    expect(api.requests).toHaveLength(1);

    await act(() => {
      for (const handler of appStateHandlers) handler('active');
    });
    await wait(0);
    expect(api.requests).toHaveLength(2);
  });

  it('TC-APP-060 keeps the answers given offline, and marks them confirmed only after the API confirmed them', async () => {
    // 47 answers given offline before this start of the app, and 3 now.
    const db = openStore();
    for (let number = 1; number <= 47; number += 1) {
      const area = number <= 30 ? 1 : 3;
      const index = number <= 30 ? number : number - 30;
      recordAnswer(
        db,
        {
          package: 'test',
          questionId: `test-q-${String(area)}-${String(index).padStart(2, '0')}`,
          answer: 'a',
          sessionId: '0193b2c4-0000-7000-8000-000000000999',
        },
        { now: start - number * 1_000, random: new Uint8Array(10).fill(number) },
      );
    }
    // The access came with an earlier sync.
    grantAccess();
    api.online = false;
    signedIn();
    await renderRouter(routes, { initialUrl: '/practice' });
    await answerInPractice();
    await press('Nästa fråga');
    await fireEvent.press(screen.getByTestId('option-a'));
    await press('Svara');
    await press('Nästa fråga');
    await fireEvent.press(screen.getByTestId('option-a'));
    await press('Svara');
    await wait(30_000);
    expect(unconfirmedEvents(openStore())).toHaveLength(50);

    // The connection returns, and the confirmation of the first upload is lost.
    api.online = true;
    api.dropConfirmations = true;
    await wait(25_000);
    expect(api.events).toHaveLength(50);
    expect(unconfirmedEvents(openStore())).toHaveLength(50);

    await wait(25_000);
    expect(unconfirmedEvents(openStore())).toHaveLength(0);
    expect(new Set(api.events.map((event) => event.id)).size).toBe(50);
  });

  it('tells the learner once that the access to a package has ended (SWR-APP-144)', async () => {
    api.entitlements = [
      { package: 'test', endsOn: '2099-12-31' },
      { package: 'se-b', endsOn: '2027-06-30' },
    ];
    signedIn();
    await renderRouter(routes, { initialUrl: '/' });
    await wait(0);
    expect(screen.queryByText(/har upphört/)).not.toBeOnTheScreen();

    api.entitlements = [{ package: 'test', endsOn: '2099-12-31' }];
    await wait(25_000);
    // It comes by itself, so it waits for half a second without another window.
    await wait(500);
    expect(screen.getByRole('header', { name: 'Hela vägen har tagit slut' })).toBeOnTheScreen();
    expect(
      screen.getByText(
        'Du har inte längre tillgång till körkort B. Dina svar och framsteg finns kvar.',
      ),
    ).toBeOnTheScreen();

    await press('OK');
    await wait(25_000);
    await wait(500);
    expect(screen.queryByText(/har upphört/)).not.toBeOnTheScreen();
  });

  it("never sends one learner's answers to another learner's account (D-192)", async () => {
    // The first learner has answered a question on the phone.
    signedIn('first@example.org');
    await renderRouter(routes, { initialUrl: '/practice' });
    await wait(0);
    api.online = false;
    await answerInPractice();
    await screen.unmount();
    const answered = answerEvents(openStore(), 'test');
    expect(answered).toHaveLength(1);

    api.online = true;
    api.requests.length = 0;
    signedIn('second@example.org');
    await renderRouter(routes, { initialUrl: '/' });
    await wait(60_000);
    expect(api.requests.length).toBeGreaterThan(0);
    expect(api.requests.flatMap((request) => request.events)).toEqual([]);
    expect(answerEvents(openStore(), 'test')).toEqual([]);
    await screen.unmount();

    // The first learner's answer is still there, and goes to their own account.
    signedIn('first@example.org');
    await renderRouter(routes, { initialUrl: '/' });
    await wait(0);
    expect(answerEvents(openStore(), 'test')).toEqual(answered);
    expect(api.requests.flatMap((request) => request.events)).toHaveLength(1);
  });

  it('syncs nothing while the learner is signed out', async () => {
    await renderRouter(routes, { initialUrl: '/' });
    await wait(60_000);

    expect(api.requests).toHaveLength(0);
  });
});

describe('the reports made offline (SWR-APP-054, SWR-APP-056)', () => {
  /** The reports that the API took on a route. */
  function received(route: string) {
    return api.reports.filter((report) => report.route === route).map((report) => report.body);
  }

  /** The ID of the one report of a kind that waits on the device. */
  function waitingId(kind: 'error-report' | 'official-result'): string {
    const [report, ...others] = waitingReports(openStore()).filter(
      (waiting) => waiting.kind === kind,
    );
    if (report === undefined || others.length > 0) throw new Error(`Not one ${kind} waits.`);
    return report.id;
  }

  it('TC-APP-041 sends an error report made offline when the connection returns, and again with the same ID when the response was lost', async () => {
    grantAccess();
    api.online = false;
    signedIn();
    await renderRouter(routes, { initialUrl: '/practice' });
    await press('Testområde 2, 30 frågor');
    await fireEvent.press(screen.getByTestId('option-b'));
    await press('Svara');
    await press('Rapportera fel');
    await fireEvent.press(
      within(screen.getByTestId('report-sheet')).getByRole('radio', { name: 'Rätt svar är fel' }),
    );
    await fireEvent.changeText(
      screen.getByLabelText('Kommentar (valfri)'),
      'Alternativ b borde vara rätt.',
    );
    await press('Skicka');
    await wait(30_000);
    const id = waitingId('error-report');
    expect(received('/api/error-reports')).toEqual([]);

    // The connection returns, and the API's response to the report is lost.
    api.online = true;
    api.loseResponseTo = '/api/error-reports';
    await wait(25_000);
    expect(received('/api/error-reports')).toHaveLength(1);
    expect(waitingId('error-report')).toBe(id);

    await wait(25_000);
    const report = {
      id,
      questionId: 'test-q-2-01',
      contentVersion: 1,
      contentLanguage: 'sv',
      category: 'wrong-answer',
      comment: 'Alternativ b borde vara rätt.',
    };
    // The API stores a report that it gets again with the same ID once.
    expect(received('/api/error-reports')).toEqual([report, report]);
    expect(waitingReports(openStore())).toEqual([]);
  });

  it('TC-APP-043 sends an official result made offline when the connection returns', async () => {
    api.online = false;
    signedIn();
    await renderRouter(routes, { initialUrl: '/progress' });
    await fireEvent.press(screen.getByTestId('report-result'));
    await fireEvent.changeText(
      screen.getByLabelText('Datum för provet (ÅÅÅÅ-MM-DD)'),
      '2027-03-09',
    );
    await fireEvent.press(screen.getByRole('radio', { name: 'Underkänd' }));
    await press('Skicka');
    await wait(30_000);
    const id = waitingId('official-result');
    expect(received('/api/official-results')).toEqual([]);

    api.online = true;
    await wait(25_000);
    expect(received('/api/official-results')).toEqual([
      {
        id,
        testDate: '2027-03-09',
        licenceCategory: 'B',
        attempt: 1,
        passed: false,
        // The learner has answered too few questions for an estimate.
        readiness: null,
      },
    ]);
    expect(waitingReports(openStore())).toEqual([]);
  });
});
