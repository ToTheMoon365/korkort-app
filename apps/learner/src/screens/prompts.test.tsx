// The questions that the app asks at its start, through the app's real
// layout, router and local store (WP-035): a survey of the pilot
// (SWR-APP-120) and the reason after a break (SWR-APP-121). A fake API
// answers as `POST /api/sync`, `POST /api/survey-replies` and
// `POST /api/stop-reasons` do (services/api/test/surveys.test.ts), and the
// device's clock is simulated. The system test cases TC-APP-091 and
// TC-APP-092 check the same on emulators against the pilot's server.
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { parseRelease } from '@teoriproffs/content-schema';
import type { DeviceSurvey, SyncRequestBody, SyncResponseBody } from '@teoriproffs/local-store';
import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { AppState, type AppStateStatus } from 'react-native';
import * as Reanimated from 'react-native-reanimated';

import RootLayout from '../../app/_layout';
import * as config from '../account/config';
import * as releases from '../content/releases';
import { expectAccessible } from '../test/accessibility';
import { clearStoredChoices, deleteStore, secureItems, setDeviceLanguage } from '../test/device';
import { beginExam } from '../test/exams';

import { SettingsScreen } from './SettingsScreen';
import { StartScreen } from './StartScreen';

const routes = { _layout: RootLayout, index: StartScreen, settings: SettingsScreen };

const apiUrl = 'https://api.teoriproffs.test';
const start = new Date('2027-03-10T09:00:00Z').getTime();
const day = 24 * 60 * 60 * 1000;

const testPackageOnly = releases
  .bundledReleases()
  .map(parseRelease)
  .filter((release) => release.package.id === 'test');

const survey: DeviceSurvey = {
  id: '0195b3a2-0000-7000-8000-000000000001',
  endsOn: '2027-03-31',
  questions: [
    { kind: 'single-choice', text: 'Skulle du betala för appen?', options: ['Ja', 'Nej'] },
    { kind: 'rating', text: 'Hur bra är appen?' },
    { kind: 'free-text', text: 'Vad kan bli bättre?' },
  ],
};

/** The API's side, in memory. */
interface FakeApi {
  online: boolean;
  /** The survey that the sync gives, until the account replies to it. */
  survey: DeviceSurvey | null;
  replies: unknown[];
  reasons: unknown[];
  syncs: number;
}

let api: FakeApi;

function sync(body: SyncRequestBody): SyncResponseBody {
  api.syncs += 1;
  return {
    cursor: body.cursor ?? 0,
    confirmed: body.events.map((event) => event.id),
    events: [],
    settings: null,
    entitlements: [{ package: 'test', endsOn: '2099-12-31' }],
    survey: api.survey,
  };
}

const created = (body: unknown) => ({ status: 201, json: () => Promise.resolve(body) });

/** Handlers of the app's foreground and background changes. */
let appStateHandlers: ((state: AppStateStatus) => void)[];

