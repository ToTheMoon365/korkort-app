// Hela vägen (S28) through the app's real layout and router (D-203, D-204):
// the access periods against the test day, what access opens, the guarantee,
// the ways through the sign-in, and the page of a learner with access. A fake
// fetch answers as the API does.
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { parseRelease } from '@teoriproffs/content-schema';
import type { SyncResponseBody } from '@teoriproffs/local-store';
import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { Linking } from 'react-native';

import * as config from '../account/config';
import * as releases from '../content/releases';
import { learnerAnswers } from '../newLearner/answers';
import * as wayRoad from '../purchase/wayRoad';
import { clearStoredChoices, deleteStore, secureItems, setDeviceLanguage } from '../test/device';

/** The app's folder of routes. Jest runs in the app's folder. */
const appDirectory = './app';
const apiUrl = 'https://api.teoriproffs.test';

const testPackageOnly = releases
  .bundledReleases()
  .map(parseRelease)
  .filter((release) => release.package.id === 'test');

/** What the fake API answers, and the routes that the app asked for. */
let api: {
  online: boolean;
  entitlements: SyncResponseBody['entitlements'];
  asked: string[];
};
let opened: string[];
let roads: jest.SpiedFunction<typeof wayRoad.roadEnd>;

beforeEach(() => {
  // Noon on the day of Elin's offer in the design, in the time of the device.
  jest.useFakeTimers({ now: new Date(2026, 11, 20, 12) });
  jest.spyOn(releases, 'bundledReleases').mockReturnValue(testPackageOnly);
  clearStoredChoices();
  deleteStore();
  learnerAnswers.reload();
  setDeviceLanguage('sv');
  jest.spyOn(config, 'apiUrl').mockReturnValue(apiUrl);
  api = { online: true, entitlements: [], asked: [] };
  opened = [];
  roads = jest.spyOn(wayRoad, 'roadEnd');
  jest.spyOn(Linking, 'openURL').mockImplementation((url: string) => {
    opened.push(url);
    return Promise.resolve();
  });
  globalThis.fetch = jest.fn((url: string) => {
    if (!api.online) return Promise.reject(new TypeError('Network request failed'));
    const route = url.replace(apiUrl, '');
    api.asked.push(route);
    const body: unknown =
      route === '/api/auth/sign-in/email-otp'
        ? { token: 'session-token', user: {} }
        : route === '/api/sync'
          ? {
              cursor: 0,
              confirmed: [],
              events: [],
              settings: null,
              entitlements: api.entitlements,
            }
          : {};
    return Promise.resolve({ status: 200, json: () => Promise.resolve(body) });
  }) as unknown as typeof fetch;
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

function signedIn(email = 'tester@example.org') {
  secureItems().set('session.token', 'session-token');
  secureItems().set('session.email', email);
}

async function press(name: string | RegExp) {
  await fireEvent.press(screen.getByRole('button', { name }));
}

/** Lets the given time pass on the device's clock and its timers. */
async function wait(ms: number) {
  await act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });
}

/** Opens the page of Hela vägen, for the test day of the learner, such as 2027-02-05. */
async function openOffer(test = '') {
  learnerAnswers.set({ test });
  await renderRouter(appDirectory, { initialUrl: '/purchase' });
  await wait(0);
}

/** Signs in with a code on the sign-in screen, as in access.test.tsx. */
async function signInWithCode() {
  await fireEvent.changeText(screen.getByLabelText('E-postadress'), 'tester@example.org');
  await fireEvent.press(screen.getByRole('checkbox', { name: /^Jag godkänner användarvillkoren/ }));
  await press('Skicka kod');
  await fireEvent.changeText(screen.getByLabelText('Koden från mejlet, sex siffror'), '123456');
  expect(await screen.findByText('Du är inloggad.')).toBeOnTheScreen();
  await wait(1000);
}

/** The access periods with their prices, and whether each is the chosen one. A price never breaks before its kr. */
function periods(): Record<string, boolean> {
  return Object.fromEntries(
    screen
      .getAllByRole('radio')
      .map((radio) => [
        String(radio.props.accessibilityLabel).replaceAll('\u00a0', ' '),
        (radio.props.accessibilityState as { checked: boolean }).checked,
      ]),
  );
}

async function choose(name: RegExp) {
  await fireEvent.press(screen.getByRole('radio', { name }));
}

