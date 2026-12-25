// Sign-in with an email code through the app's real layout and router
// (SWR-APP-081, SWR-APP-084). A fake fetch answers as the API's Better Auth
// routes do (services/api/test/sign-in.test.ts). The system test case
// TC-APP-063 checks the same against the pilot's server (WP-038).
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import Storage from 'expo-sqlite/kv-store';

import RootLayout from '../../app/_layout';
import * as config from '../account/config';
import * as server from '../account/developmentServer';
import { clearStoredChoices, secureItems, setDeviceLanguage } from '../test/device';
import { openSettings, rowSays } from '../test/settings';

import { SettingsScreen } from './SettingsScreen';
import { SignInScreen } from './SignInScreen';
import { StartScreen } from './StartScreen';

const routes = {
  _layout: RootLayout,
  index: StartScreen,
  settings: SettingsScreen,
  'sign-in': SignInScreen,
};

interface Call {
  url: string;
  body: unknown;
  authorization: string | undefined;
}

let calls: Call[];
/** The API's answers, by route, in turn. */
let answers: Record<string, { status: number; body?: unknown }[]>;

function answer(route: string, status: number, body?: unknown) {
  (answers[route] ??= []).push({ status, body });
}

beforeEach(() => {
  clearStoredChoices();
  setDeviceLanguage('sv');
  calls = [];
  answers = {};
  jest.spyOn(config, 'apiUrl').mockReturnValue('https://api.teoriproffs.test');
  globalThis.fetch = jest.fn(
    (url: string, init: { headers: Record<string, string>; body: string }) => {
      const route = url.replace('https://api.teoriproffs.test', '');
      calls.push({
        url: route,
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

/** Opens the sign-in, from the settings unless the test says otherwise, and accepts the terms of use, as before a code (TC-APP-064). */
async function openSignIn(from: '/settings' | '/sign-in' = '/settings') {
  await renderRouter(routes, { initialUrl: from });
  if (from === '/settings') await press('Logga in');
  await fireEvent.press(screen.getByRole('checkbox', { name: /^Jag godkänner användarvillkoren/ }));
}

async function askForCode(email = '  Tester@Example.org ') {
  await fireEvent.changeText(screen.getByLabelText('E-postadress'), email);
  await press('Skicka kod');
}

/** Types a code into S03's field, which the six cells show. */
async function typeCode(code: string) {
  await fireEvent.changeText(screen.getByLabelText('Koden från mejlet, sex siffror'), code);
}

describe('sign-in with an email code (SWR-APP-081, SWR-APP-084)', () => {
  it('TC-APP-063 signs in with the code, keeps the session only in secure storage, and signs out', async () => {
    answer('/api/auth/email-otp/send-verification-otp', 200, { success: true });
    answer('/api/auth/sign-in/email-otp', 200, { token: 'session-token', user: {} });
    const keyValueWrites = jest.spyOn(Storage, 'setItemSync');
    await openSignIn('/sign-in');

    await askForCode();
    expect(calls[0]).toEqual({
      url: '/api/auth/email-otp/send-verification-otp',
      body: { email: 'tester@example.org', type: 'sign-in' },
      authorization: undefined,
    });
    expect(screen.getByRole('header', { name: 'Kolla din e-post' })).toBeOnTheScreen();
    expect(
      screen.getByText(
        'Om adressen har en inbjudan har vi skickat en kod till \u2066tester@example.org\u2069.',
      ),
    ).toBeOnTheScreen();
    // The button always works: without the whole code, it says what is missing.
    await press('Logga in');
    expect(screen.getByText('Skriv alla sex siffror i koden.')).toBeOnTheScreen();
    expect(calls).toHaveLength(1);
    // The sixth digit signs in, as the button does.
    await typeCode('123456');

    expect(calls[1]?.body).toEqual({ email: 'tester@example.org', otp: '123456' });
    expect(await screen.findByText('Du är inloggad.')).toBeOnTheScreen();
    // A second later, the session is kept and Home opens (WP-058).
    expect(await screen.findByTestId('settings', {}, { timeout: 3000 })).toBeOnTheScreen();
    expect(secureItems().get('session.token')).toBe('session-token');
    expect(secureItems().get('session.email')).toBe('tester@example.org');
    // The token goes to no other store on the device (SWR-APP-084).
    expect(keyValueWrites.mock.calls.flat().join(' ')).not.toContain('session-token');

    await openSettings();
    expect(rowSays('settings-email')).toBe('E-postadress, tester@example.org');
    await fireEvent.press(screen.getByTestId('settings-sign-out'));
    await fireEvent.press(screen.getByTestId('sign-out-confirm'));
    expect(await screen.findByRole('button', { name: 'Logga in' })).toBeOnTheScreen();
    expect(calls.at(-1)).toEqual({
      url: '/api/auth/sign-out',
      body: {},
      authorization: 'Bearer session-token',
    });
    expect(secureItems().has('session.token')).toBe(false);
    expect(secureItems().has('session.email')).toBe(false);
  });

  it('TC-APP-063 refuses a code that was already used, and says why', async () => {
    answer('/api/auth/sign-in/email-otp', 400, { code: 'INVALID_OTP' });
    await openSignIn();
    await askForCode();
    await typeCode('123456');

    expect(
      await screen.findByText(
        'Koden stämmer inte eller har gått ut. Försök igen eller be om en ny kod.',
      ),
    ).toBeOnTheScreen();
    expect(secureItems().size).toBe(0);
    // A new code may go out at once, without the wait of a minute.
    expect(screen.getByRole('button', { name: 'Skicka ny kod' })).toBeOnTheScreen();
    expect(screen.queryByText(/^Ny kod om/)).not.toBeOnTheScreen();
  });

  it('tells the learner about too many codes, too many attempts, a wrong address and no connection', async () => {
    answer('/api/auth/email-otp/send-verification-otp', 429);
    await openSignIn();
    await askForCode('not an address');
    expect(screen.getByText('Skriv en giltig e-postadress.')).toBeOnTheScreen();
    expect(calls).toEqual([]);

    await askForCode();
    expect(
      screen.getByText('Du har bett om för många koder. Vänta en stund och försök igen.'),
    ).toBeOnTheScreen();

    await askForCode();
    answer('/api/auth/sign-in/email-otp', 403, { code: 'TOO_MANY_ATTEMPTS' });
    await typeCode('654321');
    expect(await screen.findByText('För många fel försök. Be om en ny kod.')).toBeOnTheScreen();
    // A blocked code needs a new one, which the button then sends.
    expect(screen.queryByRole('button', { name: 'Logga in' })).not.toBeOnTheScreen();

    globalThis.fetch = jest.fn(() => Promise.reject(new Error('No connection.')));
    await press('Skicka ny kod');
    expect(
      await screen.findByText(
        'Det gick inte att nå servern. Kontrollera anslutningen och försök igen.',
      ),
    ).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Skicka ny kod' })).toBeOnTheScreen();
  });

  it('keeps the session when the app starts again', async () => {
    secureItems().set('session.token', 'kept-token');
    secureItems().set('session.email', 'tester@example.org');
    await renderRouter(routes, { initialUrl: '/settings' });

    expect(await screen.findByText('tester@example.org')).toBeOnTheScreen();
  });

  it('says that sign-in opens later while the pilot has no server (D-116)', async () => {
    jest.spyOn(config, 'apiUrl').mockReturnValue(undefined);
    jest.spyOn(server, 'developmentServer').mockReturnValue(undefined);
    await openSignIn();
    await askForCode();

    expect(
      screen.getByText('Inloggningen öppnar när pilotens server är i drift.'),
    ).toBeOnTheScreen();
    expect(screen.queryByRole('header', { name: 'Kolla din e-post' })).toBeNull();
  });
});
