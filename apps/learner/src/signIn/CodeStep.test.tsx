// S03, the second step of the sign-in, against its design as the PO settled
// it on the phone (WP-058), rendered with the app's layout and router. A
// fake fetch answers as the API's sign-in routes do. TC-APP-120 checks the
// same on a phone, with the look of the drawings.
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import * as Haptics from 'expo-haptics';
import { act, fireEvent, renderRouter, screen, within } from 'expo-router/testing-library';
import { StyleSheet, type ViewStyle } from 'react-native';

import RootLayout from '../../app/_layout';
import * as config from '../account/config';
import { SignInScreen } from '../screens/SignInScreen';
import { StartScreen } from '../screens/StartScreen';
import { clearStoredChoices, setDeviceLanguage } from '../test/device';

jest.mock('expo-haptics', () => ({
  __esModule: true,
  notificationAsync: jest.fn(() => Promise.resolve()),
  NotificationFeedbackType: { Success: 'success', Warning: 'warning', Error: 'error' },
}));

const routes = {
  _layout: RootLayout,
  index: StartScreen,
  'sign-in': SignInScreen,
};

const hidden = { includeHiddenElements: true };
const sendRoute = '/api/auth/email-otp/send-verification-otp';
const signInRoute = '/api/auth/sign-in/email-otp';

/** The routes of the API that the app called. */
let calls: string[];
/** The statuses with which the fake API answers the codes, in turn; a wrong code after them. */
let codeAnswers: number[];

