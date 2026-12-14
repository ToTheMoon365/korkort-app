// Sign-in with an email code through the app's real layout and router
// (SWR-APP-081, SWR-APP-084). A fake fetch answers as the API's Better Auth
// routes do (services/api/test/sign-in.test.ts). The system test case
// TC-APP-063 checks the same against the pilot's server (WP-038).
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import Storage from 'expo-sqlite/kv-store';

import RootLayout from '../../app/_layout';
import * as config from '../account/config';
import { clearStoredChoices, secureItems, setDeviceLanguage } from '../test/device';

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
  jest.spyOn(config, 'apiUrl').mockReturnValue('https://api.kortklar.test');
  globalThis.fetch = jest.fn(
    (url: string, init: { headers: Record<string, string>; body: string }) => {
      const route = url.replace('https://api.kortklar.test', '');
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

/** Opens the sign-in from the settings and accepts the terms of use, as before a code (TC-APP-064). */
async function openSignIn() {
  await renderRouter(routes, { initialUrl: '/settings' });
  await press('Logga in');
  await fireEvent.press(screen.getByRole('checkbox', { name: /^Jag godkänner användarvillkoren/ }));
}

async function askForCode(email = '  Tester@Example.org ') {
  await fireEvent.changeText(screen.getByLabelText('E-postadress'), email);
  await press('Skicka kod');
}

describe('sign-in with an email code (SWR-APP-081, SWR-APP-084)', () => {
  it('TC-APP-063 signs in with the code, keeps the session only in secure storage, and signs out', async () => {
    answer('/api/auth/email-otp/send-verification-otp', 200, { success: true });
    answer('/api/auth/sign-in/email-otp', 200, { token: 'session-token', user: {} });
    const keyValueWrites = jest.spyOn(Storage, 'setItemSync');
    await openSignIn();

    await askForCode();
    expect(calls[0]).toEqual({
      url: '/api/auth/email-otp/send-verification-otp',
      body: { email: 'tester@example.org', type: 'sign-in' },
      authorization: undefined,
    });
    expect(
      screen.getByText(
        'Om adressen har en inbjudan har vi skickat en kod till tester@example.org. Koden gäller i 10 minuter.',
      ),
    ).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Logga in' })).toBeDisabled();
    await fireEvent.changeText(screen.getByLabelText('Kod'), '123456');
    await press('Logga in');

    expect(calls[1]?.body).toEqual({ email: 'tester@example.org', otp: '123456' });
    expect(await screen.findByText('Du är inloggad.')).toBeOnTheScreen();
    expect([...secureItems().values()]).toEqual(['session-token', 'tester@example.org']);
    // The token goes to no other store on the device (SWR-APP-084).
    expect(keyValueWrites.mock.calls.flat().join(' ')).not.toContain('session-token');

    await press('Tillbaka');
    expect(screen.getByText('Inloggad som tester@example.org')).toBeOnTheScreen();
    await press('Logga ut');
    expect(calls.at(-1)).toEqual({
      url: '/api/auth/sign-out',
      body: {},
      authorization: 'Bearer session-token',
    });
    expect(secureItems().size).toBe(0);
    expect(await screen.findByRole('button', { name: 'Logga in' })).toBeOnTheScreen();
  });

  it('TC-APP-063 refuses a code that was already used, and says why', async () => {
    answer('/api/auth/sign-in/email-otp', 400, { code: 'INVALID_OTP' });
    await openSignIn();
    await askForCode();
    await fireEvent.changeText(screen.getByLabelText('Kod'), '123456');
    await press('Logga in');

    expect(
      await screen.findByText(
        'Koden stämmer inte eller har gått ut. Försök igen eller be om en ny kod.',
      ),
    ).toBeOnTheScreen();
    expect(secureItems().size).toBe(0);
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
    await fireEvent.changeText(screen.getByLabelText('Kod'), '654321');
    await press('Logga in');
    expect(await screen.findByText('För många fel försök. Be om en ny kod.')).toBeOnTheScreen();

    globalThis.fetch = jest.fn(() => Promise.reject(new Error('No connection.')));
    await press('Logga in');
    expect(
      await screen.findByText(
        'Det gick inte att nå servern. Kontrollera anslutningen och försök igen.',
      ),
    ).toBeOnTheScreen();
  });

  it('keeps the session when the app starts again', async () => {
    secureItems().set('session.token', 'kept-token');
    secureItems().set('session.email', 'tester@example.org');
    await renderRouter(routes, { initialUrl: '/settings' });

    expect(await screen.findByText('Inloggad som tester@example.org')).toBeOnTheScreen();
  });

  it('says that sign-in opens later while the pilot has no server (D-116)', async () => {
    jest.spyOn(config, 'apiUrl').mockReturnValue(undefined);
    await renderRouter(routes, { initialUrl: '/settings' });

    expect(
      screen.getByText('Inloggningen öppnar när pilotens server är i drift.'),
    ).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Logga in' })).not.toBeOnTheScreen();
  });
});

describe('the steps of the sign-in (S02, S03)', () => {
  it('shows the step, and says why the code cannot be sent yet', async () => {
    await renderRouter(routes, { initialUrl: '/settings' });
    await press('Logga in');

    expect(screen.getByText('Steg 1 av 2')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Skicka kod' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Skicka kod' })).toHaveProp(
      'accessibilityHint',
      'Skriv din e-postadress och godkänn användarvillkoren först.',
    );

    await fireEvent.press(
      screen.getByRole('checkbox', { name: /^Jag godkänner användarvillkoren/ }),
    );
    await askForCode();

    expect(screen.getByText('Steg 2 av 2')).toBeOnTheScreen();
  });

  it('TC-APP-063 takes the code with or without spaces, and sends a new code when asked', async () => {
    await openSignIn();
    await askForCode();
    await fireEvent.changeText(screen.getByLabelText('Kod'), '123 456');

    expect(screen.getByLabelText('Kod')).toHaveProp('value', '123456');
    expect(screen.getByRole('button', { name: 'Logga in' })).toBeEnabled();

    await press('Skicka en ny kod');

    expect(calls.map((call) => call.url)).toEqual([
      '/api/auth/email-otp/send-verification-otp',
      '/api/auth/email-otp/send-verification-otp',
    ]);
    expect(
      screen.getByText(
        'Om adressen har en inbjudan har vi skickat en ny kod. Den gäller i 10 minuter.',
      ),
    ).toBeOnTheScreen();
    expect(screen.getByLabelText('Kod')).toHaveProp('value', '');
  });

  it('goes back to where the learner came from when the sign-in is done', async () => {
    answer('/api/auth/sign-in/email-otp', 200, { token: 'session-token', user: {} });
    await openSignIn();
    await askForCode();
    await fireEvent.changeText(screen.getByLabelText('Kod'), '123456');
    await press('Logga in');
    await screen.findByText('Du är inloggad.');

    await press('Klar');

    expect(screen.getByText('Inloggad som tester@example.org')).toBeOnTheScreen();
  });
});
