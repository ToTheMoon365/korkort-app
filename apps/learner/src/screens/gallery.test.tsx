// The screen gallery of the development build (WP-051), through the app's
// real layout and routes. Every state that the gallery lists passes the
// automated accessibility checks of TC-APP-053 and TC-APP-055, and its
// sign-in runs against the gallery's fake API without keeping a session.
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';

import { expectAccessible } from '../test/accessibility';
import { clearStoredChoices, deleteStore, secureItems, setDeviceLanguage } from '../test/device';

/** The app's folder of routes. Jest runs in the app's folder. */
const appDirectory = './app';

beforeEach(() => {
  clearStoredChoices();
  deleteStore();
  setDeviceLanguage('sv');
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

/** The states that the gallery lists, by the IDs of their routes. */
async function galleryStates(): Promise<string[]> {
  await renderRouter(appDirectory, { initialUrl: '/dev/gallery' });
  return screen
    .getAllByTestId(/^gallery-/)
    .map((row) => String(row.props.testID).replace(/^gallery-/, ''));
}

/** Lets the gallery's fake network answer. */
async function waitForNetwork() {
  await act(async () => {
    await jest.advanceTimersByTimeAsync(700);
  });
}

describe('the screen gallery (WP-051)', () => {
  it('opens from the settings of the development build', async () => {
    await renderRouter(appDirectory, { initialUrl: '/settings' });
    await fireEvent.press(screen.getByRole('link', { name: 'Skärmgalleri' }));

    expect(screen.getByRole('header', { name: 'Screen gallery' })).toBeOnTheScreen();
  });

  it('TC-APP-053 and TC-APP-055 pass in every state that it lists', async () => {
    const states = await galleryStates();
    expect(states.length).toBeGreaterThan(10);

    for (const state of states) {
      await renderRouter(appDirectory, { initialUrl: `/dev/${state}` });
      expectAccessible();
    }
  });

  it('signs in against the fake API, from the welcome sign, and keeps no session', async () => {
    jest.useFakeTimers();
    await renderRouter(appDirectory, { initialUrl: '/dev/welcome' });
    await fireEvent.press(screen.getByRole('button', { name: 'Logga in' }));
    await fireEvent.changeText(screen.getByLabelText('E-postadress'), 'tester@example.org');
    await fireEvent.press(
      screen.getByRole('checkbox', { name: /^Jag godkänner användarvillkoren/ }),
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Skicka kod' }));
    await waitForNetwork();

    expect(screen.getByText('Steg 2 av 2')).toBeOnTheScreen();

    await fireEvent.changeText(screen.getByLabelText('Kod'), '111111');
    await fireEvent.press(screen.getByRole('button', { name: 'Logga in' }));
    await waitForNetwork();

    expect(
      screen.getByText('Koden stämmer inte eller har gått ut. Försök igen eller be om en ny kod.'),
    ).toBeOnTheScreen();

    await fireEvent.changeText(screen.getByLabelText('Kod'), '123456');
    await fireEvent.press(screen.getByRole('button', { name: 'Logga in' }));
    await waitForNetwork();

    expect(screen.getByText('Du är inloggad.')).toBeOnTheScreen();
    expect(secureItems().size).toBe(0);

    await fireEvent.press(screen.getByRole('button', { name: 'Klar' }));

    expect(screen.getByRole('header', { name: 'Bli redo för kunskapsprovet' })).toBeOnTheScreen();
  });
});