beforeEach(() => {
  clearStoredChoices();
  setDeviceLanguage('sv');
  calls = [];
  codeAnswers = [];
  jest.mocked(Haptics.notificationAsync).mockClear();
  jest.spyOn(config, 'apiUrl').mockReturnValue('https://api.kortklar.test');
  globalThis.fetch = jest.fn((url: string) => {
    const route = url.replace('https://api.kortklar.test', '');
    calls.push(route);
    if (route === signInRoute) {
      const status = codeAnswers.shift() ?? 400;
      const body = status === 200 ? { token: 'session-token', user: {} } : {};
      return Promise.resolve({ status, json: () => Promise.resolve(body) });
    }
    return Promise.resolve({ status: 200, json: () => Promise.resolve({ success: true }) });
  }) as unknown as typeof fetch;
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

async function press(name: string | RegExp) {
  await fireEvent.press(screen.getByRole('button', { name }));
}

/** Opens the sign-in, accepts the terms and asks for a code, which brings S03. */
async function openCodeStep() {
  await renderRouter(routes, { initialUrl: '/sign-in' });
  await fireEvent.changeText(screen.getByTestId('sign-in-email'), 'amina@exempel.se');
  await fireEvent.press(screen.getByTestId('accept-terms'));
  await fireEvent.press(screen.getByTestId('send-code'));
  await screen.findByTestId('sign-in-code-step');
}

function codeField() {
  return screen.getByTestId('sign-in-code');
}

async function typeCode(code: string) {
  await fireEvent.changeText(codeField(), code);
}

/** The digit that a cell shows, if any. */
function digitIn(index: number): string | undefined {
  const cell = screen.getByTestId(`code-cell-${String(index)}`, hidden);
  return within(cell).queryAllByText(/^\d$/, hidden)[0]?.props.children as string | undefined;
}

describe('TC-APP-120 S03 follows its design (SWR-APP-081)', () => {
  it('shows the title, the address, six cells, the timer, the button with the advice under it, and the row at the bottom', async () => {
    await openCodeStep();

    expect(screen.getByRole('header', { name: 'Kolla din e-post' })).toBeOnTheScreen();
    expect(
      screen.getByText(
        'Om adressen har en inbjudan har vi skickat en kod till \u2066amina@exempel.se\u2069.',
      ),
    ).toBeOnTheScreen();
    for (let index = 0; index < 6; index += 1) {
      expect(screen.getByTestId(`code-cell-${String(index)}`, hidden)).toBeOnTheScreen();
    }
    expect(screen.getByTestId('code-time-left')).toHaveTextContent('\u206610:00\u2069');
    expect(screen.getByRole('button', { name: 'Logga in' })).toBeOnTheScreen();
    expect(screen.getByText('Hittar du den inte? Titta i skräpposten.')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Ändra adress' })).toBeOnTheScreen();
    expect(screen.getByText('Ny kod om 1:00')).toBeOnTheScreen();
  });

  it('shows the digits in the cells, takes only digits, and signs in at the sixth with one haptic', async () => {
    codeAnswers = [200];
    await openCodeStep();

    await typeCode('1a2');
    expect([digitIn(0), digitIn(1), digitIn(2)]).toEqual(['1', '2', undefined]);
    expect(calls).toEqual([sendRoute]);

    await typeCode('123456');
    expect(calls).toEqual([sendRoute, signInRoute]);
    expect(await screen.findByText('Du är inloggad.')).toBeOnTheScreen();
    expect(Haptics.notificationAsync).toHaveBeenCalledTimes(1);
    expect(Haptics.notificationAsync).toHaveBeenCalledWith(
      Haptics.NotificationFeedbackType.Success,
    );
    // The button, the advice and the row at the bottom have no job any more.
    expect(screen.getByTestId('action-bar', hidden)).toHaveProp('pointerEvents', 'none');
  });

  it('says why a wrong code fails, with one haptic, offers a new code at once, and empties the cells at a tap', async () => {
    await openCodeStep();

    await typeCode('654321');
    expect(
      await screen.findByText(
        'Koden stämmer inte eller har gått ut. Försök igen eller be om en ny kod.',
      ),
    ).toBeOnTheScreen();
    expect(Haptics.notificationAsync).toHaveBeenCalledTimes(1);
    expect(Haptics.notificationAsync).toHaveBeenCalledWith(Haptics.NotificationFeedbackType.Error);
    expect(screen.getByRole('button', { name: 'Skicka ny kod' })).toBeOnTheScreen();

    await fireEvent(codeField(), 'focus');
    expect(digitIn(0)).toBeUndefined();
  });

  it('counts down to a new code for a minute, and then sends one with the link', async () => {
    jest.useFakeTimers();
    await openCodeStep();

    expect(screen.getByText('Ny kod om 1:00')).toBeOnTheScreen();
    await act(() => {
      jest.advanceTimersByTime(30_000);
    });
    expect(screen.getByText('Ny kod om 0:30')).toBeOnTheScreen();
    expect(screen.getByTestId('code-time-left')).toHaveTextContent('\u20669:30\u2069');

    await act(() => {
      jest.advanceTimersByTime(30_000);
    });
    await press('Skicka ny kod');
    expect(calls).toEqual([sendRoute, sendRoute]);
    expect(await screen.findByText('Ny kod om 1:00')).toBeOnTheScreen();
  });

  it('says that the code has expired after 10 minutes, and then sends a new one with the button', async () => {
    jest.useFakeTimers();
    await openCodeStep();

    await act(() => {
      jest.advanceTimersByTime(10 * 60 * 1000);
    });
    expect(screen.getByText('Koden har gått ut. Skicka en ny kod.')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Logga in' })).not.toBeOnTheScreen();
    // The field takes no code that cannot sign in, and expiring gives no haptic.
    expect(codeField()).toHaveProp('editable', false);
    expect(Haptics.notificationAsync).not.toHaveBeenCalled();

    await press('Skicka ny kod');
    expect(calls).toEqual([sendRoute, sendRoute]);
    expect(await screen.findByRole('button', { name: 'Logga in' })).toBeOnTheScreen();
    expect(screen.getByTestId('code-time-left')).toHaveTextContent('\u206610:00\u2069');
  });

  it('goes back to S02 with Ändra adress, which keeps the address and the acceptance', async () => {
    await openCodeStep();

    await press('Ändra adress');
    expect(await screen.findByRole('header', { name: 'Logga in' })).toBeOnTheScreen();
    expect(screen.getByTestId('sign-in-email')).toHaveProp('value', 'amina@exempel.se');
    expect(screen.getByTestId('accept-terms')).toBeChecked();
    expect(screen.queryByTestId('sign-in-code-step')).not.toBeOnTheScreen();
  });

  it('names the field for screen readers, offers the number keyboard and the autofill of the code, and hides the cells, which show the same', async () => {
    await openCodeStep();

    expect(screen.getByLabelText('Koden från mejlet, sex siffror')).toBe(codeField());
    expect(codeField()).toHaveProp('autoComplete', 'one-time-code');
    expect(codeField()).toHaveProp('textContentType', 'oneTimeCode');
    expect(codeField()).toHaveProp('keyboardType', 'number-pad');
    expect(screen.getByTestId('code-cells', hidden)).toHaveProp(
      'accessibilityElementsHidden',
      true,
    );
  });

  it('keeps the cells from left to right in Arabic, as a code reads', async () => {
    setDeviceLanguage('ar');
    await openCodeStep();

    const cells: ViewStyle =
      StyleSheet.flatten(screen.getByTestId('code-cells', hidden).props.style as ViewStyle) ?? {};
    expect(cells.direction).toBe('ltr');
    expect(screen.getByTestId('sign-in-code-step')).toHaveStyle({ direction: 'rtl' });
  });
});
