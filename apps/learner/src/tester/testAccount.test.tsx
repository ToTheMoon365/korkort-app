// What a tester does with the account (S50, SWR-APP-336 to SWR-APP-338)
// through the app's real layout, router and local store, on the test server.
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { answerEvents, recordAnswer } from '@teoriproffs/local-store';
import { fireEvent, screen, within } from 'expo-router/testing-library';

import * as config from '../account/config';
import { openStore } from '../store/StoreProvider';
import { clearStoredChoices, deleteStore, lockAsTheApp, setDeviceLanguage } from '../test/device';
import { restart, signedIn, start, wait as waitAtOnce } from '../test/offer';
import { rowSays } from '../test/settings';

const tester = 'haidar@test.se';

beforeEach(() => {
  jest.useFakeTimers({ now: new Date('2026-12-25T14:32:00+01:00') });
  jest.spyOn(config, 'apiUrl').mockReturnValue(undefined);
  clearStoredChoices();
  deleteStore();
  setDeviceLanguage('sv');
  lockAsTheApp();
  signedIn(tester);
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

/** The texts of the receipt as a screen reader meets them, with plain spaces. */
const receiptSays = () =>
  within(screen.getByTestId('receipt'))
    .getAllByText(/./)
    .map((text) => String(text.props.children).replaceAll('\u00a0', ' '));

/** Makes up a purchase on the page of the tester, whose receipt comes in at once. */
async function makesUp(months: 1 | 3 | 12, end: 'paid' | 'waits' | 'refunded') {
  await pressOn('tester-purchase');
  await pressOn(`made-up-${String(months)}`);
  await pressOn(`made-up-${end}`);
  await pressOn('made-up-buy');
  await wait(600);
  expect(screen).toHavePathname('/receipts');
}

/** Goes back to the page of the tester. */
async function goesBack() {
  await pressOn('back-button');
  await wait(600);
  expect(screen).toHavePathname('/tester');
}

describe('TC-APP-276 free or bought (SWR-APP-336, SWR-APP-337)', () => {
  it('moves the account between the free version and what it has bought, on the same study', async () => {
    await start('/tester');
    recordAnswer(
      openStore(),
      { package: 'test', questionId: 'test-q-1-01', answer: 'a', sessionId: 'earlier' },
      { now: Date.now() - 60_000, random: new Uint8Array(10).fill(3) },
    );
    expect(screen.getByTestId('version-bought')).toBeChecked();
    expect(rowSays('tester-time-left')).toBe('Tid kvar, Till och med 25 mars 2027');
    await makesUp(1, 'paid');
    await goesBack();
    expect(rowSays('tester-time-left')).toBe('Tid kvar, Till och med 25 april 2027');

    await pressOn('version-free');
    expect(screen.getByTestId('version-free')).toBeChecked();
    expect(rowSays('tester-time-left')).toBe('Tid kvar, Bara för ett köpt konto');
    expect(screen.getByTestId('tester-time-left')).toBeDisabled();
    // No sync says that anything has ended.
    await wait(30_000);
    expect(screen.queryByTestId('access-ended')).toBeNull();
    await restart('/settings');
    expect(rowSays('settings-whole-way')).toBe(
      'Du har gratisversionen, Se vad som ingår i Hela vägen',
    );
    expect(screen.queryByTestId('settings-purchases')).toBeNull();
    await restart('/exam');
    expect(screen.getByTestId('exam-unlock')).toBeOnTheScreen();
    expect(screen.queryByTestId('access-ended')).toBeNull();

    await restart('/tester');
    await pressOn('version-bought');
    expect(rowSays('tester-time-left')).toBe('Tid kvar, Till och med 25 april 2027');
    await restart('/settings');
    expect(rowSays('settings-whole-way')).toBe('Du har Hela vägen, Till och med 25 april 2027');
    expect(rowSays('settings-purchases')).toBe('Köp och kvitton, 199 kr, 25 december 2026');
    await restart('/exam');
    expect(screen.queryByTestId('exam-unlock')).toBeNull();
    expect(answerEvents(openStore(), 'test')).toHaveLength(1);
  }, 20_000);

  it('gives a purchase to an account that has none, so that it has a receipt too', async () => {
    await start('/tester');
    await pressOn('version-free');
    await pressOn('version-bought');
    expect(rowSays('tester-time-left')).toBe('Tid kvar, Till och med 25 mars 2027');
    await restart('/settings');
    expect(rowSays('settings-purchases')).toBe('Köp och kvitton, 349 kr, 25 december 2026');
  });

  it('lets the bought time have 7 days left, have ended and be whole again', async () => {
    await start('/tester');
    await pressOn('version-free');
    await makesUp(3, 'paid');
    await goesBack();

    await pressOn('tester-time-left');
    expect(screen.getByTestId('time-whole')).toBeChecked();
    expect(rowSays('time-whole')).toBe('Hela tiden, Till och med 25 mars 2027');
    expect(rowSays('time-ended')).toBe('Har tagit slut, Tog slut 24 december 2026');
    await pressOn('time-last-days');
    await pressOn('time-left-sheet-done');
    expect(rowSays('tester-time-left')).toBe('Tid kvar, Till och med 1 januari 2027');
    await pressOn('tester-see');
    await wait(3000);
    expect(screen.getByRole('header', { name: '7 dagar kvar av Hela vägen' })).toBeOnTheScreen();
    await restart('/settings');
    expect(rowSays('settings-purchases')).toBe('Köp och kvitton, 349 kr, 1 oktober 2026');

    await restart('/tester');
    await pressOn('tester-time-left');
    await pressOn('time-ended');
    await pressOn('time-left-sheet-done');
    await wait(3000);
    expect(screen.getByTestId('access-ended')).toBeOnTheScreen();
    await pressOn('access-ended-ok');
    // The account is still one that has bought, whose time has ended.
    expect(screen.getByTestId('version-bought')).toBeChecked();
    expect(rowSays('tester-time-left')).toBe('Tid kvar, Tog slut 24 december 2026');
    await restart('/settings');
    expect(rowSays('settings-whole-way')).toBe(
      'Du har gratisversionen, Hela vägen tog slut 24 december',
    );

    await restart('/tester');
    await pressOn('tester-time-left');
    await pressOn('time-whole');
    expect(rowSays('tester-time-left')).toBe('Tid kvar, Till och med 25 mars 2027');
    await restart('/settings');
    expect(rowSays('settings-purchases')).toBe('Köp och kvitton, 349 kr, 25 december 2026');
  }, 20_000);
});

describe('TC-APP-277 a made-up purchase (SWR-APP-338)', () => {
  it.each([
    { months: 1, period: '1 månad', price: '199 kr', lasts: '25 januari 2027' },
    { months: 3, period: '3 månader', price: '349 kr', lasts: '25 mars 2027' },
    { months: 12, period: '12 månader', price: '599 kr', lasts: '25 december 2027' },
  ] as const)(
    'opens the receipt of $period, and the package until its last day',
    async ({ months, period, price, lasts }) => {
      await start('/tester');
      await pressOn('version-free');
      await makesUp(months, 'paid');
      const receipt = receiptSays();
      expect(receipt[2]).toBe('Test');
      expect(receipt).toContain(`Hela vägen, ${period}`);
      expect(receipt).toContain(`Gäller till och med ${lasts}`);
      expect(receipt).toContain('25 december 2026, 14:32');
      expect(receipt).toContain(price);

      await goesBack();
      expect(screen.getByTestId('version-bought')).toBeChecked();
      expect(rowSays('tester-time-left')).toBe(`Tid kvar, Till och med ${lasts}`);
    },
  );

  it('approves a purchase that waits after 20 seconds, on its receipt and on the page', async () => {
    await start('/tester');
    await pressOn('version-free');
    await makesUp(3, 'waits');
    expect(receiptSays()[2]).toBe('Väntar');
    await goesBack();
    expect(screen.getByTestId('version-free')).toBeChecked();
    await wait(26_000);
    expect(screen.getByTestId('version-bought')).toBeChecked();
    await restart('/receipts');
    expect(receiptSays()[2]).toBe('Test');
    expect(receiptSays()).toContain('Gäller till och med 25 mars 2027');
  }, 20_000);

  it('ends the access of a purchase whose money came back, and says so', async () => {
    await start('/tester');
    await makesUp(3, 'refunded');
    expect(receiptSays()[2]).toBe('Återbetalt');
    await wait(3000);
    expect(screen.getByTestId('access-ended')).toBeOnTheScreen();
    await pressOn('access-ended-ok');
    await wait(600);
    await goesBack();
    expect(screen.getByTestId('version-free')).toBeChecked();
    await restart('/settings');
    expect(rowSays('settings-whole-way')).toBe(
      'Du har gratisversionen, Hela vägen tog slut 25 december',
    );
    expect(rowSays('settings-purchases')).toBe('Köp och kvitton, Återbetalt 25 december 2026');
  }, 20_000);
});
