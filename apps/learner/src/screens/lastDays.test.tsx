// The last seven days of Hela vägen (C63, D-204) through the app's real layout
// and router on the test server: the popup on Home, once for each last day,
// and the last day in the settings (SWR-APP-107, SWR-APP-108).
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { parseRelease } from '@teoriproffs/content-schema';
import Storage from 'expo-sqlite/kv-store';
import { fireEvent, screen } from 'expo-router/testing-library';

import * as config from '../account/config';
import * as releases from '../content/releases';
import { localDay } from '../dates';
import { learnerAnswers } from '../newLearner/answers';
import {
  clearStoredChoices,
  deleteStore,
  grantAccess,
  lockAsTheApp,
  setDeviceLanguage,
} from '../test/device';
import {
  choose,
  endsWith,
  pays,
  press,
  restart,
  roadOpens,
  signedIn,
  start,
  title,
  wait,
} from '../test/offer';
import { rowSays } from '../test/settings';

const testPackageOnly = releases
  .bundledReleases()
  .map(parseRelease)
  .filter((release) => release.package.id === 'test');

beforeEach(() => {
  jest.useFakeTimers({ now: new Date(2026, 11, 20, 12) });
  jest.spyOn(releases, 'bundledReleases').mockReturnValue(testPackageOnly);
  clearStoredChoices();
  deleteStore();
  learnerAnswers.reload();
  setDeviceLanguage('sv');
  lockAsTheApp();
  signedIn();
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

/** What Elin has bought on the test server: a month until the day. */
function bought(lastDay: string) {
  const paidAt = localDay(lastDay);
  paidAt.setMonth(paidAt.getMonth() - 1);
  const month = {
    packageId: 'test',
    months: 1,
    orderedAt: paidAt.getTime(),
    paidAt: paidAt.getTime(),
  };
  Storage.setItemSync('testServer.purchases', JSON.stringify({ 'elin@test.se': [month] }));
}

const popup = () => screen.queryByTestId('last-days');

/** Starts the app on Home, and gives a popup the time to have its turn and to take a tap (D-188). */
async function openHome() {
  await start('/');
  await wait(1000);
  await wait(1000);
}

/** Moves the clock while the app is closed, and starts it on Home. */
async function openHomeOn(year: number, month: number, day: number) {
  await screen.unmount();
  jest.setSystemTime(new Date(year, month - 1, day, 9));
  await openHome();
}

describe('TC-APP-261 the last seven days (SWR-APP-108)', () => {
  it.each([
    ['2026-12-28', undefined],
    ['2026-12-27', '7 dagar kvar av Hela vägen'],
    ['2026-12-21', '1 dag kvar av Hela vägen'],
    ['2026-12-20', 'Hela vägen tar slut idag'],
  ])('with access until %s', async (lastDay, says) => {
    bought(lastDay);
    await openHome();

    if (says === undefined) {
      expect(popup()).toBeNull();
      return;
    }
    expect(screen.getByRole('header', { name: says })).toBeOnTheScreen();
    expect(screen.getByText('Dina framsteg är kvar också efteråt.')).toBeOnTheScreen();
    const day = `${String(Number(lastDay.slice(8)))} december`;
    expect(screen.getByLabelText(`Sista dagen, ${day}`)).toBeOnTheScreen();
    expect(screen.getByLabelText('Förnyas, Aldrig')).toBeOnTheScreen();
  });

  it('comes once, and not again on the same day or the next', async () => {
    bought('2026-12-27');
    await openHome();
    await press('Inte nu');
    await wait(1000);
    expect(popup()).toBeNull();

    await screen.unmount();
    await openHome();
    expect(popup()).toBeNull();
    await openHomeOn(2026, 12, 21);
    expect(popup()).toBeNull();
  });

  it('comes on the day when seven days are left, also while the app stays open over midnight', async () => {
    bought('2026-12-28');
    await openHome();
    expect(popup()).toBeNull();
    await wait(12 * 60 * 60 * 1000);
    await wait(1000);
    expect(screen.getByRole('header', { name: '7 dagar kvar av Hela vägen' })).toBeOnTheScreen();
  });

  it('leads to more time, and says it once more before the new last day', async () => {
    learnerAnswers.set({ name: 'Elin' });
    bought('2026-12-25');
    await openHome();
    expect(screen.getByRole('header', { name: '5 dagar kvar av Hela vägen' })).toBeOnTheScreen();
    await press('Lägg till mer tid');
    await wait(1000);
    expect(screen).toHavePathname('/purchase');
    expect(title()).toHaveTextContent('Lägg till mer tid');
    await choose(/^1 månad/);
    await pays();
    await endsWith('Köpet går igenom');
    await roadOpens();
    expect(screen.getByText(/^Allt är öppet till och med 25 januari 2027\./)).toBeOnTheScreen();

    await screen.unmount();
    await openHome();
    expect(popup()).toBeNull();
    await openHomeOn(2027, 1, 17);
    expect(popup()).toBeNull();
    await openHomeOn(2027, 1, 18);
    expect(screen.getByRole('header', { name: '7 dagar kvar av Hela vägen' })).toBeOnTheScreen();
  });

  it('waits for the first sync, which may bring more time from another phone', async () => {
    grantAccess('test', '2026-12-25');
    bought('2027-03-25');
    await openHome();
    expect(popup()).toBeNull();
  });

  it('never comes without access', async () => {
    bought('2026-12-19');
    await openHome();
    expect(popup()).toBeNull();
    expect(screen.getByTestId('free-version')).toBeOnTheScreen();
  });

  it('only says OK while nothing can take a purchase', async () => {
    jest.spyOn(config, 'apiUrl').mockReturnValue('https://api.teoriproffs.test');
    globalThis.fetch = jest.fn(() => Promise.reject(new TypeError('Network request failed')));
    grantAccess('test', '2026-12-27');
    await openHome();
    expect(screen.getByRole('header', { name: '7 dagar kvar av Hela vägen' })).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Lägg till mer tid' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Inte nu' })).toBeNull();
    await press('OK');
    await wait(1000);
    expect(popup()).toBeNull();
  });
});

describe('TC-APP-259 Hela vägen in the settings (SWR-APP-107)', () => {
  const row = () => rowSays('settings-whole-way');

  it('says what access opens, that a purchase waits, and then the last day, and leads to the page', async () => {
    await start('/settings');
    expect(row()).toBe('Du har gratisversionen, Se vad som ingår i Hela vägen');
    await fireEvent.press(screen.getByTestId('settings-whole-way'));
    await wait(0);
    expect(screen).toHavePathname('/purchase');
    await pays();
    await endsWith('En förälder ska godkänna');

    await restart('/settings');
    expect(row()).toBe('Du har gratisversionen, Köpet väntar på godkännande');
    await wait(30_000);
    expect(row()).toBe('Du har Hela vägen, Till och med 20 mars 2027');
    await fireEvent.press(screen.getByTestId('settings-whole-way'));
    await wait(0);
    expect(screen.getByText(/^Allt är öppet till och med 20 mars 2027\./)).toBeOnTheScreen();
  });

  it('says that the learner has the free version also without an account', async () => {
    clearStoredChoices();
    lockAsTheApp();
    await start('/settings');
    expect(row()).toBe('Du har gratisversionen, Se vad som ingår i Hela vägen');
    await fireEvent.press(screen.getByTestId('settings-whole-way'));
    await wait(0);
    expect(screen).toHavePathname('/purchase');
  });
});
