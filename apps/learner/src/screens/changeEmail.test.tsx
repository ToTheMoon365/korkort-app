// S25, the change of the account's email address, through the app's real layout
// and router (SWR-APP-088, SWR-APP-326): the two steps of the sign-in in other
// words. A fake fetch answers as Better Auth's email change routes do
// (services/api/test/accounts.test.ts). The system test case TC-APP-068 checks
// the same, with the notice to the old address, against the pilot's server
// (WP-038).
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';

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

const hidden = { includeHiddenElements: true };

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

const request = '/api/auth/email-otp/request-email-change';
const change = '/api/auth/email-otp/change-email';

async function openChange() {
  await renderRouter(routes, { initialUrl: '/settings' });
  await fireEvent.press(screen.getByTestId('settings-email'));
  await screen.findByTestId('sign-in-email-step');
}

async function askForCode(email: string) {
  await fireEvent.changeText(screen.getByLabelText('Ny e-postadress'), email);
  await fireEvent.press(screen.getByRole('button', { name: 'Skicka kod' }));
}

/** Types the code, whose sixth digit gives it to the API. */
async function enterCode(code: string) {
  await fireEvent.changeText(screen.getByTestId('sign-in-code'), '');
  await fireEvent.changeText(screen.getByTestId('sign-in-code'), code);
}

/** The check on the drawing of the row's address, which stands there once the address has changed. */
const changedMark = () => screen.queryByTestId('settings-email-changed', hidden);

describe('change of email address (SWR-APP-088)', () => {
  it('TC-APP-068 changes the address only after the right code, and keeps the session and the store with the account', async () => {
    answer(request, 200, { success: true });
    answer(change, 400, { code: 'INVALID_OTP' });
    answer(change, 200, { success: true });
    await openChange();
    expect(screen.getByRole('header', { name: 'Byt e-post' })).toBeOnTheScreen();
    expect(
      screen.getByText(
        'Vi skickar en kod till din nya adress.\nNu har du \u2066old@example.org\u2069.',
      ),
    ).toBeOnTheScreen();
    // The terms were accepted when the account was made, and the free version is no way out of here.
    expect(screen.queryByTestId('accept-terms')).toBeNull();
    expect(screen.queryByTestId('try-free')).toBeNull();

    await askForCode('  New@Example.org ');
    expect(await screen.findByRole('header', { name: 'Kolla din e-post' })).toBeOnTheScreen();
    expect(
      screen.getByText(
        'Om ingen annan använder adressen har vi skickat en kod till \u2066new@example.org\u2069.',
      ),
    ).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Byt adress' })).toBeOnTheScreen();

    await enterCode('000000');
    expect(
      screen.getByText('Koden stämmer inte eller har gått ut. Försök igen eller be om en ny kod.'),
    ).toBeOnTheScreen();
    expect(secureItems().get('session.email')).toBe('old@example.org');

    await enterCode('123456');
    expect(await screen.findByText('Din adress är bytt.')).toBeOnTheScreen();
    expect(secureItems().get('session.token')).toBe('session-token');
    expect(secureItems().get('session.email')).toBe('new@example.org');
    expect(await storeOf('new@example.org')).toBe('teoriproffs.db');
    expect(calls).toEqual([
      {
        route: request,
        body: { newEmail: 'new@example.org' },
        authorization: 'Bearer session-token',
      },
      {
        route: change,
        body: { newEmail: 'new@example.org', otp: '000000' },
        authorization: 'Bearer session-token',
      },
      {
        route: change,
        body: { newEmail: 'new@example.org', otp: '123456' },
        authorization: 'Bearer session-token',
      },
    ]);

    // A second later the learner is back in the settings, whose row has the new address and a check.
    await waitFor(
      () => {
        expect(screen.queryByTestId('sign-in-code-step')).toBeNull();
      },
      { timeout: 3000 },
    );
    expect(rowSays('settings-email')).toBe('E-postadress, new@example.org');
    expect(changedMark()).not.toBeNull();
  });

  it('TC-APP-269 says that the address is the own one, also in capital letters, and asks for no code (SWR-APP-326)', async () => {
    await openChange();

    await askForCode('old@example.org');
    expect(screen.getByText('Det är redan din adress.')).toBeOnTheScreen();
    // Typing again takes the words away.
    await fireEvent.changeText(screen.getByLabelText('Ny e-postadress'), 'old@example.or');
    expect(screen.queryByText('Det är redan din adress.')).toBeNull();
    await askForCode('  Old@Example.ORG ');
    expect(screen.getByText('Det är redan din adress.')).toBeOnTheScreen();
    expect(calls).toEqual([]);

    await fireEvent.press(screen.getByTestId('back-button'));
    expect(rowSays('settings-email')).toBe('E-postadress, old@example.org');
    expect(changedMark()).toBeNull();
  });

  it('refuses a malformed address without asking the API', async () => {
    await openChange();

    await askForCode('not an address');
    expect(screen.getByText('Skriv en giltig e-postadress.')).toBeOnTheScreen();
    expect(calls).toEqual([]);
  });

  it('tells the learner about too many codes, too many attempts and no connection', async () => {
    answer(request, 429);
    answer(request, 200, { success: true });
    answer(change, 500);
    answer(change, 403);
    await openChange();

    await askForCode('new@example.org');
    expect(
      screen.getByText('Du har bett om för många koder. Vänta en stund och försök igen.'),
    ).toBeOnTheScreen();
    await askForCode('new@example.org');
    await screen.findByTestId('sign-in-code-step');
    await enterCode('123456');
    expect(
      screen.getByText('Det gick inte att nå servern. Kontrollera anslutningen och försök igen.'),
    ).toBeOnTheScreen();
    await enterCode('123456');
    expect(screen.getByText('För många fel försök. Be om en ny kod.')).toBeOnTheScreen();
    expect(secureItems().get('session.email')).toBe('old@example.org');
    expect(await storeOf('old@example.org')).toBe('teoriproffs.db');
  });

  it('leads a learner who is not signed in to the settings', async () => {
    secureItems().clear();
    await renderRouter(routes, { initialUrl: '/change-email' });

    expect(await screen.findByTestId('settings-sign-in', hidden)).toBeOnTheScreen();
    expect(screen.queryByTestId('sign-in-email-step')).toBeNull();
  });
});
