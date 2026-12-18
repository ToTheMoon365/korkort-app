// S31, getting to know a new learner (D-140), through the app's real layout
// and router: the welcome and the name, which WP-096 builds. A fake fetch
// answers as the API's sign-in does, and says whether the code created the
// account (SWR-API-107). TC-APP-121 checks the same on a phone, with the look
// of new-learner-flow-v2.png.
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, renderRouter, screen, within } from 'expo-router/testing-library';
import { BackHandler } from 'react-native';

import RootLayout from '../../app/_layout';
import * as config from '../account/config';
import { HomeScreen } from '../screens/HomeScreen';
import { SignInScreen } from '../screens/SignInScreen';
import { StartScreen } from '../screens/StartScreen';
import { expectAccessible } from '../test/accessibility';
import { clearStoredChoices, secureItems, setDeviceLanguage } from '../test/device';

import { learnerAnswers } from './answers';
import { introduction } from './introduction';

jest.mock('expo-haptics', () => ({
  __esModule: true,
  notificationAsync: jest.fn(() => Promise.resolve()),
  NotificationFeedbackType: { Success: 'success', Warning: 'warning', Error: 'error' },
}));

// The last test starts at the welcome tour, so these use the tour's store
// itself, which clearStoredChoices() empties, as on a new install.
jest.unmock('../welcome/tourStore');

const hidden = { includeHiddenElements: true };
/** Whether the API says that the right code created the account. */
let newAccount: boolean;

beforeEach(() => {
  clearStoredChoices();
  learnerAnswers.begin('');
  introduction.end();
  setDeviceLanguage('sv');
  newAccount = true;
  jest.spyOn(config, 'apiUrl').mockReturnValue('https://api.kortklar.test');
  globalThis.fetch = jest.fn((url: string) => {
    const route = url.replace('https://api.kortklar.test', '');
    const body =
      route === '/api/auth/sign-in/email-otp'
        ? { token: 'session-token', newAccount, user: {} }
        : { success: true };
    return Promise.resolve({ status: 200, json: () => Promise.resolve(body) });
  }) as unknown as typeof fetch;
});

afterEach(() => {
  jest.restoreAllMocks();
});

async function press(name: string | RegExp) {
  await fireEvent.press(screen.getByRole('button', { name }));
}

/** Signs in from the sign-in screen with the right code, which shows S03's answer. */
async function signIn(initialUrl = '/sign-in') {
  await renderRouter(
    { _layout: RootLayout, index: StartScreen, 'sign-in': SignInScreen },
    { initialUrl },
  );
  await enterCode();
}

async function enterCode() {
  await fireEvent.changeText(screen.getByTestId('sign-in-email'), 'amina@exempel.se');
  await fireEvent.press(screen.getByTestId('accept-terms'));
  await fireEvent.press(screen.getByTestId('send-code'));
  await screen.findByTestId('sign-in-code-step');
  await fireEvent.changeText(screen.getByTestId('sign-in-code'), '123456');
  expect(await screen.findByText('Du är inloggad.')).toBeOnTheScreen();
}

/**
 * S31's welcome, a second after the right code of a new account, laid out as
 * on a phone of 393 dp, so that the card has its size.
 */
async function welcome() {
  const header = await screen.findByRole(
    'header',
    { name: 'Kul att ha dig här.' },
    { timeout: 3000 },
  );
  await act(async () => {
    await fireEvent(screen.getByTestId('new-learner-pages', hidden), 'layout', {
      nativeEvent: { layout: { x: 24, y: 188, width: 345, height: 520 } },
    });
  });
  return header;
}

/** Goes on with the main button to the end of S31, which opens Home. */
async function goOnToHome() {
  for (let pages = 0; introduction.active() && pages < 10; pages += 1) {
    // One page at a time: each press moves to the next page.
    await press(/^(Fortsätt|Till hemskärmen)$/);
  }
  expect(await screen.findByTestId('settings')).toBeOnTheScreen();
}

