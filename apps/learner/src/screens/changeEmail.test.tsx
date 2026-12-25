// The change of the account's email address through the app's real layout
// and router (SWR-APP-088). A fake fetch answers as Better Auth's email
// change routes do (services/api/test/accounts.test.ts). The system test case
// TC-APP-068 checks the same, with the notice to the old address, against the
// pilot's server (WP-038).
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';

import RootLayout from '../../app/_layout';
import * as config from '../account/config';
import { storeOf } from '../store/stores';
import { clearStoredChoices, secureItems, setDeviceLanguage } from '../test/device';
import { rowSays } from '../test/settings';

import { ChangeEmailScreen } from './ChangeEmailScreen';
import { SettingsScreen } from './SettingsScreen';
import { StartScreen } from './StartScreen';

const routes = {
  _layout: RootLayout,
  index: StartScreen,
  settings: SettingsScreen,
  'change-email': ChangeEmailScreen,
};

interface Call {
  route: string;
  body: unknown;
  authorization: string | undefined;
}

let calls: Call[];
/** The API's answers, by route, in turn. */
let answers: Record<string, { status: number; body?: unknown }[]>;

function answer(route: string, status: number, body: unknown = {}) {
  (answers[route] ??= []).push({ status, body });
}

beforeEach(async () => {
  clearStoredChoices();
  setDeviceLanguage('sv');
  secureItems().set('session.token', 'session-token');
  secureItems().set('session.email', 'old@example.org');
  // The store on the device belongs to the account.
  await storeOf('old@example.org');
  calls = [];
  answers = {};
  jest.spyOn(config, 'apiUrl').mockReturnValue('https://api.teoriproffs.test');
  globalThis.fetch = jest.fn(
    (url: string, init: { headers: Record<string, string>; body: string }) => {
      const route = url.replace('https://api.teoriproffs.test', '');
      // The sync of the app finds no API, and the change goes on without it.
      if (!route.startsWith('/api/auth/')) {
        return Promise.reject(new TypeError('Network request failed'));
      }
      calls.push({
        route,
        body: JSON.parse(init.body) as unknown,
        authorization: init.headers.authorization,
      });
      const next = answers[route]?.shift() ?? { status: 200, body: {} };
      return Promise.resolve({ status: next.status, json: () => Promise.resolve(next.body) });
    },
  ) as unknown as typeof fetch;
});

afterEach(() => {
  jest.restoreAllMocks();
});

async function press(name: string | RegExp) {
  await fireEvent.press(screen.getByRole('button', { name }));
}

async function openChange() {
  await renderRouter(routes, { initialUrl: '/settings' });
  await fireEvent.press(screen.getByTestId('settings-email'));
}

async function askForCode(email: string) {
  await fireEvent.changeText(screen.getByLabelText('Ny e-postadress'), email);
  await press('Skicka kod');
}

async function enterCode(code: string) {
  await fireEvent.changeText(screen.getByLabelText('Kod'), code);
  await press('Byt adress');
}

describe('change of email address (SWR-APP-088)', () => {
  it('TC-APP-068 changes the address only after the right code, and keeps the session and the store with the account', async () => {
    answer('/api/auth/email-otp/request-email-change', 200, { success: true });
    answer('/api/auth/email-otp/change-email', 400, { code: 'INVALID_OTP' });
    answer('/api/auth/email-otp/change-email', 200, { success: true });
    await openChange();

    await askForCode('  New@Example.org ');
    expect(
      screen.getByText(
        'Om ingen annan använder adressen har vi skickat en kod till new@example.org. Koden gäller i 10 minuter.',
      ),
    ).toBeOnTheScreen();

    await enterCode('000000');
    expect(
      screen.getByText('Koden stämmer inte eller har gått ut. Försök igen eller be om en ny kod.'),
    ).toBeOnTheScreen();
    expect(secureItems().get('session.email')).toBe('old@example.org');

    await enterCode('123456');
    expect(
      screen.getByText(
        'Din e-postadress är nu new@example.org. Den gamla adressen får ett mejl om ändringen.',
      ),
    ).toBeOnTheScreen();
    expect(secureItems().get('session.token')).toBe('session-token');
    expect(secureItems().get('session.email')).toBe('new@example.org');
    expect(await storeOf('new@example.org')).toBe('teoriproffs.db');
    expect(calls).toEqual([
      {
        route: '/api/auth/email-otp/request-email-change',
        body: { newEmail: 'new@example.org' },
        authorization: 'Bearer session-token',
      },
      {
        route: '/api/auth/email-otp/change-email',
        body: { newEmail: 'new@example.org', otp: '000000' },
        authorization: 'Bearer session-token',
      },
      {
        route: '/api/auth/email-otp/change-email',
        body: { newEmail: 'new@example.org', otp: '123456' },
        authorization: 'Bearer session-token',
      },
    ]);

    await press('Tillbaka');
    expect(rowSays('settings-email')).toBe('E-postadress, new@example.org');
  });

  it('refuses a malformed address and the current one without asking the API', async () => {
    await openChange();

    await askForCode('not an address');
    expect(screen.getByText('Skriv en giltig e-postadress.')).toBeOnTheScreen();
    await askForCode('Old@example.org');
    expect(screen.getByText('Det är redan din adress.')).toBeOnTheScreen();
    expect(calls).toEqual([]);
  });

  it('tells the learner about too many codes, too many attempts and no connection', async () => {
    answer('/api/auth/email-otp/request-email-change', 429);
    answer('/api/auth/email-otp/request-email-change', 200, { success: true });
    answer('/api/auth/email-otp/change-email', 403);
    answer('/api/auth/email-otp/change-email', 500);
    await openChange();

    await askForCode('new@example.org');
    expect(
      screen.getByText('Du har bett om för många koder. Vänta en stund och försök igen.'),
    ).toBeOnTheScreen();
    await askForCode('new@example.org');
    await enterCode('123456');
    expect(screen.getByText('För många fel försök. Be om en ny kod.')).toBeOnTheScreen();
    await enterCode('123456');
    expect(
      screen.getByText('Det gick inte att nå servern. Kontrollera anslutningen och försök igen.'),
    ).toBeOnTheScreen();
    expect(secureItems().get('session.email')).toBe('old@example.org');
    expect(await storeOf('old@example.org')).toBe('teoriproffs.db');
  });
});
