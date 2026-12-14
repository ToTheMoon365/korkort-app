// The welcome sign: the home screen while nobody is signed in (S01), through
// the app's real layout, routes and local store. The API cannot be reached,
// so the learner stays signed out.
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';

import * as config from '../account/config';
import { clearStoredChoices, deleteStore, setDeviceLanguage } from '../test/device';
import { expectEveryTextIn } from '../test/texts';

/** The app's folder of routes. Jest runs in the app's folder. */
const appDirectory = './app';

beforeEach(() => {
  clearStoredChoices();
  deleteStore();
  setDeviceLanguage('sv');
  jest.spyOn(config, 'apiUrl').mockReturnValue('https://api.kortklar.test');
  globalThis.fetch = jest.fn(() => Promise.reject(new TypeError('Network request failed')));
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('the welcome sign (S01)', () => {
  it('says what the app is for, and asks the learner to sign in (SWR-APP-001, SWR-APP-100)', async () => {
    await renderRouter(appDirectory, { initialUrl: '/' });

    expect(screen.getByRole('header', { name: 'Kortklar' })).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'Bli redo för kunskapsprovet' })).toBeOnTheScreen();
    expect(
      screen.getByText(
        'Logga in med din e-postadress för att öva. Piloten är öppen för inbjudna testare.',
      ),
    ).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Öva' })).not.toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Logga in' }));

    expect(screen.getByLabelText('E-postadress')).toBeOnTheScreen();
  });

  it('offers the interface languages in their own names, and switches at once (SWR-APP-058, SWR-APP-060)', async () => {
    await renderRouter(appDirectory, { initialUrl: '/' });
    expect(screen.getByRole('radio', { name: 'Svenska' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Soomaali' })).not.toBeChecked();

    await fireEvent.press(screen.getByRole('radio', { name: 'العربية' }));

    expect(screen.getByRole('radio', { name: 'العربية' })).toBeChecked();
    expect(screen.getByRole('header', { name: 'استعد لاختبار النظرية' })).toBeOnTheScreen();
    expect(screen.getByTestId('screen')).toHaveStyle({ direction: 'rtl' });
    expectEveryTextIn('ar');
  });

  it('keeps the progress and the settings in reach', async () => {
    await renderRouter(appDirectory, { initialUrl: '/' });
    await fireEvent.press(screen.getByRole('button', { name: 'Framsteg' }));

    expect(screen.getByRole('header', { name: 'Framsteg' })).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Tillbaka' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Inställningar' }));

    expect(screen.getByRole('header', { name: 'Inställningar' })).toBeOnTheScreen();
  });
});