describe('TC-APP-121 S31 follows its design: the welcome and the name (SWR-APP-154, SWR-APP-155)', () => {
  it('welcomes a new account a second after the right code, with the blank card, Börja and Svara senare, and no back button', async () => {
    await signIn();

    expect(await welcome()).toBeOnTheScreen();
    expect(screen.getByText(/^Ditt konto är klart\./)).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Börja' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Svara senare' })).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Tillbaka' })).toBeNull();
    // The card is blank: no name and no initial yet.
    const card = screen.getByTestId('learner-card', hidden);
    expect(within(card).queryByTestId('learner-card-name', hidden)).toBeNull();
    expect(within(card).queryByTestId('learner-card-letter', hidden)).toBeNull();
    // The session is kept, and S03 has gone.
    expect([...secureItems().values()]).toContain('session-token');
    expect(screen.queryByTestId('sign-in-code-step')).toBeNull();
    expectAccessible();
  });

  it('asks for the name on question 1 of 5, shows it on the card as it is typed, and keeps it', async () => {
    await signIn();
    await welcome();
    await press('Börja');

    expect(screen.getByRole('header', { name: 'Ditt namn' })).toBeOnTheScreen();
    expect(
      screen.getByText('Vad vill du att vi kallar dig? Bara du ser namnet.'),
    ).toBeOnTheScreen();
    expect(screen.getByText('Fråga 1 av 5')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Hoppa över' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Tillbaka' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Fortsätt' })).toBeOnTheScreen();
    const field = screen.getByLabelText('Förnamn eller smeknamn');
    expect(field).toHaveProp('placeholder', 'Till exempel Sam');
    expect(field).toHaveProp('autoComplete', 'given-name');
    expect(field).toHaveProp('maxLength', 40);

    await fireEvent.changeText(field, ' amina ');
    expect(screen.getByTestId('learner-card-name', hidden)).toHaveTextContent('amina');
    expect(screen.getByTestId('learner-card-letter', hidden)).toHaveTextContent('A');
    expect(learnerAnswers.get().name).toBe(' amina ');
    expectAccessible();
  });

  it('goes back to the welcome, which keeps the name, and on with Fortsätt to the end', async () => {
    await signIn();
    await welcome();
    await press('Börja');
    await fireEvent.changeText(screen.getByLabelText('Förnamn eller smeknamn'), 'Amina');

    await press('Tillbaka');
    expect(screen.getByRole('header', { name: 'Kul att ha dig här.' })).toBeOnTheScreen();
    expect(screen.getByTestId('learner-card-name', hidden)).toHaveTextContent('Amina');
    await press('Börja');
    expect(screen.getByLabelText('Förnamn eller smeknamn')).toHaveProp('value', 'Amina');

    await goOnToHome();
    expect(introduction.active()).toBe(false);
    expect(learnerAnswers.get().name).toBe('Amina');
  });

  it('goes on without an answer, and every answer keeps its default', async () => {
    await signIn();
    await welcome();
    await press('Börja');
    await goOnToHome();

    expect(learnerAnswers.get()).toEqual({ account: 'amina@exempel.se', name: '', picture: '' });
  });

  it('opens Home at once with Svara senare on the welcome', async () => {
    await signIn();
    await welcome();
    await press('Svara senare');
    expect(await screen.findByTestId('settings')).toBeOnTheScreen();
    expect(introduction.active()).toBe(false);
  });

  it('opens Home with Hoppa över on a question', async () => {
    await signIn();
    await welcome();
    await press('Börja');
    await press('Hoppa över');
    expect(await screen.findByTestId('settings')).toBeOnTheScreen();
  });

  it("takes the phone's Back to the page before, and on the welcome answers later", async () => {
    type Listener = Parameters<typeof BackHandler.addEventListener>[1];
    const listeners: Listener[] = [];
    jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_, listener) => {
      listeners.push(listener);
      return {
        remove: () => {
          listeners.splice(listeners.indexOf(listener), 1);
        },
      };
    });
    await signIn();
    await welcome();
    await press('Börja');

    const back = () => listeners.at(-1)?.({ type: 'hardwareBackPress', timeStamp: Date.now() });
    expect(back()).toBe(true);
    expect(await screen.findByRole('header', { name: 'Kul att ha dig här.' })).toBeOnTheScreen();
    expect(back()).toBe(true);
    expect(await screen.findByTestId('settings')).toBeOnTheScreen();
  });
});

