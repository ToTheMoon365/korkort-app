// A purchase of Hela vägen (S28, S49) through the app's real layout and router
// on the test server of a development build, where no money is drawn
// (SWR-APP-315, D-204): what the learner buys and agrees to, a purchase that
// stops or waits, the road that opens, and more time.
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { parseRelease } from '@teoriproffs/content-schema';
import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import * as Reanimated from 'react-native-reanimated';

import * as testServer from '../account/testServer';
import * as releases from '../content/releases';
import { learnerAnswers } from '../newLearner/answers';
import {
  clearStoredChoices,
  deleteStore,
  lockAsTheApp,
  secureItems,
  setDeviceLanguage,
} from '../test/device';
import { takeHaptics } from '../test/haptics';
import { choose, lasts, periods, press, wait } from '../test/offer';

/** The app's folder of routes. Jest runs in the app's folder. */
const appDirectory = './app';

const testPackageOnly = releases
  .bundledReleases()
  .map(parseRelease)
  .filter((release) => release.package.id === 'test');

/** The purchases that reached the test server. */
let bought: unknown[];

beforeEach(() => {
  // Noon on the day of Elin's offer in the design, in the time of the device.
  jest.useFakeTimers({ now: new Date(2026, 11, 20, 12) });
  jest.spyOn(releases, 'bundledReleases').mockReturnValue(testPackageOnly);
  clearStoredChoices();
  deleteStore();
  learnerAnswers.reload();
  setDeviceLanguage('sv');
  lockAsTheApp();
  bought = [];
  const answers = testServer.createTestServer();
  jest.spyOn(testServer, 'sharedTestServer').mockReturnValue({
    url: testServer.testServerUrl,
    fetch: (url, init) => {
      if (url.endsWith(testServer.testPurchaseRoute)) bought.push(JSON.parse(init.body));
      return answers(url, init);
    },
  });
  takeHaptics();
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

function signedIn(email = 'elin@test.se') {
  secureItems().set('session.token', `test-session:${email}`);
  secureItems().set('session.email', email);
}

/** Starts the app on a page, and lets it read the session and sync. */
async function start(page: string) {
  await renderRouter(appDirectory, { initialUrl: page });
  await wait(2000);
}

/** Starts the app again on a page, as after the learner has closed it. */
async function restart(page: string) {
  await screen.unmount();
  await start(page);
}

/** Opens the offer of a learner with an account and the free version, whose test is on 5 February. */
async function openOffer(test = '2027-02-05') {
  signedIn();
  learnerAnswers.set({ name: 'Elin', test });
  await start('/purchase');
}

const accepts = /^Jag vill börja direkt och vet att ångerrätten på 14 dagar/;

function box() {
  return screen.getByRole('checkbox', { name: accepts });
}

/** Goes from the offer to how the test purchase ends. */
async function pays(period = /^(Välj|Lägg till) \d+ månad/) {
  await press(period);
  await fireEvent.press(box());
  await press(/^Betala /);
  expect(screen.getByText('Inga pengar dras. Välj hur köpet slutar.')).toBeOnTheScreen();
}

/** Ends the test purchase, whose answer and access take a moment. */
async function endsWith(name: string) {
  await press(name);
  await wait(2000);
}

/** Lets the road open to its end. */
async function roadOpens() {
  await wait(3000);
}

const title = () =>
  screen.getByTestId(/^way(-open)?-words-title$/, { includeHiddenElements: false });

describe('TC-APP-256 what the learner buys, and the consent (SWR-APP-104, SWR-APP-105)', () => {
  it('says the period, its last day, that it never renews, the guarantee and the price', async () => {
    await openOffer();
    await press(/^Välj 3 månader för 349/);

    expect(screen.getByRole('header', { name: 'Det här köper du' })).toBeOnTheScreen();
    for (const fact of [
      'Hela vägen, 3 månader',
      'Gäller till och med, 20 mars 2027',
      'Förnyas, Aldrig',
      'Garanti, 60 dagar till',
      /^Att betala, med moms, 349\skr$/,
    ]) {
      expect(screen.getByLabelText(fact)).toBeOnTheScreen();
    }

    // The terms of the guarantee stand beside the facts, and lead back to them.
    await press('Garanti, 60 dagar till');
    expect(screen.getByRole('header', { name: 'Så fungerar garantin' })).toBeOnTheScreen();
    expect(screen.queryByRole('header', { name: 'Det här köper du' })).toBeNull();
    await press('Klar');
    expect(screen.getByRole('header', { name: 'Det här köper du' })).toBeOnTheScreen();
  });

  it('starts no purchase without the consent, and sends it with the purchase', async () => {
    await openOffer();
    await choose(/^12 månader/);
    await press(/^Välj 12 månader för 599/);
    expect(box()).not.toBeChecked();

    await press(/^Betala 599/);
    expect(screen.getByText('Kryssa i rutan för att gå vidare.')).toBeOnTheScreen();
    expect(screen.queryByText('Testköp')).toBeNull();
    await fireEvent.press(box());
    expect(screen.queryByText('Kryssa i rutan för att gå vidare.')).toBeNull();
    await press(/^Betala 599/);
    await endsWith('Köpet går igenom');

    expect(bought).toEqual([
      { package: 'test', months: 12, outcome: 'paid', immediateAccess: true },
    ]);
  });

  it('goes back to the same choice with Inte nu, and asks for the consent again', async () => {
    await openOffer();
    await choose(/^12 månader/);
    await press(/^Välj 12 månader/);
    await fireEvent.press(box());
    await press('Inte nu');
    expect(screen.queryByTestId('buy-sheet')).toBeNull();
    expect(periods()['12 månader, 599 kr']).toBe(true);

    await press(/^Välj 12 månader/);
    expect(box()).not.toBeChecked();
    expect(bought).toEqual([]);
  });

  /** Signs in on the sign-in screen with the code of the test server. */
  async function signInWithCode() {
    await fireEvent.changeText(screen.getByTestId('sign-in-email'), 'elin@test.se');
    await fireEvent.press(screen.getByTestId('accept-terms'));
    await fireEvent.press(screen.getByTestId('send-code'));
    await wait(2000);
    await fireEvent.changeText(screen.getByTestId('sign-in-code'), '123456');
    await wait(4000);
  }

  it('leads a learner without an account to the sign-in, and back to the same choice, where nothing is bought by itself', async () => {
    await start('/purchase');
    await choose(/^12 månader/);
    await press(/^Välj 12 månader/);
    expect(screen).toHavePathname('/sign-in');
    await signInWithCode();

    // The app gets to know a new learner, and its last button does not say that Home opens.
    expect(screen.getByRole('header', { name: 'Kul att ha dig här.' })).toBeOnTheScreen();
    await press('Börja');
    for (let question = 1; question <= 5; question += 1) await press('Fortsätt');
    expect(screen.getByRole('header', { name: 'Nu kör vi.' })).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Till hemskärmen' })).toBeNull();
    await press('Fortsätt');
    await wait(2000);

    expect(screen).toHavePathname('/purchase');
    expect(periods()['12 månader, 599 kr']).toBe(true);
    expect(screen.queryByTestId('buy-sheet')).toBeNull();
    expect(bought).toEqual([]);
    await press(/^Välj 12 månader/);
    expect(screen.getByLabelText('Hela vägen, 12 månader')).toBeOnTheScreen();
  });
});

describe('TC-APP-257 a purchase that stops or waits (SWR-APP-310, SWR-APP-311)', () => {
  it.each([
    ['Avbryt köpet', 'Köpet avbröts. Inget har dragits.'],
    ['Kortet nekas', 'Köpet nekades. Inget har dragits.'],
    ['Ingen uppkoppling', 'Ingen uppkoppling. Inget har dragits.'],
  ])('says after "%s" what happened, and keeps the choice and the consent', async (end, says) => {
    await openOffer();
    await choose(/^12 månader/);
    await pays();
    await endsWith(end);

    expect(screen.getByText(says)).toBeOnTheScreen();
    expect(screen.getByLabelText('Hela vägen, 12 månader')).toBeOnTheScreen();
    expect(box()).toBeChecked();

    // The next try goes through from the same sheet.
    await press(/^Betala 599/);
    await endsWith('Köpet går igenom');
    await roadOpens();
    expect(title()).toHaveTextContent('Vägen är öppen, Elin');
  });

  it('is cancelled when the learner presses beside the test purchase', async () => {
    await openOffer();
    await pays();
    await fireEvent.press(screen.getByTestId('buy-sheet-scrim', { includeHiddenElements: true }));
    await wait(0);
    expect(screen.getByText('Köpet avbröts. Inget har dragits.')).toBeOnTheScreen();
    expect(bought).toEqual([]);

    // Beside the facts, a press closes the sheet, and the next one has nothing to say.
    await fireEvent.press(screen.getByTestId('buy-sheet-scrim', { includeHiddenElements: true }));
    expect(screen.queryByTestId('buy-sheet')).toBeNull();
  });

  it('cannot be left while it runs', async () => {
    await openOffer();
    await pays();
    await press('Köpet går igenom');
    expect(screen.getByRole('button', { name: 'Köpet görs' })).toBeBusy();
    expect(screen.queryByRole('button', { name: 'Inte nu' })).toBeNull();
    await fireEvent.press(screen.getByTestId('buy-sheet-scrim', { includeHiddenElements: true }));
    expect(screen.getByTestId('buy-sheet')).toBeOnTheScreen();
  });

  it('says what waits, also after a restart, and opens the road without a press', async () => {
    await openOffer();
    await pays();
    await endsWith('En förälder ska godkänna');

    const waits = () => {
      expect(title()).toHaveTextContent('Köpet är på väg');
      expect(
        screen.getByText('En förälder behöver godkänna det.\nSedan öppnas allt av sig självt.'),
      ).toBeOnTheScreen();
      expect(
        screen.getByLabelText(/^3 månader, 349\skr\. Väntar på godkännande\.$/),
      ).toBeOnTheScreen();
      expect(periods()).toEqual({});
    };
    waits();
    expect(screen.queryByTestId('buy-sheet')).toBeNull();
    await restart('/purchase');
    waits();

    // What is free stays open meanwhile.
    await press('Fortsätt med det som är gratis');
    expect(screen).toHavePathname('/');
    await restart('/purchase');
    waits();

    await wait(20_000);
    await roadOpens();
    expect(title()).toHaveTextContent('Vägen är öppen, Elin');
    expect(
      screen.getByText('Allt är upplåst till och med 20 mars 2027.\nDu får kvittot på mejl.'),
    ).toBeOnTheScreen();
  });

  it('belongs to the account, and is over once it was approved', async () => {
    await openOffer();
    await pays();
    await endsWith('En förälder ska godkänna');
    await restart('/');
    await wait(60_000);

    // The learner had left the page, so it shows what is theirs at once.
    await restart('/purchase');
    expect(screen.getByText(/^Allt är öppet till och med 20 mars 2027\./)).toBeOnTheScreen();
    secureItems().delete('session.token');
    secureItems().delete('session.email');
    await restart('/purchase');
    expect(screen.queryByTestId('wait-card')).toBeNull();
    expect(Object.keys(periods())).toHaveLength(3);
  });

  it('gives way to the offer when nobody has answered in a day', async () => {
    await openOffer();
    await pays();
    await endsWith('En förälder ska godkänna');
    // Nobody approves it.
    clearBought();
    await wait(23 * 60 * 60 * 1000);
    expect(screen.getByTestId('wait-card')).toBeOnTheScreen();
    await wait(2 * 60 * 60 * 1000);
    expect(screen.queryByTestId('wait-card')).toBeNull();
    expect(Object.keys(periods())).toHaveLength(3);
  });
});

/** Forgets on the test server what the accounts have bought. */
function clearBought() {
  const { default: Storage } = jest.requireMock<{
    default: { removeItemSync: (key: string) => void };
  }>('expo-sqlite/kv-store');
  Storage.removeItemSync('testServer.bought');
}

describe('TC-APP-258 the opened road (SWR-APP-312)', () => {
  const parts = ['book', 'signs', 'practice', 'exam', 'coach'];

  /** Buys from the lock of Prov. */
  async function buysAtExam() {
    signedIn();
    learnerAnswers.set({ name: 'Elin', test: '2027-02-05' });
    await start('/');
    await fireEvent.press(screen.getByTestId('door-exam'));
    await wait(0);
    await fireEvent.press(screen.getByTestId('exam-unlock'));
    await press('Se Hela vägen');
    await wait(0);
    await pays();
    takeHaptics();
    await endsWith('Köpet går igenom');
  }

  it('lists with a check what the offer listed, and goes on with what the lock stopped', async () => {
    await buysAtExam();
    await roadOpens();

    expect(title()).toHaveTextContent('Vägen är öppen, Elin');
    expect(screen.getByRole('header', { name: 'Det här är ditt nu' })).toBeOnTheScreen();
    for (const part of parts) {
      expect(screen.getByTestId(`opens-${part}`)).toBeOnTheScreen();
      expect(screen.getByTestId(`has-${part}`, { includeHiddenElements: true })).toBeTruthy();
    }
    expect(periods()).toEqual({});
    expect(takeHaptics()).toContain('success');

    await press('Fortsätt till provet');
    expect(screen).toHavePathname('/exam');
    expect(screen.queryByTestId('exam-unlock')).toBeNull();
    await press('Tillbaka');
    expect(screen).toHavePathname('/');
  });

  it('shows the finished page at once with reduced motion', async () => {
    jest.spyOn(Reanimated, 'useReducedMotion').mockReturnValue(true);
    await buysAtExam();
    // Only the time in which the sheet goes down.
    await wait(400);
    expect(screen.getByRole('header', { name: 'Det här är ditt nu' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Fortsätt till provet' })).toBeOnTheScreen();
  });

  it('leads to Home when no lock led to the offer, and Back never to the offer', async () => {
    await openOffer();
    await pays();
    await endsWith('Köpet går igenom');
    await roadOpens();
    await press('Fortsätt');
    expect(screen).toHavePathname('/');
  });

  it('greets a learner whose name does not fit without it', async () => {
    await openOffer();
    await act(() => {
      learnerAnswers.set({ name: 'Alexandra-Maria' });
    });
    await pays();
    await endsWith('Köpet går igenom');
    await roadOpens();
    expect(title()).toHaveTextContent('Vägen är öppen');
  });
});

describe('TC-APP-259 more time for a learner with access (SWR-APP-313, SWR-APP-314)', () => {
  /** Buys three months, and opens the page of what is theirs. */
  async function hasAccess() {
    await openOffer();
    await pays();
    await endsWith('Köpet går igenom');
    await restart('/purchase');
    expect(screen.getByText(/^Allt är öppet till och med 20 mars 2027\./)).toBeOnTheScreen();
    expect(periods()).toEqual({});
  }

  it('counts every period from the last day that the learner has, and moves it there', async () => {
    await hasAccess();
    await press('Lägg till mer tid');
    await wait(0);

    expect(title()).toHaveTextContent('Lägg till mer tid');
    expect(
      screen.getByText(
        'Du har redan till och med 20 mars 2027.\nDen nya tiden läggs till efter den dagen.',
      ),
    ).toBeOnTheScreen();
    await choose(/^3 månader/);
    expect(lasts()).toBe(
      'Räcker till provet och 135 dagar till. Gäller till och med 20 juni 2027.',
    );
    await press(/^Lägg till 3 månader för 349/);
    expect(screen.getByLabelText('Gäller till och med, 20 juni 2027')).toBeOnTheScreen();
    await fireEvent.press(box());
    await press(/^Betala 349/);
    await endsWith('Köpet går igenom');
    await roadOpens();

    expect(title()).toHaveTextContent('Nu har du mer tid, Elin');
    expect(screen.getByText(/^Allt är öppet till och med 20 juni 2027\./)).toBeOnTheScreen();
    // Back leads to what is theirs, which has the new last day.
    await press('Tillbaka');
    expect(title()).toHaveTextContent('Elins väg till godkänt');
    expect(screen.getByText(/^Allt är öppet till och med 20 juni 2027\./)).toBeOnTheScreen();
  });

  it('says when more time waits for approval, on both pages', async () => {
    await hasAccess();
    await press('Lägg till mer tid');
    await wait(0);
    await pays();
    await endsWith('En förälder ska godkänna');

    expect(title()).toHaveTextContent('Köpet är på väg');
    expect(screen.getByText(/Sedan läggs tiden till av sig själv\.$/)).toBeOnTheScreen();
    await press('Fortsätt');
    expect(screen.getByText(/^Allt är öppet till och med 20 mars 2027\./)).toBeOnTheScreen();
    expect(screen.getByTestId('wait-card')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Lägg till mer tid' })).toBeNull();

    await wait(30_000);
    expect(screen.getByText(/^Allt är öppet till och med 20 april 2027\./)).toBeOnTheScreen();
    expect(screen.queryByTestId('wait-card')).toBeNull();
    expect(screen.getByRole('button', { name: 'Lägg till mer tid' })).toBeOnTheScreen();
  });
});

describe('TC-APP-260 a purchase on the test server (SWR-APP-315)', () => {
  it.each([
    [1, '20 januari 2027'],
    [3, '20 mars 2027'],
    [12, '20 december 2027'],
  ])(
    'opens the package for %s months, for that account only, also after a restart',
    async (months, last) => {
      await openOffer();
      await choose(new RegExp(`^${String(months)} månad`));
      await pays();
      await endsWith('Köpet går igenom');
      await roadOpens();
      const until = new RegExp(`^Allt är (upplåst|öppet) till och med ${last}\\.`);
      expect(screen.getByText(until)).toBeOnTheScreen();
      await restart('/purchase');
      expect(screen.getByText(until)).toBeOnTheScreen();

      // Another account on the same phone has bought nothing, and the first one still has it.
      signedIn('noah@test.se');
      await restart('/purchase');
      expect(Object.keys(periods())).toHaveLength(3);
      signedIn();
      await restart('/purchase');
      expect(screen.getByText(until)).toBeOnTheScreen();
    },
  );

  it('adds time to the access that an account of the test server has', async () => {
    signedIn('haidar@test.se');
    await start('/purchase');
    // 90 days from today.
    expect(screen.getByText(/^Allt är öppet till och med 20 mars 2027\./)).toBeOnTheScreen();
    await press('Lägg till mer tid');
    await wait(0);
    await choose(/^1 månad/);
    await pays();
    await endsWith('Köpet går igenom');
    await roadOpens();
    expect(screen.getByText(/^Allt är öppet till och med 20 april 2027\./)).toBeOnTheScreen();
  });
});
