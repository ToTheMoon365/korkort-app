// S31, getting to know a new learner (D-140, D-141), through the app's real
// layout and router: the welcome and the name (WP-096), the picture (WP-097),
// the licence and the level (WP-098), and the test day and the end (WP-099),
// and S03's greeting of an account that exists. A fake fetch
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
  selectionAsync: jest.fn(() => Promise.resolve()),
  NotificationFeedbackType: { Success: 'success', Warning: 'warning', Error: 'error' },
}));

// The last test starts at the welcome tour, so these use the tour's store
// itself, which clearStoredChoices() empties, as on a new install.
jest.unmock('../welcome/tourStore');

const hidden = { includeHiddenElements: true };
/** Whether the API says that the right code created the account. */
let newAccount: boolean;
/** The name that the API says the account chose, or null. */
let chosenName: string | null;

beforeEach(() => {
  clearStoredChoices();
  learnerAnswers.begin('');
  introduction.end();
  setDeviceLanguage('sv');
  newAccount = true;
  chosenName = null;
  jest.spyOn(config, 'apiUrl').mockReturnValue('https://api.kortklar.test');
  globalThis.fetch = jest.fn((url: string) => {
    const route = url.replace('https://api.kortklar.test', '');
    const body =
      route === '/api/auth/sign-in/email-otp'
        ? { token: 'session-token', newAccount, chosenName, user: {} }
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
async function signIn(initialUrl = '/sign-in', answer = 'Du är inloggad.') {
  await renderRouter(
    { _layout: RootLayout, index: StartScreen, 'sign-in': SignInScreen },
    { initialUrl },
  );
  await enterCode(answer);
}

async function enterCode(answer = 'Du är inloggad.') {
  await fireEvent.changeText(screen.getByTestId('sign-in-email'), 'amina@exempel.se');
  await fireEvent.press(screen.getByTestId('accept-terms'));
  await fireEvent.press(screen.getByTestId('send-code'));
  await screen.findByTestId('sign-in-code-step');
  await fireEvent.changeText(screen.getByTestId('sign-in-code'), '123456');
  expect(await screen.findByText(answer)).toBeOnTheScreen();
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

/** Catches the listeners of the phone's Back, and returns a press of it. */
function phoneBack() {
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
  return () => listeners.at(-1)?.({ type: 'hardwareBackPress', timeStamp: Date.now() });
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
    // While S03 says that the code was right, S31 is drawn hidden under it,
    // so that it is laid out when it comes in (D-141).
    expect(await screen.findByTestId('new-learner', hidden)).toBeOnTheScreen();
    expect(screen.getByText('Du är inloggad.')).toBeOnTheScreen();
    expect(screen.queryByRole('header', { name: 'Kul att ha dig här.' })).toBeNull();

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
    // The first question has no back button: back never returns to the welcome (D-141).
    expect(screen.queryByRole('button', { name: 'Tillbaka' })).toBeNull();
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

  it('goes back from question 2 to the first question, which keeps the name, and on with Fortsätt to the end', async () => {
    await signIn();
    await welcome();
    await press('Börja');
    await fireEvent.changeText(screen.getByLabelText('Förnamn eller smeknamn'), 'Amina');
    await press('Fortsätt');
    expect(screen.getByRole('header', { name: 'Din bild' })).toBeOnTheScreen();

    await press('Tillbaka');
    expect(screen.getByRole('header', { name: 'Ditt namn' })).toBeOnTheScreen();
    expect(screen.getByLabelText('Förnamn eller smeknamn')).toHaveProp('value', 'Amina');
    expect(screen.getByTestId('learner-card-name', hidden)).toHaveTextContent('Amina');
    expect(screen.queryByRole('button', { name: 'Tillbaka' })).toBeNull();

    await goOnToHome();
    expect(introduction.active()).toBe(false);
    expect(learnerAnswers.get().name).toBe('Amina');
  });

  it('goes on without an answer, and every answer keeps its default', async () => {
    await signIn();
    await welcome();
    await press('Börja');
    await goOnToHome();

    expect(learnerAnswers.get()).toEqual({
      account: 'amina@exempel.se',
      name: '',
      picture: '',
      licence: '',
      level: '',
      test: '',
    });
  });

  it("says why it asks the first time Svara senare is tapped, and the sheet's Svara senare opens Home", async () => {
    await signIn();
    await welcome();
    await press('Svara senare');

    expect(screen.getByRole('header', { name: 'Därför frågar vi' })).toBeOnTheScreen();
    expect(screen.getByText('Vi kallar dig vid namn.')).toBeOnTheScreen();
    expect(screen.getByText('Övningen börjar på din nivå.')).toBeOnTheScreen();
    expect(screen.getByText('Vi räknar ner till ditt prov.')).toBeOnTheScreen();
    expect(
      screen.getByText('Det tar en minut, och du kan ändra svaren i Inställningar.'),
    ).toBeOnTheScreen();
    expect(screen.getByTestId('why-answer')).toHaveTextContent('Svara nu');
    expect(screen.getByTestId('why-leave')).toHaveTextContent('Svara senare');
    expect(introduction.active()).toBe(true);
    expectAccessible();

    await fireEvent.press(screen.getByTestId('why-leave'));
    expect(await screen.findByTestId('settings')).toBeOnTheScreen();
    expect(introduction.active()).toBe(false);
  });

  it('starts the questions with Svara nu on the welcome, and the next Hoppa över opens Home at once', async () => {
    await signIn();
    await welcome();
    await press('Svara senare');
    await fireEvent.press(screen.getByTestId('why-answer'));

    expect(screen.queryByTestId('why-sheet')).toBeNull();
    expect(screen.getByRole('header', { name: 'Ditt namn' })).toBeOnTheScreen();
    await press('Hoppa över');
    expect(screen.queryByTestId('why-sheet')).toBeNull();
    expect(await screen.findByTestId('settings')).toBeOnTheScreen();
  });

  it('says why it asks the first time Hoppa över is tapped, and Svara nu stays on the question', async () => {
    await signIn();
    await welcome();
    await press('Börja');
    await press('Fortsätt');
    await press('Hoppa över');

    expect(screen.getByRole('header', { name: 'Därför frågar vi' })).toBeOnTheScreen();
    expect(screen.getByTestId('why-leave')).toHaveTextContent('Hoppa över');
    await fireEvent.press(screen.getByTestId('why-answer'));
    expect(screen.queryByTestId('why-sheet')).toBeNull();
    expect(screen.getByRole('header', { name: 'Din bild' })).toBeOnTheScreen();

    await press('Fortsätt');
    await press('Hoppa över');
    expect(await screen.findByTestId('settings')).toBeOnTheScreen();
  });

  it("takes the phone's Back to the question before, and on the first question and the welcome does as Hoppa över and Svara senare do", async () => {
    const back = phoneBack();
    await signIn();
    await welcome();

    // On the welcome, Back is Svara senare, and the sheet says why S31 asks.
    expect(back()).toBe(true);
    expect(await screen.findByTestId('why-leave')).toHaveTextContent('Svara senare');
    await fireEvent.press(screen.getByTestId('why-answer'));
    expect(screen.getByRole('header', { name: 'Ditt namn' })).toBeOnTheScreen();

    await press('Fortsätt');
    expect(back()).toBe(true);
    expect(await screen.findByRole('header', { name: 'Ditt namn' })).toBeOnTheScreen();
    // The sheet has been shown, so Back on the first question leaves at once.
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
    // The licence comes on the card with its own question.
    expect(screen.queryByTestId('learner-card-licence', hidden)).toBeNull();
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

describe('TC-APP-121 S31 follows its design: the licence and the level (SWR-APP-154, SWR-APP-155)', () => {
  const coming = [
    'Moped, Körkort AM, Kommer',
    'MC, Körkort A, Kommer',
    'Taxi, Taxiförarlegitimation, Kommer',
    'Lastbil, Körkort C, Kommer',
    'Buss, Körkort D, Kommer',
  ];
  const levels = [
    'Jag har precis börjat, Vi börjar med grunderna.',
    'Jag har pluggat en del, Vi blandar frågor från alla områden.',
    'Jag gör provet snart, Vi börjar med hela prov.',
  ];

  /** Signs in as a new account and goes on without answers to the licence. */
  async function toLicence() {
    await signIn();
    await welcome();
    await press('Börja');
    await fireEvent.changeText(screen.getByLabelText('Förnamn eller smeknamn'), 'Amina');
    await press('Fortsätt');
    await press('Fortsätt');
  }

  it('asks for the licence on question 3 of 5: car B chosen, and the five others coming', async () => {
    await toLicence();

    expect(screen.getByRole('header', { name: 'Ditt körkort' })).toBeOnTheScreen();
    expect(
      screen.getByText('Vilket körkort pluggar du för? Bil finns nu, och fler kommer efter hand.'),
    ).toBeOnTheScreen();
    expect(screen.getByText('Fråga 3 av 5')).toBeOnTheScreen();
    expect(
      screen.getByRole('radio', { name: 'Bil, Körkort B, Finns nu', checked: true }),
    ).toBeOnTheScreen();
    for (const name of coming) {
      expect(screen.getByRole('radio', { name, checked: false, disabled: true })).toBeOnTheScreen();
    }
    expect(screen.getAllByRole('radio')).toHaveLength(6);
    // The card shows car B from this question on.
    expect(screen.getByTestId('learner-card-licence', hidden)).toHaveTextContent('B');
    expect(
      within(screen.getByTestId('learner-card', hidden)).getByText('Bil', hidden),
    ).toBeOnTheScreen();
    expectAccessible();
  });

  it('keeps car B, and a package that comes cannot be chosen', async () => {
    await toLicence();
    await fireEvent.press(screen.getByRole('radio', { name: coming[0] }));
    expect(learnerAnswers.get().licence).toBe('');
    expect(screen.getByRole('radio', { name: coming[0], checked: false })).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('radio', { name: 'Bil, Körkort B, Finns nu' }));
    expect(learnerAnswers.get().licence).toBe('B');
  });

  it('asks for the level on question 4 of 5, with none chosen until the learner taps one', async () => {
    await toLicence();
    await press('Fortsätt');

    expect(screen.getByRole('header', { name: 'Din nivå' })).toBeOnTheScreen();
    expect(
      screen.getByText('Hur långt har du kommit med teorin? Då vet vi var vi ska börja.'),
    ).toBeOnTheScreen();
    expect(screen.getByText('Fråga 4 av 5')).toBeOnTheScreen();
    for (const name of levels) {
      expect(screen.getByRole('radio', { name, checked: false })).toBeOnTheScreen();
    }
    expect(screen.getAllByRole('radio')).toHaveLength(3);
    expect(screen.getByTestId('learner-card-licence', hidden)).toHaveTextContent('B');
    expectAccessible();

    await fireEvent.press(screen.getByRole('radio', { name: levels[1] }));
    expect(screen.getByRole('radio', { name: levels[1], checked: true })).toBeOnTheScreen();
    expect(screen.getByRole('radio', { name: levels[0], checked: false })).toBeOnTheScreen();
    expect(learnerAnswers.get().level).toBe('some');

    // The answer stays on the way back and on again.
    await press('Tillbaka');
    expect(screen.getByRole('header', { name: 'Ditt körkort' })).toBeOnTheScreen();
    await press('Fortsätt');
    expect(screen.getByRole('radio', { name: levels[1], checked: true })).toBeOnTheScreen();
  });

  it('goes on from the level without a choice, which keeps "just begun" as the default', async () => {
    await toLicence();
    await press('Fortsätt');
    await goOnToHome();
    expect(learnerAnswers.get().level).toBe('');
  });
});

describe('TC-APP-121 S31 follows its design: the test day and the end (SWR-APP-154, SWR-APP-155, SWR-APP-049)', () => {
  /** A day the given number of days from today. */
  function inDays(days: number) {
    const day = new Date();
    day.setHours(0, 0, 0, 0);
    day.setDate(day.getDate() + days);
    return day;
  }
  const written = (day: Date) =>
    new Intl.DateTimeFormat('sv-SE', { day: 'numeric', month: 'long', year: 'numeric' }).format(
      day,
    );
  const onCard = (day: Date) =>
    `Prov ${new Intl.DateTimeFormat('sv-SE', { day: 'numeric', month: 'long' }).format(day)}`;
  const ymd = (day: Date) =>
    [day.getFullYear(), day.getMonth() + 1, day.getDate()]
      .map((part) => String(part).padStart(2, '0'))
      .join('-');

  /** Signs in as a new account and goes on to the test day, with or without a name. */
  async function toTest(name = 'Amina') {
    await signIn();
    await welcome();
    await press('Börja');
    await fireEvent.changeText(screen.getByLabelText('Förnamn eller smeknamn'), name);
    await press('Fortsätt');
    await press('Fortsätt');
    await press('Fortsätt');
    await press('Fortsätt');
  }

  /** Opens the calendar from the field, goes to the day's month, taps the day and closes it with Klar. */
  async function pick(day: Date) {
    await press(/^Provdag, /);
    expect(screen.getByRole('header', { name: 'Provdag' })).toBeOnTheScreen();
    for (
      let months = 0;
      screen.queryByTestId(`calendar-${ymd(day)}`) === null && months < 13;
      months += 1
    ) {
      await fireEvent.press(screen.getByTestId('calendar-next'));
    }
    await fireEvent.press(screen.getByTestId(`calendar-${ymd(day)}`));
    await fireEvent.press(screen.getByTestId('test-day-done'));
    expect(screen.queryByTestId('test-day-sheet')).toBeNull();
  }

  it("asks for the test day on question 5 of 5 with the app's own calendar, from today on, and shows it on the card", async () => {
    await toTest();

    expect(screen.getByRole('header', { name: 'Ditt prov' })).toBeOnTheScreen();
    expect(
      screen.getByText(
        'Har du bokat provet hos Trafikverket? Välj dagen, så räknar vi ner till den.',
      ),
    ).toBeOnTheScreen();
    expect(screen.getByText('Fråga 5 av 5')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Provdag, Välj en dag' })).toBeOnTheScreen();
    expect(
      screen.getByRole('checkbox', { name: 'Jag har inte bokat provet än', checked: false }),
    ).toBeOnTheScreen();
    expect(screen.queryByTestId('learner-card-test', hidden)).toBeNull();
    expectAccessible();

    // The calendar opens at this month, with today ringed, and the days and
    // months before it cannot be chosen.
    await press(/^Provdag, /);
    const today = ymd(inDays(0));
    expect(screen.getByTestId('calendar-month')).toHaveTextContent(
      new Intl.DateTimeFormat('sv-SE', { month: 'long', year: 'numeric' })
        .format(inDays(0))
        .replace(/^./, (letter) => letter.toUpperCase()),
    );
    expect(screen.getByTestId('calendar-previous')).toBeDisabled();
    expect(screen.getByTestId(`calendar-${today}`)).toBeEnabled();
    expect(screen.getByRole('button', { name: written(inDays(0)) })).toBeOnTheScreen();
    for (const element of screen.getAllByTestId(/^calendar-\d{4}-\d{2}-\d{2}$/)) {
      const shown = String(element.props.testID).slice('calendar-'.length);
      if (shown < today) expect(element).toBeDisabled();
    }
    expectAccessible();
    await fireEvent.press(screen.getByTestId('test-day-done'));

    const day = inDays(86);
    await pick(day);
    expect(screen.getByRole('button', { name: `Provdag, ${written(day)}` })).toBeOnTheScreen();
    expect(learnerAnswers.get().test).toBe(ymd(day));
    expect(screen.getByTestId('learner-card-test', hidden)).toHaveTextContent(onCard(day));
  });

  it('empties the day and turns the field off when the test is not booked', async () => {
    await toTest();
    await pick(inDays(30));
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Jag har inte bokat provet än' }));

    expect(
      screen.getByRole('checkbox', { name: 'Jag har inte bokat provet än', checked: true }),
    ).toBeOnTheScreen();
    expect(
      screen.getByRole('button', { name: 'Provdag, Välj en dag', disabled: true }),
    ).toBeOnTheScreen();
    expect(learnerAnswers.get().test).toBe('');
    expect(screen.queryByTestId('learner-card-test', hidden)).toBeNull();
  });

  it('ends with the name, the licence and the days left, turns on the check with the success haptic, and opens Home', async () => {
    const haptics = jest.requireMock<{ notificationAsync: jest.Mock }>('expo-haptics');
    await toTest();
    await pick(inDays(86));
    // Only the end's haptic, after the one of S03's right code.
    haptics.notificationAsync.mockClear();
    await press('Fortsätt');

    expect(screen.getByRole('header', { name: 'Nu kör vi, Amina.' })).toBeOnTheScreen();
    expect(
      screen.getByText(
        'Körkort B, och provet är om 86 dagar. Du kan ändra dina svar i Inställningar.',
      ),
    ).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Tillbaka' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Hoppa över' })).toBeNull();
    expect(screen.getByTestId('learner-card-check', hidden)).toBeOnTheScreen();
    expect(haptics.notificationAsync).toHaveBeenCalledTimes(1);
    expect(haptics.notificationAsync).toHaveBeenCalledWith('success');
    expectAccessible();

    await press('Till hemskärmen');
    expect(await screen.findByTestId('settings')).toBeOnTheScreen();
    expect(introduction.active()).toBe(false);
  });

  it('says to book the test when it is not booked, and leaves out the name when there is none', async () => {
    await toTest('');
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Jag har inte bokat provet än' }));
    await press('Fortsätt');

    expect(screen.getByRole('header', { name: 'Nu kör vi.' })).toBeOnTheScreen();
    expect(
      screen.getByText(
        'Körkort B. Boka provet när du känner dig redo. Du kan ändra dina svar i Inställningar.',
      ),
    ).toBeOnTheScreen();
  });

  it('counts one day as a day, and the day itself as today', async () => {
    await toTest();
    await pick(inDays(1));
    await press('Fortsätt');
    expect(screen.getByText(/^Körkort B, och provet är om 1 dag\./)).toBeOnTheScreen();

    await press('Till hemskärmen');
    await screen.findByTestId('settings');
  });

  it("takes the phone's Back on the end to Home", async () => {
    const back = phoneBack();
    await toTest();
    await press('Fortsätt');
    expect(screen.getByRole('header', { name: 'Nu kör vi, Amina.' })).toBeOnTheScreen();

    expect(back()).toBe(true);
    expect(await screen.findByTestId('settings')).toBeOnTheScreen();
  });
});

describe('TC-APP-122 S03 greets an account that exists by its chosen name (SWR-APP-156)', () => {
  it('greets the account by the name that it chose on this phone, without S31', async () => {
    newAccount = false;
    learnerAnswers.begin('amina@exempel.se');
    learnerAnswers.set({ name: ' Amina ' });
    await signIn('/sign-in', 'Välkommen tillbaka, Amina.');
    expect(await screen.findByTestId('settings', {}, { timeout: 3000 })).toBeOnTheScreen();
    expect(screen.queryByRole('header', { name: 'Kul att ha dig här.' })).toBeNull();
  });

  it('greets the account by the name from the API on a phone without its answers', async () => {
    newAccount = false;
    chosenName = 'Amina';
    learnerAnswers.begin('haidar@exempel.se');
    learnerAnswers.set({ name: 'Haidar' });
    await signIn('/sign-in', 'Välkommen tillbaka, Amina.');
    expect(screen.queryByRole('header', { name: 'Kul att ha dig här.' })).toBeNull();
  });

  it("says Du är inloggad. to an account without a name, and never greets with another account's name", async () => {
    newAccount = false;
    learnerAnswers.begin('haidar@exempel.se');
    learnerAnswers.set({ name: 'Haidar' });
    await signIn();
    expect(screen.queryByText(/Välkommen tillbaka/)).toBeNull();
  });
});

describe('the answers belong to the account that gave them (PD-027)', () => {
  it("starts a new account with no answers, also after another account's name on the phone", async () => {
    learnerAnswers.begin('haidar@exempel.se');
    learnerAnswers.set({ name: 'Haidar' });
    await signIn();
    await welcome();

    expect(screen.queryByTestId('learner-card-name', hidden)).toBeNull();
    expect(learnerAnswers.get()).toEqual({
      account: 'amina@exempel.se',
      name: '',
      picture: '',
      licence: '',
      level: '',
      test: '',
    });
    await press('Börja');
    expect(screen.getByLabelText('Förnamn eller smeknamn')).toHaveProp('value', '');
  });

  it('keeps the answers when an account that exists signs in', async () => {
    newAccount = false;
    learnerAnswers.begin('amina@exempel.se');
    learnerAnswers.set({ name: 'Amina' });
    await signIn('/sign-in', 'Välkommen tillbaka, Amina.');
    expect(await screen.findByTestId('settings', {}, { timeout: 3000 })).toBeOnTheScreen();
    expect(learnerAnswers.get()).toEqual({
      account: 'amina@exempel.se',
      name: 'Amina',
      picture: '',
      licence: '',
      level: '',
      test: '',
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
    await fireEvent.press(screen.getByTestId('why-leave'));
    expect(await screen.findByTestId('settings')).toBeOnTheScreen();
    expect(screen.queryByTestId('welcome-tour')).toBeNull();
  });
});
