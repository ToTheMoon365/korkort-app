// The settings of a tester (S50, SWR-APP-334 to SWR-APP-347) through the app's
// real layout, router and local store, with both packages of the development
// build and its test server.
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { answerEvents, recordAnswer } from '@teoriproffs/local-store';
import Storage from 'expo-sqlite/kv-store';
import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { DevSettings } from 'react-native';

import * as config from '../account/config';
import { languageStore } from '../i18n/languageStore';
import { learnerAnswers } from '../newLearner/answers';
import { openStore } from '../store/StoreProvider';
import { shownStore, storeOf } from '../store/stores';
import {
  clearStoredChoices,
  deleteStore,
  lockAsTheApp,
  secureItems,
  setDevelopmentBuild,
  setDeviceLanguage,
} from '../test/device';
import { rowSays } from '../test/settings';

const appDirectory = './app';
const tester = 'haidar@test.se';

beforeEach(() => {
  jest.useFakeTimers({ now: new Date('2026-12-25T12:00:00+01:00') });
  jest.spyOn(config, 'apiUrl').mockReturnValue(undefined);
  clearStoredChoices();
  deleteStore();
  setDeviceLanguage('sv');
  lockAsTheApp();
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
  setDevelopmentBuild(true);
});

/** Lets the given time pass in short steps, because React runs its effects only when an act() ends. */
async function wait(ms: number) {
  for (let left = ms; left > 0; left -= 100) {
    await act(async () => {
      await jest.advanceTimersByTimeAsync(Math.min(100, left));
    });
  }
}

function signedInAs(email: string) {
  secureItems().set('session.token', `test-session:${email}`);
  secureItems().set('session.email', email);
}

async function start(url: string) {
  await renderRouter(appDirectory, { initialUrl: url });
  await wait(1500);
}

const pressOn = async (testID: string) => {
  await fireEvent.press(screen.getByTestId(testID));
};

describe('TC-APP-274 who has the settings of a tester (SWR-APP-334)', () => {
  it('gives haidar@test.se a row that leads to them', async () => {
    signedInAs(tester);
    await start('/settings');
    expect(rowSays('settings-tester-row')).toBe(
      'Test och utveckling, Hoppa i tiden och ändra åtkomst',
    );
    await pressOn('settings-tester-row');
    expect(screen).toHavePathname('/tester');
    expect(screen.getByRole('header', { name: 'Appen idag' })).toBeOnTheScreen();

    await pressOn('tester-see');
    expect(screen).toHavePathname('/');
  }, 20_000);

  it('leaves them with the account once its address has changed (SWR-APP-088)', async () => {
    signedInAs(tester);
    await start('/settings');
    await pressOn('settings-email');
    await wait(500);
    await fireEvent.changeText(screen.getByLabelText('Ny e-postadress'), 'elin@exempel.se');
    await fireEvent.press(screen.getByRole('button', { name: 'Skicka kod' }));
    await wait(2000);
    await fireEvent.changeText(screen.getByTestId('sign-in-code'), '123456');
    await wait(4000);
    expect(rowSays('settings-email')).toBe('E-postadress, elin@exempel.se');
    expect(rowSays('settings-whole-way')).toBe('Du har Hela vägen, Till och med 25 mars 2027');

    await pressOn('settings-tester-row');
    await wait(500);
    await pressOn('jump-day-1');
    expect(screen.getByText('Ersätter det elin@exempel.se har gjort här.')).toBeOnTheScreen();
    await pressOn('confirm-jump');
    await wait(3000);
    expect(screen.getByRole('header', { name: 'Dag 1' })).toBeOnTheScreen();
    expect(await storeOf('elin@exempel.se')).toBe(shownStore());
    expect(learnerAnswers.get().account).toBe('elin@exempel.se');
  }, 20_000);

  it.each([
    { who: 'saif@test.se', email: 'saif@test.se' },
    { who: 'a new account', email: 'elin@exempel.se' },
    { who: 'nobody', email: undefined },
  ])('has them for $who neither in a row nor at their address', async ({ email }) => {
    if (email !== undefined) signedInAs(email);
    await start('/settings');
    expect(screen.queryByTestId('settings-tester-row')).toBeNull();
    await screen.unmount();
    await start('/tester');
    expect(screen).toHavePathname('/settings');
    expect(screen.queryByTestId('tester-page')).toBeNull();
  });

  it.each([
    {
      build: "a build with the API's address",
      address: 'https://api.teoriproffs.test',
      development: true,
    },
    { build: 'a release', address: undefined, development: false },
  ])('has them for nobody in $build', async ({ address, development }) => {
    jest.spyOn(config, 'apiUrl').mockReturnValue(address);
    globalThis.fetch = jest.fn(() => Promise.reject(new TypeError('Network request failed')));
    setDevelopmentBuild(development);
    signedInAs(tester);
    await start('/settings');
    expect(rowSays('settings-email')).toBe(`E-postadress, ${tester}`);
    expect(screen.queryByTestId('settings-tester-row')).toBeNull();
  });
});

describe('TC-APP-280 the content of the build (SWR-APP-343)', () => {
  const examOf = async () => {
    await start('/exam');
    return String(screen.getByTestId('exam-format').props.children);
  };

  it('studies the drafts of car B first, and the test package once the tester chooses it', async () => {
    signedInAs(tester);
    await start('/tester');
    expect(rowSays('tester-content')).toBe('Innehåll, Bil B');
    await pressOn('tester-content');
    expect(screen.getByTestId('package-se-b-preview')).toBeChecked();
    await pressOn('package-test');
    expect(rowSays('tester-content')).toBe('Innehåll, Testpaketet');
    await screen.unmount();
    expect(await examOf()).toMatch(/^12 frågor på 10 minuter\./u);

    // A release keeps the store, and ignores a choice made before.
    await screen.unmount();
    setDevelopmentBuild(false);
    expect(await examOf()).toMatch(/^70 frågor på 50 minuter\./u);
  });
});

describe('TC-APP-283 the reset (SWR-APP-347)', () => {
  it('asks first, and then deletes everything on the device and starts the app again', async () => {
    const reload = jest.spyOn(DevSettings, 'reload').mockImplementation(() => undefined);
    signedInAs(tester);
    languageStore.writeSecondary('ar');
    await start('/tester');
    recordAnswer(
      openStore(),
      { package: 'test', questionId: 'test-q-1-01', answer: 'a', sessionId: 'earlier' },
      { now: Date.now() - 60_000, random: new Uint8Array(10).fill(3) },
    );

    await pressOn('reset-app');
    expect(screen.getByRole('header', { name: 'Nollställa appen?' })).toBeOnTheScreen();
    await pressOn('cancel-reset');
    await wait(500);
    expect(reload).not.toHaveBeenCalled();
    expect(answerEvents(openStore(), 'test')).toHaveLength(1);

    await pressOn('reset-app');
    await pressOn('confirm-reset');
    await wait(100);
    expect(reload).toHaveBeenCalledTimes(1);
    expect(Storage.getItemSync('secondaryLanguage')).toBeNull();
    expect(secureItems().has('session.token')).toBe(false);
    expect(answerEvents(openStore(), 'test')).toEqual([]);
  });
});
