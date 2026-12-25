// What a tester changes one at a time (S50): the day of the app, what the
// update server answers and the connection (SWR-APP-342, SWR-APP-344,
// SWR-APP-349), through the app's real layout, router and local store.
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { recordAnswer, unconfirmedEvents } from '@teoriproffs/local-store';
import Storage from 'expo-sqlite/kv-store';
import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { useState, type ReactNode } from 'react';
import { DevSettings } from 'react-native';

import * as config from '../account/config';
import { dateOf } from '../dates';
import { learnerAnswers } from '../newLearner/answers';
import { openStore } from '../store/StoreProvider';
import { noteChange } from '../sync/changes';
import { clearStoredChoices, deleteStore, lockAsTheApp, setDeviceLanguage } from '../test/device';
import { takeExam } from '../test/exams';
import { endsWith, pays, press, signedIn, wait as waitAtOnce } from '../test/offer';
import { rowSays } from '../test/settings';

import { startClock } from './clock';

// A development build loads no updates itself.
jest.mock('expo-updates', () => ({ isEnabled: false }));

const tester = 'haidar@test.se';

beforeEach(() => {
  jest.useFakeTimers({ now: new Date('2026-12-25T14:32:00+01:00') });
  jest.spyOn(config, 'apiUrl').mockReturnValue(undefined);
  clearStoredChoices();
  deleteStore();
  learnerAnswers.reload();
  setDeviceLanguage('sv');
  lockAsTheApp();
  signedIn(tester);
  Storage.setItemSync('studyPackage', 'test');
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

/** Lets the time pass in short steps, because React runs its effects only when an act() ends. */
async function wait(ms: number) {
  for (let left = ms; left > 0; left -= 200) await waitAtOnce(Math.min(200, left));
}

const pressOn = async (testID: string) => {
  await fireEvent.press(screen.getByTestId(testID));
};

/** What a screen reader hears, with plain spaces. */
const plain = (text: unknown) => String(text).replaceAll('\u00a0', ' ');
const spoken = (testID: string) => plain(screen.getByTestId(testID).props.accessibilityLabel);

/** The Date of the phone, which every start of the app finds, whatever day the app had before. */
let phone: DateConstructor;

/** The first line of the app (app/_layout.tsx), which reads the day before anything else runs. */
function FirstLine({ children }: { children: ReactNode }) {
  useState(() => {
    phone = Date;
    startClock();
  });
  return children;
}

async function start(page: string) {
  await renderRouter('./app', { initialUrl: page, wrapper: FirstLine });
  await wait(2000);
}

/** Starts the app again, as after the learner has closed it. */
async function startAgain(page: string) {
  await screen.unmount();
  globalThis.Date = phone;
  await start(page);
}

describe('TC-APP-279 the day of the app (SWR-APP-342)', () => {
  /** Moves the day on the page of the tester. */
  async function move(option: string) {
    await pressOn('tester-day');
    await pressOn(option);
    await pressOn('day-sheet-done');
    await wait(600);
  }

  /** Moves the day in the calendar, so many months after the one that shows. */
  async function moveInCalendar(day: string, months: number) {
    await pressOn('tester-day');
    await pressOn('day-another');
    await wait(600);
    expect(screen.queryByTestId('day-sheet')).toBeNull();
    for (let month = 0; month < months; month += 1) await pressOn('calendar-next');
    await pressOn(`calendar-${day}`);
    await pressOn('day-calendar-done');
    await wait(600);
  }

  it('moves the plan and the days to the test, and keeps the day after a restart', async () => {
    learnerAnswers.begin(tester);
    learnerAnswers.set({ name: 'Testare', test: '2027-02-05' });
    takeExam({ right: 5, at: Date.now() - 3_600_000 });
    await start('/tester');
    expect(rowSays('tester-day')).toBe('Dag, Idag, 25 december');
    await pressOn('tester-day');
    expect(screen.getByTestId('day-today')).toBeChecked();
    expect(spoken('day-tomorrow')).toBe('Imorgon, 26 december');
    expect(spoken('day-week')).toBe('Om en vecka, 1 januari');
    await pressOn('day-sheet-done');
    await wait(600);
    expect(rowSays('tester-day')).toBe('Dag, Idag, 25 december');
    await pressOn('tester-see');
    await wait(600);
    expect(screen.getByText('42 dagar till provet')).toBeOnTheScreen();
    expect(screen.getByText(/från dagens prov\.$/u)).toBeOnTheScreen();

    await startAgain('/tester');
    await move('day-tomorrow');
    expect(rowSays('tester-day')).toBe('Dag, 26 december, inte idag');
    await pressOn('tester-see');
    await wait(600);
    expect(screen.getByText('41 dagar till provet')).toBeOnTheScreen();
    expect(screen.getByText(/från gårdagens prov\.$/u)).toBeOnTheScreen();

    await startAgain('/tester');
    expect(rowSays('tester-day')).toBe('Dag, 26 december, inte idag');
    await move('day-week');
    expect(rowSays('tester-day')).toBe('Dag, 2 januari, inte idag');
    await startAgain('/');
    expect(screen.getByText('34 dagar till provet')).toBeOnTheScreen();
    expect(screen.getByText(/från ditt senaste prov\.$/u)).toBeOnTheScreen();
  }, 20_000);

  it('goes to a day in the calendar, and never back', async () => {
    learnerAnswers.begin(tester);
    learnerAnswers.set({ name: 'Testare', test: '2027-02-05' });
    await start('/tester');
    await moveInCalendar('2027-02-05', 2);
    expect(rowSays('tester-day')).toBe('Dag, 5 februari, inte idag');

    await pressOn('tester-day');
    await pressOn('day-another');
    await wait(600);
    expect(screen.getByTestId('calendar-previous')).toBeDisabled();
    expect(screen.getByTestId('calendar-2027-02-04')).toBeDisabled();
    await pressOn('calendar-2027-02-04');
    await pressOn('day-calendar-done');
    await wait(600);
    expect(rowSays('tester-day')).toBe('Dag, 5 februari, inte idag');

    await startAgain('/');
    expect(screen.getByText('Provet är idag')).toBeOnTheScreen();
    await startAgain('/settings');
    expect(rowSays('settings-test-day')).toBe('Provdag, Idag, 5 februari');
  }, 20_000);

  it('dates a purchase, and ends the access with its last day', async () => {
    await start('/tester');
    await pressOn('version-free');
    await pressOn('version-bought');
    await moveInCalendar('2027-02-05', 2);
    await pressOn('tester-purchase');
    await pressOn('made-up-1');
    await pressOn('made-up-buy');
    await wait(600);
    expect(screen.getByText('5 februari 2027, 14:32', { normalizer: plain })).toBeOnTheScreen();
    expect(rowSays('purchase-0')).toBe('3 månader, 349 kr, 25 december 2026');

    await startAgain('/tester');
    await moveInCalendar('2027-04-25', 2);
    expect(rowSays('tester-time-left')).toBe('Tid kvar, Till och med 25 april 2027');
    await move('day-tomorrow');
    expect(rowSays('tester-time-left')).toBe('Tid kvar, Tog slut 25 april 2027');
    await startAgain('/exam');
    expect(screen.getByTestId('exam-unlock')).toBeOnTheScreen();
    await startAgain('/settings');
    expect(rowSays('settings-whole-way')).toBe(
      'Du har gratisversionen, Hela vägen tog slut 25 april',
    );
  }, 20_000);

  it('goes with the study of the tester, and not with another account on the phone', async () => {
    await start('/tester');
    await move('day-week');
    expect(dateOf(new Date())).toBe('2027-01-01');

    signedIn('saif@test.se');
    await startAgain('/settings');
    expect(dateOf(new Date())).toBe('2026-12-25');

    signedIn(tester);
    await startAgain('/tester');
    expect(rowSays('tester-day')).toBe('Dag, 1 januari, inte idag');
  });
});

describe('TC-APP-280 the update server (SWR-APP-344)', () => {
  /** Opens the version in the settings, which asks the update server. */
  async function opensVersion() {
    await startAgain('/settings');
    await pressOn('settings-version');
    await wait(1000);
  }

  it('has another version when the tester says so, and the update starts the app again', async () => {
    const reload = jest.spyOn(DevSettings, 'reload').mockImplementation(() => undefined);
    await start('/tester');
    expect(rowSays('tester-updates')).toBe('Uppdatering, Senaste versionen');
    await pressOn('tester-updates');
    expect(screen.getByTestId('updates-latest')).toBeChecked();
    await pressOn('updates-newer');
    await pressOn('updates-sheet-done');
    await wait(600);
    expect(rowSays('tester-updates')).toBe('Uppdatering, Ny version');

    await opensVersion();
    expect(rowSays('settings-version')).toBe('Version unknown, Ny version finns');
    expect(screen.getByTestId('version-newer')).toBeOnTheScreen();
    await pressOn('version-action');
    await wait(1000);
    expect(screen.getByTestId('version-getting')).toBeOnTheScreen();
    expect(reload).not.toHaveBeenCalled();
    await wait(1000);
    expect(reload).toHaveBeenCalledTimes(1);

    // The app has started again, now with the latest version, which is the same one.
    await opensVersion();
    expect(rowSays('settings-version')).toBe('Version unknown, Senaste versionen');
    expect(screen.getByTestId('version-latest')).toBeOnTheScreen();
    await startAgain('/tester');
    expect(rowSays('tester-updates')).toBe('Uppdatering, Senaste versionen');
  }, 20_000);

  it('does not answer when the tester says so', async () => {
    await start('/tester');
    await pressOn('tester-updates');
    await pressOn('updates-offline');
    await pressOn('updates-sheet-done');
    expect(rowSays('tester-updates')).toBe('Uppdatering, Ingen uppkoppling');
    await opensVersion();
    expect(screen.getByTestId('version-offline')).toBeOnTheScreen();
  });
});

describe('TC-APP-285 the app without a connection (SWR-APP-349)', () => {
  /** Answers a question on the device, as a page of practice does. */
  function answer(count: number) {
    for (let index = 0; index < count; index += 1) {
      recordAnswer(
        openStore(),
        { package: 'test', questionId: 'test-q-1-01', answer: 'a', sessionId: 'session' },
        { now: Date.now(), random: new Uint8Array(10).fill(index) },
      );
    }
    noteChange();
  }

  it('keeps everything from the server until the tester gives the connection back', async () => {
    await start('/tester');
    expect(rowSays('tester-offline')).toBe('Utan uppkoppling, Som i flygplansläge');
    expect(screen.getByTestId('tester-offline')).not.toBeChecked();
    await pressOn('tester-offline');
    expect(screen.getByTestId('tester-offline')).toBeChecked();
    expect(rowSays('tester-offline')).toBe('Utan uppkoppling, Appen når inte servern');
    answer(12);
    await wait(30_000);
    expect(unconfirmedEvents(openStore())).toHaveLength(12);

    // The settings, the sign-out and the version say so, also after a restart.
    await startAgain('/settings');
    expect(screen.getByTestId('settings-saved')).toHaveTextContent('12 svar väntar');
    await pressOn('settings-sign-out');
    expect(screen.getByTestId('sign-out-waiting')).toHaveTextContent(
      '12 svar skickas när du loggar in här.',
    );
    await pressOn('sign-out-cancel');
    await wait(600);
    await pressOn('settings-version');
    await wait(1000);
    expect(screen.getByTestId('version-offline')).toBeOnTheScreen();

    // And so does the purchase, however it would have ended.
    await startAgain('/purchase?time=more');
    await pays();
    await endsWith('Köpet går igenom');
    expect(screen.getByText('Ingen uppkoppling. Inget har dragits.')).toBeOnTheScreen();

    // What waited goes as soon as the connection is back.
    await startAgain('/tester');
    await pressOn('tester-offline');
    await wait(3000);
    expect(unconfirmedEvents(openStore())).toEqual([]);
    await startAgain('/settings');
    expect(screen.getByTestId('settings-saved')).toHaveTextContent('Allt är sparat');
  }, 30_000);

  it('lets the tester sign in again, and still has no connection then', async () => {
    await start('/tester');
    await pressOn('tester-offline');
    await startAgain('/settings');
    await pressOn('settings-sign-out');
    await pressOn('sign-out-confirm');
    await wait(1000);
    await pressOn('settings-sign-in');
    await wait(600);
    await fireEvent.press(
      screen.getByRole('checkbox', { name: /^Jag godkänner användarvillkoren/ }),
    );
    await fireEvent.changeText(screen.getByTestId('sign-in-email'), tester);
    await press('Skicka kod');
    await wait(2000);
    await fireEvent.changeText(screen.getByTestId('sign-in-code'), '123456');
    await wait(4000);
    await startAgain('/tester');
    expect(screen.getByTestId('tester-offline')).toBeChecked();
  }, 20_000);
});