beforeEach(() => {
  jest.useFakeTimers({ now: start });
  jest.spyOn(releases, 'bundledReleases').mockReturnValue(testPackageOnly);
  clearStoredChoices();
  deleteStore();
  setDeviceLanguage('sv');
  jest.spyOn(config, 'apiUrl').mockReturnValue(apiUrl);
  api = { online: true, survey: null, replies: [], reasons: [], syncs: 0 };
  globalThis.fetch = jest.fn((url: string, init: { body: string }) => {
    if (!api.online) return Promise.reject(new TypeError('Network request failed'));
    const body: unknown = JSON.parse(init.body);
    switch (url) {
      case `${apiUrl}/api/sync`: {
        const response = sync(body as SyncRequestBody);
        return Promise.resolve({ status: 200, json: () => Promise.resolve(response) });
      }
      case `${apiUrl}/api/survey-replies`:
        api.replies.push(body);
        api.survey = null;
        return Promise.resolve(created(body));
      case `${apiUrl}/api/stop-reasons`:
        api.reasons.push(body);
        return Promise.resolve(created(body));
      case `${apiUrl}/api/app-sessions`:
        return Promise.resolve(created(body));
      default:
        return Promise.resolve({ status: 404, json: () => Promise.resolve({}) });
    }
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

/** How long a prompt waits for its turn among the windows of the app (windowTurn.ts). */
const turn = 500;

/** Starts the app on the start screen, and lets it read the session and sync, and a prompt come. */
async function startApp() {
  await renderRouter(routes, { initialUrl: '/' });
  await wait(0);
  await wait(turn);
}

/** Ends the app, as when the learner closes it, and lets a minute pass. */
async function endApp() {
  await screen.unmount();
  later(60_000);
}

/** Moves the device's clock forward, while the app is closed. */
function later(ms: number) {
  jest.setSystemTime(Date.now() + ms);
}

async function press(name: string | RegExp) {
  await fireEvent.press(screen.getByRole('button', { name }));
}

/** Sends the app to the background and back after the given time. */
async function backgroundFor(ms: number) {
  await act(() => {
    for (const handler of appStateHandlers) handler('background');
  });
  jest.setSystemTime(Date.now() + ms);
  await act(() => {
    for (const handler of appStateHandlers) handler('active');
  });
  await wait(0);
  await wait(turn);
}

const surveyTitle = 'En kort enkät';
const breakTitle = 'Välkommen tillbaka!';

describe('the survey of the pilot (SWR-APP-120)', () => {
  it('TC-APP-091 shows a survey from the sync once, at the next start, and sends the answers', async () => {
    api.survey = survey;
    signedIn();
    await startApp();
    expect(api.syncs).toBeGreaterThan(0);
    expect(screen.queryByText(surveyTitle)).toBeNull();
    await endApp();

    await startApp();
    expect(screen.getByText(surveyTitle)).toBeOnTheScreen();
    expect(screen.getByText('Skulle du betala för appen?')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Skicka svaren' })).toBeDisabled();
    expectAccessible();

    await fireEvent.press(screen.getByRole('radio', { name: 'Ja' }));
    await fireEvent.press(screen.getByRole('radio', { name: '4 av 5' }));
    await fireEvent.changeText(screen.getByLabelText('Vad kan bli bättre?'), ' Fler bilder ');
    expect(screen.getByText('13 av 500 tecken')).toBeOnTheScreen();
    expect(screen.getByRole('radio', { name: 'Ja' })).toBeChecked();
    expectAccessible();
    await press('Skicka svaren');
    expect(
      screen.getByText('Tack för dina svar! De skickas när appen är ansluten.'),
    ).toBeOnTheScreen();
    expectAccessible();

    // The reply asks for a sync, which sends it within seconds.
    await wait(2_000);
    expect(api.replies).toEqual([
      { surveyId: survey.id, answers: [0, 4, 'Fler bilder'], repliedAt: expect.any(Number) },
    ]);
    await press('Stäng');
    expect(screen.queryByText(surveyTitle)).toBeNull();
    await endApp();

    await startApp();
    expect(screen.queryByText(surveyTitle)).toBeNull();
  });

  it('TC-APP-091 lets the learner dismiss the survey, and shows it never again', async () => {
    api.survey = survey;
    signedIn();
    await startApp();
    await endApp();
    await startApp();
    await press('Hoppa över enkäten');
    expect(screen.queryByText(surveyTitle)).toBeNull();
    await wait(2_000);
    expect(api.replies).toEqual([
      { surveyId: survey.id, answers: null, repliedAt: expect.any(Number) },
    ]);
    await endApp();

    await startApp();
    expect(screen.queryByText(surveyTitle)).toBeNull();
  });

  it('TC-APP-091 shows no survey to a learner outside its group, at any start', async () => {
    signedIn('outside@example.org');
    await startApp();
    await endApp();
    await startApp();
    expect(screen.queryByText(surveyTitle)).toBeNull();
    expect(api.replies).toEqual([]);
  });

  it('dismisses a survey that was on the screen when the app ended', async () => {
    api.survey = survey;
    signedIn();
    await startApp();
    await endApp();
    await startApp();
    expect(screen.getByText(surveyTitle)).toBeOnTheScreen();
    await endApp();

    await startApp();
    expect(screen.queryByText(surveyTitle)).toBeNull();
    await wait(2_000);
    expect(api.replies).toEqual([
      { surveyId: survey.id, answers: null, repliedAt: expect.any(Number) },
    ]);
  });
});

describe('the reason after a break (SWR-APP-121)', () => {
  it('TC-APP-092 asks after 14 days without use, not after 13, and sends the answer', async () => {
    signedIn();
    await startApp();
    await endApp();

    later(13 * day);
    await startApp();
    expect(screen.queryByText(breakTitle)).toBeNull();
    await endApp();

    later(14 * day);
    await startApp();
    expect(screen.getByText(breakTitle)).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Skicka' })).toBeDisabled();
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Jag tog en paus' }));
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Något annat' }));
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Jag tog en paus' }));
    await fireEvent.changeText(
      screen.getByLabelText('Berätta gärna mer (valfritt)'),
      'Prov i skolan',
    );
    expect(screen.getByRole('checkbox', { name: 'Något annat' })).toBeChecked();
    expectAccessible();
    await press('Skicka');
    expect(
      screen.getByText('Tack för ditt svar! Det skickas när appen är ansluten.'),
    ).toBeOnTheScreen();
    await wait(2_000);
    expect(api.reasons).toEqual([
      {
        id: expect.any(String),
        occasion: 'break',
        reasons: ['something-else'],
        text: 'Prov i skolan',
        givenAt: Date.now() - 2_000,
      },
    ]);
    await press('Stäng');
    expect(screen.queryByText(breakTitle)).toBeNull();
  });

  it('TC-APP-092 lets the learner skip the question, which sends nothing', async () => {
    signedIn();
    await startApp();
    await endApp();
    later(30 * day);
    await startApp();
    await press('Hoppa över');
    expect(screen.queryByText(breakTitle)).toBeNull();
    await wait(30_000);
    expect(api.reasons).toEqual([]);
  });

  it('asks when the app returns after 14 days in the background, but not after a short break', async () => {
    signedIn();
    await startApp();
    await backgroundFor(2 * 60 * 60 * 1000);
    expect(screen.queryByText(breakTitle)).toBeNull();
    await backgroundFor(14 * day);
    expect(screen.getByText(breakTitle)).toBeOnTheScreen();
  });

  it('asks first for the reason, and shows a waiting survey at the next start', async () => {
    api.survey = survey;
    signedIn();
    await startApp();
    await endApp();
    later(15 * day);
    await startApp();
    expect(screen.getByText(breakTitle)).toBeOnTheScreen();
    expect(screen.queryByText(surveyTitle)).toBeNull();
    await press('Hoppa över');
    await endApp();

    await startApp();
    expect(screen.getByText(surveyTitle)).toBeOnTheScreen();
  });

  it('asks nothing when no account is signed in, because no reply could reach the API', async () => {
    await startApp();
    await endApp();
    later(20 * day);
    await startApp();
    expect(screen.queryByText(breakTitle)).toBeNull();
  });
});

describe('the prompts and an exam that the learner left (SWR-APP-260, D-188)', () => {
  it('TC-APP-216 asks no survey while an exam is in progress, and asks it after the popup of one that is over', async () => {
    api.survey = survey;
    signedIn();
    await startApp();
    await endApp();

    beginExam({ at: Date.now(), answered: 3 });
    await endApp();
    await startApp();
    expect(screen.getByText('Provet pågår fortfarande')).toBeOnTheScreen();
    await wait(turn);
    await press('Senare');
    await wait(turn);
    expect(screen.queryByText(surveyTitle)).toBeNull();
    await endApp();

    later(10 * 60_000);
    await startApp();
    expect(screen.getByText('Tiden för provet är slut')).toBeOnTheScreen();
    expect(screen.queryByText(surveyTitle)).toBeNull();
    await wait(turn);
    await press('Stäng');
    await wait(turn);
    expect(screen.getByText(surveyTitle)).toBeOnTheScreen();
  });
});

describe('the prompts and the launch screen (SWR-APP-150)', () => {
  it('TC-APP-116 opens a prompt at the start only after the launch screen', async () => {
    api.survey = survey;
    signedIn();
    await startApp();
    await endApp();

    // The launch screen's animations run, as on a device, until they end.
    const ends: ((finished?: boolean) => void)[] = [];
    jest.spyOn(Reanimated, 'withTiming').mockImplementation(((
      value: unknown,
      _config?: unknown,
      callback?: (finished?: boolean) => void,
    ) => {
      if (callback !== undefined) ends.push(callback);
      return value;
    }) as typeof Reanimated.withTiming);
    await startApp();
    expect(screen.queryByText(surveyTitle)).toBeNull();

    await act(() => {
      for (const end of ends) end(true);
    });
    await wait(turn);
    expect(screen.getByText(surveyTitle)).toBeOnTheScreen();
  });
});