/** What the row under the periods says about the chosen one. */
function lasts(): unknown {
  return screen.getByTestId('period-lasts').props.accessibilityLabel;
}

/** How much of the way to the test the road goes, from 0 to 1, as the head draws it. */
function roadGoes(): number | undefined {
  return roads.mock.lastCall?.[1];
}

describe('TC-APP-252 the access periods against the test day (SWR-APP-301, SWR-APP-302, SWR-APP-304)', () => {
  it('chooses and marks the period that lasts until the test, and says how long each lasts', async () => {
    await openOffer('2027-02-05');

    expect(periods()).toEqual({
      '1 månad, 199 kr': false,
      '3 månader, 349 kr, Passar dig': true,
      '12 månader, 599 kr': false,
    });
    expect(lasts()).toBe('Räcker till provet och 43 dagar till. Gäller till och med 20 mars 2027.');
    expect(roadGoes()).toBe(1);

    await choose(/^1 månad/);
    // A month of 31 days, of the 47 days to the test.
    expect(roadGoes()).toBeCloseTo(31 / 47);
    expect(lasts()).toBe('Tar slut 16 dagar före ditt prov. Gäller till och med 20 januari 2027.');
    expect(screen.getByTestId('period-too-short')).toBeOnTheScreen();
    await choose(/^12 månader/);
    expect(lasts()).toBe(
      'Räcker till provet och 318 dagar till. Gäller till och med 20 december 2027.',
    );
    expect(periods()['12 månader, 599 kr']).toBe(true);
  });

  it.each([
    ['in 9 days', '2026-12-29', '1 månad, 199 kr, Passar dig', 'Räcker till provet och 22 dagar'],
    ['in 200 days', '2027-07-08', '12 månader, 599 kr, Passar dig', 'Räcker till provet och 165'],
    ['today', '2026-12-20', '1 månad, 199 kr, Passar dig', 'Räcker till provet och 31 dagar'],
    ['without a day', '', '3 månader, 349 kr, Passar dig', 'Välj provdag, så ser du vad som'],
    ['that has passed', '2026-12-19', '3 månader, 349 kr, Passar dig', 'Välj provdag, så ser du'],
  ])('with a test %s', async (_, test, right, says) => {
    await openOffer(test);

    expect(periods()[right]).toBe(true);
    expect(String(lasts())).toContain(says);
    const asks = says.startsWith('Välj');
    expect(screen.queryByRole('button', { name: 'Välj provdag' }) !== null).toBe(asks);
  });

  it('says it in words of their own when it lasts to the day, a day more or a day less', async () => {
    await openOffer('2027-01-20');
    await choose(/^1 månad/);
    expect(String(lasts())).toMatch(/^Räcker precis till provet\. /);
    await act(() => {
      learnerAnswers.set({ test: '2027-01-19' });
    });
    expect(String(lasts())).toMatch(/^Räcker till provet och 1 dag till\. /);
    await act(() => {
      learnerAnswers.set({ test: '2027-01-21' });
    });
    expect(String(lasts())).toMatch(/^Tar slut dagen före ditt prov\. /);
  });

  it('lets the learner set, change and remove the test day at the flag, for the plan too (SWR-APP-305)', async () => {
    await openOffer();
    expect(periods()['3 månader, 349 kr, Passar dig']).toBe(true);

    await press('Välj provdag');
    await fireEvent.press(screen.getByTestId('calendar-2026-12-30'));
    expect(learnerAnswers.get().test).toBe('2026-12-30');
    await press('Klar');
    expect(periods()['1 månad, 199 kr, Passar dig']).toBe(true);
    expect(screen.getByRole('button', { name: 'Ditt prov, 30 december' })).toBeOnTheScreen();

    await press('Ditt prov, 30 december');
    await press('Ta bort provdagen');
    expect(learnerAnswers.get().test).toBe('');
    expect(screen.getByRole('button', { name: 'Välj provdag' })).toBeOnTheScreen();
    expect(periods()['3 månader, 349 kr, Passar dig']).toBe(true);
  });

  it('keeps what the learner chose when the test day changes', async () => {
    await openOffer('2027-02-05');
    await choose(/^12 månader/);
    await act(() => {
      learnerAnswers.set({ test: '2026-12-29' });
    });
    expect(periods()).toEqual({
      '1 månad, 199 kr, Passar dig': false,
      '3 månader, 349 kr': false,
      '12 månader, 599 kr': true,
    });
  });

  it('counts from the new day when the page stays open over midnight', async () => {
    await openOffer('2027-02-05');
    expect(String(lasts())).toContain('20 mars 2027');
    await wait(12 * 60 * 60 * 1000 + 1000);
    expect(lasts()).toBe('Räcker till provet och 44 dagar till. Gäller till och med 21 mars 2027.');
  });
});

