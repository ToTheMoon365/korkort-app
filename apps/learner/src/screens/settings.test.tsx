// The settings (S24) with what holds now, through the app's real layout,
// router and local store, with the release of the test package and the test
// server of a development build. The way between Home and the settings is
// tested in overHome.test.tsx, the version of the app in updates.test.tsx and
// the tour in WelcomeTour.test.tsx.
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { parseRelease } from '@teoriproffs/content-schema';
import { recordAnswer, unconfirmedEvents } from '@teoriproffs/local-store';
import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import * as Speech from 'expo-speech';
import type { TestInstance } from 'test-renderer';

import * as config from '../account/config';
import { keepPurchase } from '../account/testPurchases';
import * as testServer from '../account/testServer';
import * as releases from '../content/releases';
import { learnerAnswers } from '../newLearner/answers';
import { openStore } from '../store/StoreProvider';
import {
  clearStoredChoices,
  deleteStore,
  grantAccess,
  lockAsTheApp,
  secureItems,
  setDeviceLanguage,
} from '../test/device';
import { takeExam } from '../test/exams';
import { choose, leaveSettings, openSettings, rowSays } from '../test/settings';

const appDirectory = './app';

const testPackageOnly = releases
  .bundledReleases()
  .map(parseRelease)
  .filter((release) => release.package.id === 'test');

const speak = jest.mocked(Speech.speak);
const stop = jest.mocked(Speech.stop);

