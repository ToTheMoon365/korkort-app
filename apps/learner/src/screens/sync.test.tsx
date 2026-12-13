// The sync of a signed-in device through the app's real layout, router and
// local store (WP-026). A fake API answers as `POST /api/sync` does
// (services/api/test/sync.test.ts), and the device's clock and timers are
// simulated. The system test cases TC-APP-066 and TC-APP-067 check the same
// on emulators against the pilot's server.
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { parseRelease } from '@kortklar/content-schema';
import {
  answerEvents,
  recordAnswer,
  unconfirmedEvents,
  type StoredAnswer,
  type SyncRequestBody,
  type SyncResponseBody,
} from '@kortklar/local-store';
import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { AppState, type AppStateStatus } from 'react-native';

import RootLayout from '../../app/_layout';
import * as config from '../account/config';
import * as releases from '../content/releases';
import { readSpeed } from '../readAloud/speed';
import { openStore } from '../store/StoreProvider';
import {
  clearStoredChoices,
  deleteStore,
  grantAccess,
  secureItems,
  setDeviceLanguage,
} from '../test/device';

import { PracticeScopeScreen } from './PracticeScopeScreen';
import { PracticeSessionScreen } from './PracticeSessionScreen';
import { ProgressScreen } from './ProgressScreen';
import { SettingsScreen } from './SettingsScreen';
import { StartScreen } from './StartScreen';

const routes = {
  _layout: RootLayout,
  index: StartScreen,
  progress: ProgressScreen,
  settings: SettingsScreen,
  'practice/index': PracticeScopeScreen,
  'practice/session': PracticeSessionScreen,
};

const apiUrl = 'https://api.kortklar.test';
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
}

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
  };
  globalThis.fetch = jest.fn((url: string, init: { body: string }) => {
    if (!api.online) return Promise.reject(new TypeError('Network request failed'));
    if (url !== `${apiUrl}/api/sync`) {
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
  await press('Testområde 2, 30 frågor');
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
    expect(screen.getByRole('header', { name: 'Progress' })).toBeOnTheScreen();
    expect(screen.getByText('2 questions answered')).toBeOnTheScreen();
    expect(readSpeed()).toBe(1.25);
    // The store now holds this account's data, which secure storage remembers.
    expect(secureItems().get('sync.account')).toBe('tester@example.org');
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

    await fireEvent.press(screen.getByTestId('speed-1.25'));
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
    expect(screen.getByText('Din åtkomst till körkort B har upphört.')).toBeOnTheScreen();

    await press('OK');
    await wait(25_000);
    expect(screen.queryByText(/har upphört/)).not.toBeOnTheScreen();
  });

  it("never sends one learner's answers to another learner's account", async () => {
    secureItems().set('sync.account', 'first@example.org');
    signedIn('second@example.org');

    await renderRouter(routes, { initialUrl: '/' });
    await wait(60_000);

    expect(api.requests).toHaveLength(0);
  });

  it('syncs nothing while the learner is signed out', async () => {
    await renderRouter(routes, { initialUrl: '/' });
    await wait(60_000);

    expect(api.requests).toHaveLength(0);
  });
});