describe('TC-APP-253 what access opens, and the guarantee (SWR-APP-306, SWR-APP-307)', () => {
  /** Each part with its number in the test package, as a screen reader hears it. */
  const opens = [
    'Teorikunskap, 9 moment. Läs eller lyssna på teorin.',
    'Vägmärken, 12 skyltar. Vad varje skylt betyder.',
    'Övning, 90 frågor. Förklaring till varje svar.',
    'Prov, 12 frågor. Precis som det riktiga.',
    'AI-coachen, 20 om dagen. Svarar när du undrar.',
  ];

  it('lists each part with its number in the release, and says nothing about the free version', async () => {
    await openOffer();

    expect(screen.getByRole('header', { name: 'Det här öppnas' })).toBeOnTheScreen();
    for (const row of opens) expect(screen.getByLabelText(row)).toBeOnTheScreen();
    expect(screen.queryByText(/^Gratis$/)).toBeNull();
    expect(screen.getByLabelText('Framsteg. Visar din chans att klara provet.')).toBeOnTheScreen();
  });

  it('shows no road signs in a package that has none', async () => {
    const [release] = testPackageOnly;
    if (release === undefined) throw new Error('The development build has no test package.');
    jest.spyOn(releases, 'bundledReleases').mockReturnValue([{ ...release, roadSigns: [] }]);
    await openOffer();

    expect(screen.queryByLabelText(/^Vägmärken, /)).toBeNull();
    expect(screen.getByLabelText(/^Teorikunskap, /)).toBeOnTheScreen();
  });

  it('says when the guarantee holds and what the learner does, in three steps', async () => {
    await openOffer();

    expect(screen.getByTestId('sure-card')).toHaveTextContent(
      /Då får du 60 dagar till, gratis\.\s*Det gäller tills du klarar det\./,
    );
    await press('Så fungerar garantin');
    for (const step of [
      '1. Appen säger provklar. Någon av de sista 7 dagarna före provet.',
      '2. Du laddar upp ditt resultat. En bild från Trafikverkets bokning räcker.',
      '3. Du får 60 dagar till. Direkt. Samma sak gäller vid nästa prov.',
    ]) {
      expect(screen.getByLabelText(step)).toBeOnTheScreen();
    }
    await press('Stäng');
    expect(screen.queryByTestId('guarantee-sheet')).toBeNull();
  });

  it('calls the way by the name of the learner, when it fits the title', async () => {
    await openOffer();
    const title = () => screen.getByTestId('way-words-title');
    expect(title()).toHaveTextContent('Din väg till godkänt');
    for (const [name, says] of [
      ['Elin', 'Elins väg till godkänt'],
      ['Lukas', 'Lukas väg till godkänt'],
      ['Max', 'Max väg till godkänt'],
      ['Alexandra-Maria', 'Din väg till godkänt'],
      ['محمد', 'Din väg till godkänt'],
    ] as const) {
      await act(() => {
        learnerAnswers.set({ name });
      });
      expect(title()).toHaveTextContent(says);
    }
  });
});

describe('TC-APP-254 from a lock through the offer to the sign-in and back (SWR-APP-308, SWR-APP-152)', () => {
  const already = 'Har du redan Hela vägen? Logga in';

  /** Opens the offer from the lock of Övning, and chooses 12 months there. */
  async function choosesTwelve() {
    await renderRouter(appDirectory, { initialUrl: '/practice' });
    await fireEvent.press(screen.getByTestId('practice-unlock'));
    await press('Se Hela vägen');
    expect(screen).toHavePathname('/purchase');
    await choose(/^12 månader/);
  }

  it('has the same access period chosen after the sign-in with the free version', async () => {
    await choosesTwelve();
    await press(already);
    expect(screen).toHavePathname('/sign-in');
    await signInWithCode();

    expect(screen).toHavePathname('/purchase');
    expect(periods()['12 månader, 599 kr']).toBe(true);
    expect(screen.queryByRole('button', { name: already })).toBeNull();
    await press('Tillbaka');
    expect(screen).toHavePathname('/practice');
  });

  it('comes to what the lock had stopped after the sign-in with access', async () => {
    api.entitlements = [{ package: 'test', endsOn: '2027-03-20' }];
    await choosesTwelve();
    await press(already);
    await signInWithCode();

    expect(screen).toHavePathname('/practice');
    expect(screen.queryByTestId('practice-unlock')).toBeNull();
  });

  it('shows the access of the learner when no lock led to the offer', async () => {
    api.entitlements = [{ package: 'test', endsOn: '2027-03-20' }];
    await openOffer();
    await press('Återställ köp');
    await signInWithCode();

    expect(screen).toHavePathname('/purchase');
    expect(screen.getByText(/^Allt är öppet till och med 20 mars 2027\./)).toBeOnTheScreen();
    expect(screen.queryAllByRole('radio')).toEqual([]);
  });

  it('leads back to the offer as it was when the learner does not sign in', async () => {
    await choosesTwelve();
    await press(already);
    await press('Tillbaka');

    expect(screen).toHavePathname('/purchase');
    expect(periods()['12 månader, 599 kr']).toBe(true);
  });
});