beforeEach(() => {
  jest.useFakeTimers({ now: new Date('2026-12-25T12:00:00+01:00') });
  jest.spyOn(releases, 'bundledReleases').mockReturnValue(testPackageOnly);
  jest.spyOn(config, 'apiUrl').mockReturnValue(undefined);
  clearStoredChoices();
  deleteStore();
  setDeviceLanguage('sv');
  lockAsTheApp();
  speak.mockClear();
  stop.mockClear();
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

/** Lets the given time pass in short steps, because React runs its effects only when an act() ends. */
async function wait(ms: number) {
  for (let left = ms; left > 0; left -= 100) {
    await act(async () => {
      await jest.advanceTimersByTimeAsync(Math.min(100, left));
    });
  }
}

const elin = 'elin@exempel.se';

/** The title of the head, which speaks through the page under it. */
const head = () => screen.getByTestId('settings-name', { includeHiddenElements: true });

/** Signs in on this phone, as the app keeps it between two starts. */
function signedInAs(email: string) {
  secureItems().set('session.token', `test-session:${email}`);
  secureItems().set('session.email', email);
}

/** Takes the connection away: the test server, which is all that the app reaches, does not answer. */
function offline() {
  jest.spyOn(testServer, 'sharedTestServer').mockReturnValue({
    url: testServer.testServerUrl,
    fetch: () => Promise.reject(new TypeError('Network request failed')),
  });
}

async function start(url = '/settings') {
  await renderRouter(appDirectory, { initialUrl: url });
  await wait(1000);
}

async function restart(url = '/settings') {
  await screen.unmount();
  await start(url);
}

async function press(name: string | RegExp) {
  await fireEvent.press(screen.getByRole('button', { name }));
}
const pressOn = async (testID: string) => {
  await fireEvent.press(screen.getByTestId(testID));
};

/** The three ways to close a sheet: its button, the dimmed screen and the phone's Back. */
const ways = {
  Klar: async (button: string) => {
    await pressOn(button);
  },
  outside: async (_button: string, sheet: string) => {
    await fireEvent.press(screen.getByTestId(`${sheet}-scrim`, { includeHiddenElements: true }));
  },
  Back: async (_button: string, sheet: string) => {
    let modal: TestInstance | null = screen.getByTestId(sheet);
    while (modal !== null && modal.type !== 'Modal') modal = modal.parent;
    if (modal === null) throw new Error('The sheet has no window of its own.');
    await fireEvent(modal, 'requestClose');
  },
};

async function close(way: keyof typeof ways, sheet: string, button = `${sheet}-done`) {
  await ways[way](button, sheet);
  await wait(500);
  expect(screen.queryByTestId(sheet)).toBeNull();
}

describe('TC-APP-262 the settings with what holds now (SWR-APP-316, SWR-APP-317)', () => {
  /** Elin, who has answered the first questions and has Hela vägen. */
  async function asElin() {
    signedInAs(elin);
    offline();
    grantAccess('test', '2027-03-20');
    await start();
    await act(() => {
      learnerAnswers.set({ name: 'Elin', picture: 'bun', level: 'some', test: '2027-02-05' });
    });
  }
  const rows = () =>
    [
      'settings-whole-way',
      'settings-licence',
      'settings-level',
      'settings-test-day',
      'settings-language',
      'settings-secondary',
      'settings-speed',
      'settings-haptics',
      'settings-email',
    ].map(rowSays);

  it('says what holds on every row', async () => {
    await asElin();
    expect(rowSays('settings-card')).toBe('Elin, Ändra namn och bild');
    expect(rows()).toEqual([
      'Du har Hela vägen, Till och med 20 mars 2027',
      'Körkort, Bil, körkort B',
      'Nivå, Jag har pluggat en del',
      'Provdag, 5 februari, om 42 dagar',
      'Appens språk, Svenska',
      'Andra språk, Inget',
      'Uppläsning, Normal fart',
      'Vibrationer, När du svarar och sparar',
      `E-postadress, ${elin}`,
    ]);
    expect(screen.getByTestId('settings-haptics')).toBeChecked();
    expect(screen.getByTestId('settings-saved')).toHaveTextContent('Allt är sparat');
  });

  it.each(Object.keys(ways) as (keyof typeof ways)[])(
    'keeps every change at once and after a restart, without a connection, when the sheets close with %s',
    async (way) => {
      await asElin();

      await pressOn('settings-card');
      await fireEvent.changeText(screen.getByTestId('card-name'), 'Elina ');
      expect(rowSays('settings-card')).toBe('Elina, Ändra namn och bild');
      await pressOn('picture-beard');
      await close(way, 'card-sheet');

      await pressOn('settings-level');
      await pressOn('level-soon');
      expect(rowSays('settings-level')).toBe('Nivå, Jag gör provet snart');
      await close(way, 'level-sheet');

      await pressOn('settings-test-day');
      await pressOn('calendar-2027-02-12');
      expect(rowSays('settings-test-day')).toBe('Provdag, 12 februari, om 49 dagar');
      await close(way, 'test-day-sheet', 'test-day-done');

      await pressOn('settings-secondary');
      await pressOn('secondary-ar');
      await close(way, 'secondary-sheet');

      await pressOn('settings-speed');
      await pressOn('speed-1.5');
      await close(way, 'speed-sheet');

      await pressOn('settings-haptics');

      await pressOn('settings-language');
      await pressOn('language-en');
      await close(way, 'language-sheet');

      const changed = [
        'You have The whole way, Up to and including 20 March 2027',
        'Licence, Car, licence B',
        'Level, I take the test soon',
        'Test day, 12 February, in 49 days',
        'App language, English',
        'Second language, العربية',
        'Reading aloud, Fastest speed',
        'Vibration, When you answer and save',
        `Email address, ${elin}`,
      ];
      expect(rows()).toEqual(changed);
      expect(screen.getByTestId('settings-haptics')).not.toBeChecked();

      await restart();
      expect(rows()).toEqual(changed);
      expect(rowSays('settings-card')).toMatch(/^Elina, /);
      expect(learnerAnswers.get().picture).toBe('beard');
      expect(screen.getByTestId('settings-haptics')).not.toBeChecked();
    },
  );

  it('changes the rest of the app with the day, and takes the day away', async () => {
    await asElin();
    await restart('/');
    await wait(1000);
    expect(screen.getByText('42 dagar till provet')).toBeOnTheScreen();

    await restart();
    await pressOn('settings-test-day');
    await pressOn('test-day-remove');
    await wait(500);
    expect(rowSays('settings-test-day')).toBe('Provdag, Inget prov bokat än');

    await restart('/');
    await wait(1000);
    expect(screen.getByText('Inget prov bokat än')).toBeOnTheScreen();
  });

  it('says on the row how the test day stands to today', async () => {
    await asElin();
    for (const [test, says] of [
      ['2026-12-26', '26 december, om 1 dag'],
      ['2026-12-25', 'Idag, 25 december'],
      ['2026-12-24', 'Var 24 december'],
    ] as const) {
      await act(() => {
        learnerAnswers.set({ test });
      });
      expect(rowSays('settings-test-day')).toBe(`Provdag, ${says}`);
    }
  });
});

describe('TC-APP-284 the free version or Hela vägen in the first row (SWR-APP-348, SWR-APP-107)', () => {
  it.each([
    { left: 'three months', endsOn: '2027-03-20', says: 'Till och med 20 mars 2027' },
    { left: 'a week', endsOn: '2027-01-01', says: '7 dagar kvar, till och med 1 januari' },
    { left: 'six days', endsOn: '2026-12-31', says: '6 dagar kvar, till och med 31 dec' },
    { left: 'a day', endsOn: '2026-12-26', says: '1 dag kvar, till och med 26 december' },
    { left: 'only today', endsOn: '2026-12-25', says: 'Tar slut idag' },
  ])('says Hela vägen and its last day with $left left', async ({ endsOn, says }) => {
    signedInAs(elin);
    offline();
    grantAccess('test', endsOn);
    await start();
    expect(rowSays('settings-whole-way')).toBe(`Du har Hela vägen, ${says}`);
  });

  it.each([
    { who: 'an account that has bought nothing', email: elin },
    { who: 'nobody', email: undefined },
  ])('says that $who has the free version, and leads to what Hela vägen opens', async (learner) => {
    if (learner.email !== undefined) signedInAs(learner.email);
    await start();
    expect(rowSays('settings-whole-way')).toBe(
      'Du har gratisversionen, Se vad som ingår i Hela vägen',
    );
    await pressOn('settings-whole-way');
    expect(screen).toHavePathname('/purchase');
  });

  it('says that a purchase waits, and that the learner has Hela vägen once it is approved', async () => {
    signedInAs(elin);
    const now = Date.now();
    keepPurchase(elin, { packageId: 'test', months: 3, orderedAt: now, paidAt: now + 20_000 });
    await start();
    // The first sync takes a moment.
    await wait(1500);
    expect(rowSays('settings-whole-way')).toBe(
      'Du har gratisversionen, Köpet väntar på godkännande',
    );
    await wait(25_000);
    expect(rowSays('settings-whole-way')).toBe('Du har Hela vägen, Till och med 25 mars 2027');
    expect(rowSays('settings-purchases')).toBe('Köp och kvitton, 349 kr, 25 december 2026');
  });

  it('says on which day the access ended, before a sync and after it', async () => {
    signedInAs(elin);
    grantAccess('test', '2026-12-20');
    const reached = jest.spyOn(testServer, 'sharedTestServer').mockReturnValue({
      url: testServer.testServerUrl,
      fetch: () => Promise.reject(new TypeError('Network request failed')),
    });
    await start();
    const ended = 'Du har gratisversionen, Hela vägen tog slut 20 december';
    expect(rowSays('settings-whole-way')).toBe(ended);
    reached.mockRestore();
    await restart();
    expect(unconfirmedEvents(openStore())).toEqual([]);
    expect(rowSays('settings-whole-way')).toBe(ended);
    await pressOn('settings-whole-way');
    expect(screen).toHavePathname('/purchase');
  });
});

describe('TC-APP-264 the level "test soon" (SWR-APP-319)', () => {
  /** Elin with Hela vägen, or in the free version, who took an exam yesterday and has not gone through its mistakes. */
  async function asElin({ free = false }: { free?: boolean } = {}) {
    signedInAs(elin);
    offline();
    if (!free) grantAccess('test', '2027-03-20');
    await start('/');
    await act(() => {
      takeExam({ right: 4, at: Date.now() - 24 * 60 * 60 * 1000, free });
      learnerAnswers.set({ level: 'some', test: '2027-02-05' });
    });
    await restart('/');
    await wait(1000);
  }
  const next = () => screen.getByTestId('next-step-title');
  const why = () => screen.getByTestId('next-step-why');

  /** Changes the level in the settings, on the way from Home and back. */
  async function changeLevel(level: 'begun' | 'some' | 'soon') {
    await openSettings();
    await choose('settings-level', `level-${level}`);
    await leaveSettings();
  }

  it('makes a whole exam the next step until the learner has submitted one', async () => {
    await asElin();
    expect(next()).toHaveTextContent('Felen från provet igår');

    await changeLevel('soon');
    expect(next()).toHaveTextContent('Ett helt prov');
    expect(why()).toHaveTextContent('Provet är snart. Se var du står.');

    // It stays through a restart, and another level takes it back.
    await restart('/');
    await wait(1000);
    expect(next()).toHaveTextContent('Ett helt prov');
    await changeLevel('some');
    expect(next()).toHaveTextContent('Felen från provet igår');
    await changeLevel('soon');
    expect(next()).toHaveTextContent('Ett helt prov');

    await act(() => {
      takeExam({ right: 5, at: Date.now() });
    });
    await restart('/');
    await wait(1000);
    expect(next()).toHaveTextContent('Felen från provet idag');
    expect(why()).toHaveTextContent(/från dagens prov\.$/u);
  }, 20_000);

  it('keeps the warm-up on the test day', async () => {
    await asElin();
    await act(() => {
      learnerAnswers.set({ test: '2026-12-25' });
    });
    await changeLevel('soon');
    expect(next()).toHaveTextContent('Uppvärmning');
  });

  it('gives no second exam in the free version, and says so where the level is chosen', async () => {
    await asElin({ free: true });
    const before = String(next().props.children);
    await openSettings();
    await pressOn('settings-level');
    expect(screen.getByTestId('level-soon')).toHaveProp(
      'accessibilityLabel',
      expect.stringContaining('Varje moment börjar med frågor.'),
    );
    await pressOn('level-soon');
    await close('Klar', 'level-sheet');
    await leaveSettings();
    expect(next()).toHaveTextContent(before);
  });
});

describe('TC-APP-263 the settings without an account (SWR-APP-318)', () => {
  /** Signs in from the head of the settings, and gives the right code. */
  async function signInFromHere() {
    await pressOn('settings-sign-in');
    expect(screen).toHavePathname('/sign-in');
    await fireEvent.changeText(screen.getByTestId('sign-in-email'), elin);
    await pressOn('accept-terms');
    await pressOn('send-code');
    await wait(1000);
    await fireEvent.changeText(screen.getByTestId('sign-in-code'), testServer.testCodes.right);
    await wait(3500);
  }

  /** Nobody's page: the way in, and neither the card nor what belongs to an account. */
  function isNobodys() {
    expect(screen).toHavePathname('/settings');
    expect(rowSays('settings-sign-in')).toBe('Logga in');
    expect(head()).toHaveTextContent('Spara det du gör');
    for (const id of ['settings-card', 'settings-study', 'settings-account']) {
      expect(screen.queryByTestId(id)).toBeNull();
    }
    for (const id of ['settings-way', 'settings-sound', 'settings-app']) {
      expect(screen.getByTestId(id)).toBeOnTheScreen();
    }
  }

  it('offers the sign-in, comes back to the settings after it, and stays there after the sign-out', async () => {
    await start();
    isNobodys();

    // A new account gets the first questions before it comes back.
    await signInFromHere();
    expect(screen.getByRole('header', { name: 'Kul att ha dig här.' })).toBeOnTheScreen();
    await press('Svara senare');
    await pressOn('why-leave');
    await wait(1500);
    expect(screen).toHavePathname('/settings');
    expect(head()).toHaveTextContent('Ditt kort');
    expect(rowSays('settings-email')).toBe(`E-postadress, ${elin}`);
    expect(rowSays('settings-level')).toBe('Nivå, Jag har precis börjat');
    await pressOn('settings-card');
    await fireEvent.changeText(screen.getByTestId('card-name'), 'Elin');
    await close('Klar', 'card-sheet');
    await pressOn('settings-level');
    await pressOn('level-some');
    await close('Klar', 'level-sheet');

    await pressOn('settings-sign-out');
    await pressOn('sign-out-confirm');
    await wait(500);
    isNobodys();

    // An account that the server knows finds its card and its answers again.
    await signInFromHere();
    expect(screen).toHavePathname('/settings');
    expect(head()).toHaveTextContent('Elin');
    expect(rowSays('settings-level')).toBe('Nivå, Jag har pluggat en del');
  });
});

describe('TC-APP-267 the sign-out (SWR-APP-323, SWR-APP-324)', () => {
  it('asks first, and says that everything stays with the account', async () => {
    signedInAs(elin);
    await start();
    expect(screen.getByTestId('settings-saved')).toHaveTextContent('Allt är sparat');

    await pressOn('settings-sign-out');
    expect(screen.getByRole('header', { name: 'Vill du logga ut?' })).toBeOnTheScreen();
    expect(screen.getByText('Allt du har gjort finns kvar på ditt konto.')).toBeOnTheScreen();
    expect(screen.queryByTestId('sign-out-waiting')).toBeNull();
    await close('Klar', 'sign-out-sheet', 'sign-out-cancel');
    expect(rowSays('settings-email')).toBe(`E-postadress, ${elin}`);
    expect(secureItems().has('session.token')).toBe(true);

    await pressOn('settings-sign-out');
    await pressOn('sign-out-confirm');
    await wait(1000);
    expect(secureItems().has('session.token')).toBe(false);
    expect(screen.queryByTestId('settings-account')).toBeNull();
  });

  it('says how many answers wait for a connection, and signs out at once without one', async () => {
    signedInAs(elin);
    offline();
    await start();
    for (let answer = 0; answer < 12; answer += 1) {
      recordAnswer(
        openStore(),
        { package: 'test', questionId: 'test-q-1-01', answer: 'a', sessionId: 'session' },
        { now: Date.now(), random: new Uint8Array(10).fill(answer) },
      );
    }
    await restart();
    expect(screen.getByTestId('settings-saved')).toHaveTextContent('12 svar väntar');

    await pressOn('settings-sign-out');
    expect(screen.getByTestId('sign-out-waiting')).toHaveTextContent(
      '12 svar skickas när du loggar in här.',
    );
    await pressOn('sign-out-confirm');
    // The question goes out, and then the account, whatever the server does.
    await wait(400);
    expect(rowSays('settings-sign-in')).toBe('Logga in');
    expect(unconfirmedEvents(openStore())).toHaveLength(12);
  });
});

describe('TC-APP-268 the speed that is heard (SWR-APP-325, SWR-APP-067)', () => {
  const sentences = {
    sv: { voice: 'sv-SE', sentence: 'Håll alltid ett säkert avstånd.' },
    en: { voice: 'en-GB', sentence: 'Always keep a safe distance.' },
  } as const;

  it.each(['sv', 'en'] as const)('reads the sentence at each speed in %s', async (language) => {
    setDeviceLanguage(language);
    await start();
    await pressOn('settings-speed');
    expect(screen.getByTestId('speed-sentence')).toHaveTextContent(sentences[language].sentence);
    expect(speak).not.toHaveBeenCalled();

    for (const speed of [0.75, 1.25, 1.5, 1]) {
      speak.mockClear();
      stop.mockClear();
      await pressOn(`speed-${String(speed)}`);
      await wait(100);
      // A new choice stops the one before.
      expect(stop).toHaveBeenCalled();
      expect(speak).toHaveBeenCalledTimes(1);
      expect(speak.mock.calls[0]?.[0]).toBe(sentences[language].sentence);
      expect(speak.mock.calls[0]?.[1]).toMatchObject({ rate: speed });
    }

    stop.mockClear();
    await pressOn('speed-sheet-done');
    expect(stop).toHaveBeenCalled();
  });

  it('says nothing after the sheet has closed while the phone looked for its voice', async () => {
    await start();
    await pressOn('settings-speed');
    await act(() => {
      void fireEvent.press(screen.getByTestId('speed-1.5'));
      void fireEvent.press(screen.getByTestId('speed-sheet-done'));
    });
    await wait(500);
    expect(speak).not.toHaveBeenCalled();
    expect(rowSays('settings-speed')).toBe('Uppläsning, Snabbaste farten');
  });

  it('says how to get a voice when the phone has none for the language', async () => {
    setDeviceLanguage('ar', 'rtl');
    await start();
    await pressOn('settings-speed');
    await pressOn('speed-1.25');
    await wait(100);
    expect(speak).not.toHaveBeenCalled();
    expect(screen.getByTestId('speed-sentence')).not.toHaveTextContent('');
  });
});