describe('TC-APP-121 S31 follows its design: the picture (SWR-APP-154, SWR-APP-155)', () => {
  const drawings = [
    'Kort mörkt hår',
    'Långt mörkt hår',
    'Slöja',
    'Lockigt hår',
    'Ljust hår i knut och glasögon',
    'Kort hår och skägg',
    'Rött hår i hästsvans',
    'Kort lockigt hår',
  ];

  /** Signs in as a new account, gives the name and goes on to the picture. */
  async function toPicture(name = 'Amina') {
    await signIn();
    await welcome();
    await press('Börja');
    await fireEvent.changeText(screen.getByLabelText('Förnamn eller smeknamn'), name);
    await press('Fortsätt');
  }

  it('asks for the picture on question 2 of 5: the initial first and chosen, then eight drawings', async () => {
    await toPicture();

    expect(screen.getByRole('header', { name: 'Din bild' })).toBeOnTheScreen();
    expect(
      screen.getByText('Välj en bild som står för dig. Du kan byta den när du vill.'),
    ).toBeOnTheScreen();
    expect(screen.getByText('Fråga 2 av 5')).toBeOnTheScreen();
    expect(screen.queryByText('Fråga 1 av 5')).toBeNull();
    expect(screen.getByRole('radio', { name: 'Initialen A', checked: true })).toBeOnTheScreen();
    for (const drawing of drawings) {
      expect(screen.getByRole('radio', { name: drawing, checked: false })).toBeOnTheScreen();
    }
    expect(screen.getAllByRole('radio')).toHaveLength(9);
    expect(screen.getByTestId('learner-card-letter', hidden)).toHaveTextContent('A');
    expectAccessible();
  });

  it('shows the chosen drawing on the card at once, keeps it, and keeps it on the way back', async () => {
    await toPicture();
    await fireEvent.press(screen.getByRole('radio', { name: 'Långt mörkt hår' }));

    expect(screen.getByRole('radio', { name: 'Långt mörkt hår', checked: true })).toBeOnTheScreen();
    expect(screen.getByRole('radio', { name: 'Initialen A', checked: false })).toBeOnTheScreen();
    expect(screen.getByTestId('learner-card-picture', hidden)).toBeOnTheScreen();
    expect(screen.queryByTestId('learner-card-letter', hidden)).toBeNull();
    expect(learnerAnswers.get().picture).toBe('long');

    await press('Tillbaka');
    expect(screen.getByRole('header', { name: 'Ditt namn' })).toBeOnTheScreen();
    await press('Fortsätt');
    expect(screen.getByRole('radio', { name: 'Långt mörkt hår', checked: true })).toBeOnTheScreen();

    // The initial again, which the card then shows.
    await fireEvent.press(screen.getByRole('radio', { name: 'Initialen A' }));
    expect(learnerAnswers.get().picture).toBe('');
    expect(screen.getByTestId('learner-card-letter', hidden)).toHaveTextContent('A');
  });

  it('offers a plain picture in place of the initial without a name', async () => {
    await toPicture('');
    expect(screen.getByRole('radio', { name: 'Ingen bild', checked: true })).toBeOnTheScreen();
  });
});

describe('the answers belong to the account that gave them (PD-027)', () => {
  it("starts a new account with no answers, also after another account's name on the phone", async () => {
    learnerAnswers.begin('haidar@exempel.se');
    learnerAnswers.set({ name: 'Haidar' });
    await signIn();
    await welcome();

    expect(screen.queryByTestId('learner-card-name', hidden)).toBeNull();
    expect(learnerAnswers.get()).toEqual({ account: 'amina@exempel.se', name: '', picture: '' });
    await press('Börja');
    expect(screen.getByLabelText('Förnamn eller smeknamn')).toHaveProp('value', '');
  });

  it('keeps the answers when an account that exists signs in', async () => {
    newAccount = false;
    learnerAnswers.begin('amina@exempel.se');
    learnerAnswers.set({ name: 'Amina' });
    await signIn();
    expect(await screen.findByTestId('settings', {}, { timeout: 3000 })).toBeOnTheScreen();
    expect(learnerAnswers.get()).toEqual({
      account: 'amina@exempel.se',
      name: 'Amina',
      picture: '',
    });
  });
});

describe('an account that exists (D-140)', () => {
  it('goes on to Home after the right code, without S31', async () => {
    newAccount = false;
    await signIn();
    expect(await screen.findByTestId('settings', {}, { timeout: 3000 })).toBeOnTheScreen();
    expect(screen.queryByRole('header', { name: 'Kul att ha dig här.' })).toBeNull();
  });
});

describe('S31 after the welcome tour (D-135, D-140)', () => {
  it('stays over the tour while the app gets to know the learner, and then opens Home', async () => {
    await renderRouter(
      { _layout: RootLayout, index: HomeScreen, 'sign-in': SignInScreen },
      { initialUrl: '/' },
    );
    await screen.findByTestId('welcome-tour');
    await press('Hoppa över');
    await enterCode();

    expect(await welcome()).toBeOnTheScreen();
    await press('Svara senare');
    expect(await screen.findByTestId('settings')).toBeOnTheScreen();
    expect(screen.queryByTestId('welcome-tour')).toBeNull();
  });
});
