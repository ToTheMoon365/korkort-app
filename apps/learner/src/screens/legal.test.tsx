// The privacy notice and the terms of use through the app's real layout and
// router (SWR-APP-082, SWR-APP-083). A fake fetch answers as the API's
// Better Auth routes do, and the build's controller is made up. The system
// test case TC-APP-064 checks the same against the pilot's server (WP-038).
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';

import RootLayout from '../../app/_layout';
import * as config from '../account/config';
import * as controller from '../legal/controller';
import { clearStoredChoices, setDeviceLanguage } from '../test/device';

import { LegalScreen } from './LegalScreen';
import { SettingsScreen } from './SettingsScreen';
import { SignInScreen } from './SignInScreen';
import { StartScreen } from './StartScreen';

const routes = {
  _layout: RootLayout,
  index: StartScreen,
  settings: SettingsScreen,
  'sign-in': SignInScreen,
  legal: LegalScreen,
};

const hidden = { includeHiddenElements: true };

/** The routes of the API that the app called. */
let requests: string[];

beforeEach(() => {
  clearStoredChoices();
  setDeviceLanguage('sv');
  requests = [];
  jest.spyOn(config, 'apiUrl').mockReturnValue('https://api.teoriproffs.test');
  jest
    .spyOn(controller, 'controller')
    .mockReturnValue({ name: 'Test Testsson', email: 'pilot@example.org' });
  globalThis.fetch = jest.fn((url: string) => {
    requests.push(url.replace('https://api.teoriproffs.test', ''));
    return Promise.resolve({ status: 200, json: () => Promise.resolve({ success: true }) });
  }) as unknown as typeof fetch;
});

afterEach(() => {
  jest.restoreAllMocks();
});

async function press(name: string | RegExp) {
  await fireEvent.press(screen.getByRole('button', { name }));
}

const acceptance = /^Jag godkänner användarvillkoren\. Är jag under 18 år/;

describe('the terms before an account is created (SWR-APP-082)', () => {
  it('TC-APP-064 asks for no code, which creates the account, until the person accepts the terms', async () => {
    await renderRouter(routes, { initialUrl: '/sign-in' });
    await fireEvent.changeText(screen.getByLabelText('E-postadress'), 'tester@example.org');

    expect(screen.getByRole('checkbox', { name: acceptance })).not.toBeChecked();
    // The button works, and says what is missing instead of sending.
    await press('Skicka kod');
    expect(screen.getByText('Godkänn villkoren för att få en kod.')).toBeOnTheScreen();
    expect(requests).toEqual([]);

    // Opened from the sign-in, the text has its own way back, without the bar of the settings.
    await fireEvent.press(screen.getByTestId('privacy-notice'));
    expect(screen.getByRole('header', { name: 'Integritetsmeddelande' })).toBeOnTheScreen();
    expect(screen.queryByTestId('settings-bar', hidden)).toBeNull();
    expect(screen.getByText('Version 1.13, gäller från 25 december 2026')).toBeOnTheScreen();
    expect(
      screen.getByText(
        /Test Testsson driver piloten som privatperson och är personuppgiftsansvarig/,
      ),
    ).toBeOnTheScreen();
    await press('Tillbaka');
    await fireEvent.press(screen.getByTestId('terms-of-use'));
    expect(screen.getByRole('header', { name: 'Användarvillkor' })).toBeOnTheScreen();
    expect(
      screen.getByText(/Är du under 18 år måste din vårdnadshavare godkänna de här villkoren/),
    ).toBeOnTheScreen();
    await press('Tillbaka');

    // The address is still there, and the terms are not accepted yet.
    expect(screen.getByLabelText('E-postadress')).toHaveDisplayValue('tester@example.org');
    expect(requests).toEqual([]);
    await fireEvent.press(screen.getByRole('checkbox', { name: acceptance }));
    expect(screen.getByRole('checkbox', { name: acceptance })).toBeChecked();
    expect(screen.queryByText('Godkänn villkoren för att få en kod.')).not.toBeOnTheScreen();
    await press('Skicka kod');

    expect(requests).toEqual(['/api/auth/email-otp/send-verification-otp']);
    expect(await screen.findByLabelText('Koden från mejlet, sex siffror')).toBeOnTheScreen();
  });
});

describe('the privacy notice in the settings (SWR-APP-083)', () => {
  it('TC-APP-064 opens the current privacy notice and terms of use from the settings', async () => {
    await renderRouter(routes, { initialUrl: '/settings' });

    await fireEvent.press(screen.getByTestId('settings-privacy-notice'));
    expect(screen.getByRole('header', { name: 'Integritetsmeddelande' })).toBeOnTheScreen();
    expect(screen.getByTestId('settings-bar', hidden)).toBeOnTheScreen();
    expect(screen.getByText('Version 1.13, gäller från 25 december 2026')).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'Dina rättigheter' })).toBeOnTheScreen();
    expect(
      screen.getByText(/^Skriv till pilot@example\.org för att använda dina rättigheter\./),
    ).toBeOnTheScreen();
    expect(screen.queryByTestId('reading-intro')).not.toBeOnTheScreen();
    await press('Tillbaka');

    await fireEvent.press(screen.getByTestId('settings-terms-of-use'));
    expect(screen.getByRole('header', { name: 'Användarvillkor' })).toBeOnTheScreen();
    expect(screen.getByText('Version 1.1, gäller från 24 december 2026')).toBeOnTheScreen();
    expect(screen.getByText('Svensk lag gäller för de här villkoren.')).toBeOnTheScreen();
  });

  it('shows the Swedish text with a note in another language, and says when the build lacks the controller', async () => {
    setDeviceLanguage('ar');
    jest.spyOn(controller, 'controller').mockReturnValue(undefined);

    await renderRouter(routes, { initialUrl: '/legal?document=privacy' });

    expect(screen.getByRole('header', { name: 'إشعار الخصوصية' })).toBeOnTheScreen();
    expect(
      screen.getByText('خلال المرحلة التجريبية، يتوفر هذا النص باللغة السويدية فقط.'),
    ).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'Vem som ansvarar' })).toHaveProp(
      'accessibilityLanguage',
      'sv',
    );
    expect(screen.getAllByText(/saknas i den här versionen av appen/).length).toBeGreaterThan(0);
  });
});

describe('the controller of the build', () => {
  it('comes from the environment of the build, and is missing when either value is', () => {
    jest.restoreAllMocks();
    const saved = { ...process.env };
    try {
      process.env.EXPO_PUBLIC_CONTROLLER_NAME = ' Test Testsson ';
      process.env.EXPO_PUBLIC_CONTROLLER_EMAIL = 'pilot@example.org';
      expect(controller.controller()).toEqual({
        name: 'Test Testsson',
        email: 'pilot@example.org',
      });

      process.env.EXPO_PUBLIC_CONTROLLER_EMAIL = ' ';
      expect(controller.controller()).toBeUndefined();
      delete process.env.EXPO_PUBLIC_CONTROLLER_NAME;
      process.env.EXPO_PUBLIC_CONTROLLER_EMAIL = 'pilot@example.org';
      expect(controller.controller()).toBeUndefined();
    } finally {
      process.env = saved;
    }
  });
});