describe('TC-APP-255 a purchase that is not open yet (SWR-APP-309)', () => {
  it.each(['without an account', 'with the free version'])(
    'can be read and chosen in %s, and leads back to what is free',
    async (learner) => {
      if (learner === 'with the free version') signedIn();
      await renderRouter(appDirectory, { initialUrl: '/exam' });
      await wait(0);
      await fireEvent.press(screen.getByTestId('exam-unlock'));
      await press('Se Hela vägen');

      await choose(/^12 månader/);
      expect(screen.getByText('Köpet öppnar när Teoriproffs lanseras.')).toBeOnTheScreen();
      expect(screen.queryByRole('button', { name: /^Välj 12 månader|^Betala/ })).toBeNull();
      await press('Fortsätt med det som är gratis');
      expect(screen).toHavePathname('/exam');
      expect(opened).toEqual([]);
      expect(api.asked.filter((route) => /checkout|order|purchase/.test(route))).toEqual([]);
    },
  );

  it('looks for a purchase on the account, and says that there is none or no connection', async () => {
    signedIn();
    await openOffer();
    await press('Återställ köp');
    await wait(0);
    expect(screen.getByText('Vi hittar inget köp på ditt konto.')).toBeOnTheScreen();

    api.online = false;
    await press('Återställ köp');
    await wait(0);
    expect(screen.getByText('Ingen uppkoppling. Försök igen.')).toBeOnTheScreen();

    // Another phone has bought it since: the page opens by itself.
    api.online = true;
    api.entitlements = [{ package: 'test', endsOn: '2027-03-20' }];
    await press('Återställ köp');
    await wait(0);
    expect(screen.getByText(/^Allt är öppet till och med 20 mars 2027\./)).toBeOnTheScreen();
    expect(opened).toEqual([]);
  });

  it('shows a learner with access what is theirs and until when, and sells no more time', async () => {
    signedIn();
    api.entitlements = [{ package: 'test', endsOn: '2027-03-20' }];
    await openOffer('2027-02-05');

    expect(screen.getByRole('header', { name: 'Det här är ditt' })).toBeOnTheScreen();
    expect(
      screen.getByText(
        'Allt är öppet till och med 20 mars 2027.\nDet är 43 dagar efter ditt prov.',
      ),
    ).toBeOnTheScreen();
    expect(screen.queryAllByRole('radio')).toEqual([]);
    expect(screen.queryByTestId('action-bar')).toBeNull();

    for (const [test, says] of [
      ['2027-04-05', 'Det är 16 dagar före ditt prov.'],
      ['2027-03-20', 'Det är samma dag som ditt prov.'],
      ['', 'Välj provdag, så ser du om det räcker.'],
    ] as const) {
      await act(() => {
        learnerAnswers.set({ test });
      });
      expect(screen.getByText(new RegExp(says))).toBeOnTheScreen();
    }
  });

  it('closes at midnight after the last day, while the page is open', async () => {
    signedIn();
    api.entitlements = [{ package: 'test', endsOn: '2026-12-20' }];
    await openOffer();
    expect(screen.getByRole('header', { name: 'Det här är ditt' })).toBeOnTheScreen();
    api.online = false;
    await wait(12 * 60 * 60 * 1000 + 1000);
    expect(screen.getByRole('header', { name: 'Det här öppnas' })).toBeOnTheScreen();
  });
});
