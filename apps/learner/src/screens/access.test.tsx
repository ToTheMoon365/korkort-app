// Access to the package through the app's real layout, routes and local
// store (SWR-APP-001, SWR-APP-100), the free tier without access
// (SWR-APP-095, SWR-APP-096, SWR-APP-097), and the locks, which say in a
// popup why something is locked (SWR-APP-262) and lead to the sign-in and
// back, or from the sign-in to the free tier (SWR-APP-152, SWR-APP-153). A
// fake API signs in with a code and answers the sync with
// the account's entitlements, as `POST /api/sync` does
// (services/api/test/sync.test.ts).
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { parseRelease, type ContentRelease, type FreeTier } from '@teoriproffs/content-schema';
import {
  ongoingExam,
  publishedQuestions,
  unconfirmedEvents,
  type SyncRequestBody,
  type SyncResponseBody,
} from '@teoriproffs/local-store';
import { within } from '@testing-library/react-native';
import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';

import * as config from '../account/config';
import * as releases from '../content/releases';
import { openStore } from '../store/StoreProvider';
import { storeOf } from '../store/stores';
import {
  clearStoredChoices,
  deleteStore,
  grantAccess,
  lockAsTheApp,
  secureItems,
  setDeviceLanguage,
} from '../test/device';

/** The app's folder of routes. Jest runs in the app's folder. */
const appDirectory = './app';
const apiUrl = 'https://api.teoriproffs.test';

function testPackageRelease(): ContentRelease {
  const release = releases
    .bundledReleases()
    .map(parseRelease)
    .find((candidate) => candidate.package.id === 'test');
  if (release === undefined) throw new Error('The development build has no test package.');
  return release;
}

const testRelease = testPackageRelease();

function freeTierOfTestPackage(): FreeTier {
  const { freeTier } = testRelease.package;
  if (freeTier === undefined) throw new Error('The test package has no free tier.');
  return freeTier;
}

/** 5 practice questions and an exam of 10 questions in 7 minutes, or 11 or 13. */
const freeTier = freeTierOfTestPackage();

/** The test package's release without its free tier, so that nothing in it is open without access. */
function withoutFreeTier(release: ContentRelease): ContentRelease {
  const definition = { ...release.package };
  delete definition.freeTier;
  return { ...release, package: definition };
}

const signInNotice =
  'Logga in med din e-postadress för att öva. Piloten är öppen för inbjudna testare.';
const noAccess = 'Ditt konto har ingen åtkomst till övningarna just nu.';

/** The name that screen readers give a function that needs an account, which is free (SWR-APP-096). */
function locked(name: string): string {
  return `${name}. Låst, kräver ett konto.`;
}

/** What the popup of a lock says: its title, its sentence, and what the two versions hold (C52). */
function expectLock(title: string, text: string, versions: readonly string[] = []) {
  expect(screen.getByRole('header', { name: title })).toBeOnTheScreen();
  expect(screen.getByTestId('lock-text')).toHaveTextContent(text);
  for (const version of versions) expect(screen.getByLabelText(version)).toBeOnTheScreen();
}

/**
 * What the fake API answers: whether it can be reached, and the entitlements
 * of the account. It keeps the sync requests that it took.
 */
let api: {
  online: boolean;
  entitlements: SyncResponseBody['entitlements'];
  syncs: SyncRequestBody[];
};

beforeEach(() => {
  jest.useFakeTimers({ now: new Date('2027-03-10T12:00:00Z') });
  jest.spyOn(releases, 'bundledReleases').mockReturnValue([withoutFreeTier(testRelease)]);
  clearStoredChoices();
  deleteStore();
  setDeviceLanguage('sv');
  jest.spyOn(config, 'apiUrl').mockReturnValue(apiUrl);
  api = { online: true, entitlements: [], syncs: [] };
  globalThis.fetch = jest.fn((url: string, init?: { body?: string }) => {
    if (!api.online) return Promise.reject(new TypeError('Network request failed'));
    const route = url.replace(apiUrl, '');
    if (route === '/api/sync' && init?.body !== undefined) {
      api.syncs.push(JSON.parse(init.body) as SyncRequestBody);
    }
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

/** Signs in with a code on the sign-in screen: the sixth digit signs in, and the app goes on a second later (WP-058). */
async function signInWithCode() {
  await fireEvent.changeText(screen.getByLabelText('E-postadress'), 'tester@example.org');
  await fireEvent.press(screen.getByRole('checkbox', { name: /^Jag godkänner användarvillkoren/ }));
  await press('Skicka kod');
  await fireEvent.changeText(screen.getByLabelText('Koden från mejlet, sex siffror'), '123456');
  expect(await screen.findByText('Du är inloggad.')).toBeOnTheScreen();
  await wait(1000);
}

/** Signs in with a code from the button on the screen, which leads back to where it stood. */
async function signInThroughTheApp() {
  await press('Logga in');
  await signInWithCode();
  await wait(0);
}

/** Lets a popup that comes by itself show, and its first moment pass, in which it takes no tap. */
async function untilPopup() {
  for (let quarter = 0; quarter < 6; quarter += 1) await wait(250);
}

/** Whether the start screen offers the study of the package. */
function offersStudy(): boolean {
  const study = [/^Övning, /, /^Prov, /, /^Vägmärken, /].map((name) =>
    screen.queryByRole('button', { name }),
  );
  if (study.every((button) => button !== null)) return true;
  if (study.every((button) => button === null)) return false;
  throw new Error('The start screen offers only part of the study.');
}

describe('access to the package (SWR-APP-001, SWR-APP-100)', () => {
  it('opens no more in a build without the address of the API than without an account (D-191)', async () => {
    jest.spyOn(config, 'apiUrl').mockReturnValue(undefined);
    lockAsTheApp();
    await renderRouter(appDirectory, { initialUrl: '/' });

    expect(offersStudy()).toBe(false);
    expect(screen.getByText(signInNotice)).toBeOnTheScreen();
  });

  it('asks a signed-out learner to sign in, and opens the study when the sync brings the access', async () => {
    api.entitlements = [{ package: 'test', endsOn: '2027-06-30' }];
    await renderRouter(appDirectory, { initialUrl: '/' });
    expect(offersStudy()).toBe(false);
    expect(screen.getByText(signInNotice)).toBeOnTheScreen();
    // The progress belongs to an account (D-134).
    expect(screen.getByTestId('standing-open')).toHaveProp('accessibilityHint', locked('Framsteg'));

    await signInThroughTheApp();

    expect(offersStudy()).toBe(true);
    expect(screen.getByTestId('standing-open')).toBeOnTheScreen();
    await press(/^Övning, /);
    expect(screen.getByRole('button', { name: /^Blandade frågor, / })).toBeOnTheScreen();
  });

  it.each([
    ['/practice', 'Du får förklaringen till varje svar.'],
    ['/exam', '12 frågor på 10 minuter, som det riktiga.'],
    ['/signs', 'Du ser vad varje skylt betyder.'],
  ])('guards %s, wherever it is opened from', async (initialUrl, gives) => {
    await renderRouter(appDirectory, { initialUrl });

    expect(screen.getByTestId('locked-page')).toBeOnTheScreen();
    expect(screen.getByTestId('lock-text')).toHaveTextContent(gives);
    // A package without a free tier has nothing to compare with.
    expect(screen.queryByTestId('lock-versions')).toBeNull();
    await press('Se Hela vägen');
    expect(screen).toHavePathname('/purchase');
  });

  it('says when the account has no access, and opens the study when a later sync brings it', async () => {
    signedIn();
    await renderRouter(appDirectory, { initialUrl: '/' });
    await wait(0);
    expect(offersStudy()).toBe(false);
    expect(screen.getByText(noAccess)).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Logga in' })).toBeNull();

    api.entitlements = [{ package: 'test', endsOn: '2027-06-30' }];
    await wait(25_000);
    expect(offersStudy()).toBe(true);
  });

  it('keeps the access of the last sync without a connection, until the end of its last day', async () => {
    grantAccess('test', '2027-03-10');
    api.online = false;
    signedIn();
    await renderRouter(appDirectory, { initialUrl: '/practice' });
    expect(screen.getByRole('button', { name: /^Blandade frågor, / })).toBeOnTheScreen();
    await screen.unmount();

    jest.setSystemTime(new Date('2027-03-11T12:00:00Z'));
    await renderRouter(appDirectory, { initialUrl: '/practice' });
    await wait(0);
    expectLock('Alla 90 frågor', 'Du får förklaringen till varje svar.');
    expect(screen.queryByRole('button', { name: /^Blandade frågor, / })).toBeNull();
  });

  it("never gives the access in another account's store to the account that is signed in", async () => {
    await storeOf('first@example.org');
    grantAccess();
    signedIn('second@example.org');
    await renderRouter(appDirectory, { initialUrl: '/' });
    await wait(0);

    expect(offersStudy()).toBe(false);
    expect(screen.getByText(noAccess)).toBeOnTheScreen();
  });
});

describe('TC-APP-073 the free tier without an account, and the rest locked (SWR-APP-095, SWR-APP-096, SWR-APP-097)', () => {
  beforeEach(() => {
    jest.spyOn(releases, 'bundledReleases').mockReturnValue([testRelease]);
  });

  it('offers a taste of every part without an account, and keeps the progress for an account', async () => {
    await renderRouter(appDirectory, { initialUrl: '/' });

    expect(offersStudy()).toBe(true);
    expect(screen.queryByText(signInNotice)).toBeNull();
    // The progress belongs to an account (D-134).
    expect(screen.getByTestId('standing-open')).toHaveProp('accessibilityHint', locked('Framsteg'));

    await press(/^Övning, /);
    const free = freeTier.practiceQuestions.length;
    const all = publishedQuestions(openStore(), 'test').length;
    expect(
      screen.getByRole('button', {
        name: `Blandade frågor, ${String(free)} frågor från alla områden`,
      }),
    ).toBeOnTheScreen();
    expect(
      screen.getByRole('button', {
        name: `Lås upp alla ${String(all)} frågor, ${String(free)} frågor är fria att öva på`,
      }),
    ).toBeOnTheScreen();
  });

  it('TC-APP-225 has the road signs of the first group free, with the way to the others (SWR-APP-267)', async () => {
    await renderRouter(appDirectory, { initialUrl: '/signs' });

    const says = 'Du ser vad varje skylt betyder.';
    const locks = ['Gratis, 6 skyltar', 'Hela vägen, 12 skyltar'];
    expect(within(screen.getByTestId('signs-card')).getByText('0 av 6')).toBeOnTheScreen();
    await press('Lås upp alla 12 skyltar, Testkategori 1 är fria att öva på');
    expectLock('Alla 12 vägmärken', says, locks);
    await press('Inte nu');

    // The first group opens, and the others say why they are locked.
    await press('Testkategori 2, 4 skyltar. Låst, ingår i Hela vägen.');
    expectLock('Alla 12 vägmärken', says, locks);
    await press('Inte nu');
    await press('Testkategori 1, du kan 0 av 6');
    expect(screen.getAllByTestId(/^sign-test-sign-\d+$/)).toHaveLength(6);
    await press('Tillbaka');

    // The search finds every sign, and those of the other groups are locked too.
    await press('Sök skylt');
    await fireEvent.changeText(screen.getByTestId('signs-search-field'), 'Testmärke Z7');
    await press('Testmärke Z7, Z7 · Testkategori 2. Låst, ingår i Hela vägen.');
    expectLock('Alla 12 vägmärken', says, locks);
    await press('Inte nu');
    await press('Tillbaka');

    await press('Öva skyltar');
    expect(screen.getByTestId('round-progress')).toHaveTextContent('1 av 6');
  });

  it('practises only the free questions, with the coach locked, and sends the answers marked at the sign-in', async () => {
    await renderRouter(appDirectory, { initialUrl: '/practice/session' });
    for (let answered = 0; answered < 2; answered += 1) {
      await fireEvent.press(screen.getByTestId('option-a'));
      await press('Svara');
      expect(screen.queryByTestId('ask-coach')).toBeNull();
      expect(screen.getByRole('button', { name: locked('Fråga coachen') })).toBeOnTheScreen();
      await press('Nästa fråga');
    }
    const free = new Set(freeTier.practiceQuestions);
    const events = unconfirmedEvents(openStore());
    expect(events).toHaveLength(2);
    expect(events.every((event) => free.has(event.questionId) && event.withoutAccount)).toBe(true);
    await screen.unmount();

    await renderRouter(appDirectory, { initialUrl: '/settings' });
    await signInThroughTheApp();

    expect(api.syncs.at(-1)?.events).toEqual(events);
  });

  it('starts the free exam with the format and the questions of the free tier', async () => {
    await renderRouter(appDirectory, { initialUrl: '/exam' });

    const { questions, timeLimitMinutes, passMark } = freeTier.examFormat;
    expect(screen.getByTestId('exam-format')).toHaveTextContent(
      `Gratisprovet har ${String(questions)} frågor på ${String(timeLimitMinutes)} minuter. Du klarar det med ${String(passMark)} rätt.`,
    );
    expect(
      screen.getByRole('button', { name: 'Lås upp hela provet, 12 frågor på 10 minuter' }),
    ).toBeOnTheScreen();
    await press('Starta gratisprovet');
    expect(screen.getByRole('header', { name: 'Gratisprovet' })).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('exam-time'));
    expect(screen.getByRole('radio', { name: '7 minuter, ordinarie provtid' })).toBeChecked();
    expect(screen.getByRole('radio', { name: '13 minuter, förlängd provtid' })).toBeOnTheScreen();
    await press('Starta provet');

    const db = openStore();
    const exam = ongoingExam(db);
    expect(exam).toMatchObject({ free: true, timeLimitMinutes: 7 });
    expect([...(exam?.questionIds ?? [])].sort()).toEqual([...freeTier.examQuestions].sort());
    expect(db.getAllSync('SELECT without_account FROM exams', [])).toEqual([
      { without_account: 1 },
    ]);
  });
});

describe('TC-APP-220 a lock says why it is locked and what opens it (SWR-APP-262, SWR-APP-152)', () => {
  const wholeWay: SyncResponseBody['entitlements'] = [{ package: 'test', endsOn: '2027-06-30' }];

  beforeEach(() => {
    jest.spyOn(releases, 'bundledReleases').mockReturnValue([testRelease]);
  });

  it.each([
    ['an account with the free version', signedIn],
    ['a learner without an account', () => undefined],
  ])('says it over the page to %s, with the way to the offer', async (_learner, arrive) => {
    arrive();
    await renderRouter(appDirectory, { initialUrl: '/exam' });
    await wait(0);

    await fireEvent.press(screen.getByTestId('exam-unlock'));
    expectLock('Hela provet', '12 frågor på 10 minuter, som det riktiga.', [
      'Gratis, 10 frågor',
      'Hela vägen, 12 frågor',
    ]);
    await press('Inte nu');
    expect(screen.queryByTestId('lock-sheet')).toBeNull();
    expect(screen).toHavePathname('/exam');

    await fireEvent.press(screen.getByTestId('exam-unlock'));
    await press('Se Hela vägen');
    expect(screen).toHavePathname('/purchase');
    await press('Tillbaka');
    expect(screen).toHavePathname('/exam');
  });

  it('opens the road signs that were locked after the sign-in', async () => {
    api.entitlements = wholeWay;
    await renderRouter(appDirectory, { initialUrl: '/' });
    await press(/^Vägmärken, /);

    await fireEvent.press(screen.getByTestId('signs-unlock'));
    expectLock('Alla 12 vägmärken', 'Du ser vad varje skylt betyder.');
    await press('Se Hela vägen');
    await press(/Logga in$/);
    expect(screen).toHavePathname('/sign-in');
    await signInWithCode();

    expect(
      await screen.findByRole('button', { name: 'Testkategori 3, du kan 0 av 2' }),
    ).toBeOnTheScreen();
    expect(screen).toHavePathname('/signs');
    expect(screen.queryByTestId('signs-unlock')).toBeNull();
    // The sign-in and the offer are gone, so back leads to the start screen.
    await press('Tillbaka');
    expect(screen).toHavePathname('/');
  });

  it('opens the progress after the sign-in, also when a link opened it', async () => {
    await renderRouter(appDirectory, { initialUrl: '/progress' });
    expectLock('Framsteg kräver ett konto', 'Med ett gratis konto ser du hur det går.');

    await press('Logga in');
    await signInWithCode();

    expect(await screen.findByRole('header', { name: 'Här står du' })).toBeOnTheScreen();
    expect(screen).toHavePathname('/progress');
  });

  it('goes back to the practice after the sign-in from its lock, which then offers the whole package', async () => {
    api.entitlements = wholeWay;
    await renderRouter(appDirectory, { initialUrl: '/practice' });
    const all = publishedQuestions(openStore(), 'test').length;

    await fireEvent.press(screen.getByTestId('practice-unlock'));
    expectLock('Alla 90 frågor', 'Du får förklaringen till varje svar.', [
      'Gratis, 5 frågor',
      'Hela vägen, 90 frågor',
    ]);
    await press('Se Hela vägen');
    await press(/Logga in$/);
    await signInWithCode();

    expect(
      await screen.findByRole('button', {
        name: `Blandade frågor, ${String(all)} frågor från alla områden`,
      }),
    ).toBeOnTheScreen();
    expect(screen.queryByTestId('practice-unlock')).toBeNull();
    // The access opened it, so no lock says anything more.
    await untilPopup();
    expect(screen.queryByTestId('lock-sheet')).toBeNull();
  });

  it('goes back to the exam after the sign-in from its lock, which then is the whole exam', async () => {
    api.entitlements = wholeWay;
    await renderRouter(appDirectory, { initialUrl: '/exam' });

    await fireEvent.press(screen.getByTestId('exam-unlock'));
    await press('Se Hela vägen');
    await press(/Logga in$/);
    await signInWithCode();

    const { examFormat } = testRelease.package;
    expect(await screen.findByRole('button', { name: 'Starta ett helt prov' })).toBeOnTheScreen();
    expect(screen.getByTestId('exam-format')).toHaveTextContent(
      `${String(examFormat.questions)} frågor på ${String(examFormat.timeLimitMinutes)} minuter. Du klarar det med ${String(examFormat.passMark)} rätt av ${String(examFormat.scored)}.`,
    );
    expect(screen.queryByTestId('exam-unlock')).toBeNull();
    await press('Starta ett helt prov');
    await press('Starta provet');
    expect(ongoingExam(openStore())).toMatchObject({
      free: false,
      timeLimitMinutes: examFormat.timeLimitMinutes,
    });
  });

  it('leads an account with the free version back to the offer, and from there to the lock', async () => {
    await renderRouter(appDirectory, { initialUrl: '/exam' });

    await fireEvent.press(screen.getByTestId('exam-unlock'));
    await press('Se Hela vägen');
    await press(/Logga in$/);
    await signInWithCode();
    await untilPopup();

    expect(screen).toHavePathname('/purchase');
    expect(screen.queryByTestId('lock-sheet')).toBeNull();
    await press('Tillbaka');
    expect(screen).toHavePathname('/exam');
    expect(screen.getByTestId('exam-unlock')).toBeOnTheScreen();
  });

  it('opens the coach about the question after the sign-in from its lock, also with the free version', async () => {
    await renderRouter(appDirectory, { initialUrl: '/practice/session' });
    const question = screen.getByText(/^Testfråga \d+ i testområde \d+/);
    const text = question.props.children as string;
    await fireEvent.press(screen.getByTestId('option-a'));
    await press('Svara');

    await press(locked('Fråga coachen'));
    expectLock('AI-coachen kräver ett konto', 'Med ett gratis konto kan du fråga direkt.', [
      'Gratis, 3 om dagen',
      'Hela vägen, 20 om dagen',
    ]);
    await press('Logga in');
    await signInWithCode();

    expect(await screen.findByRole('header', { name: 'Fråga coachen' })).toBeOnTheScreen();
    expect(screen).toHavePathname('/coach');
    expect(screen.getByText(text)).toBeOnTheScreen();
  });
});

describe('TC-APP-118 trying without an account (SWR-APP-153)', () => {
  beforeEach(() => {
    jest.spyOn(releases, 'bundledReleases').mockReturnValue([testRelease]);
  });

  it('offers the free tier below the sign-in from a lock, and leads back to it', async () => {
    await renderRouter(appDirectory, { initialUrl: '/' });
    await fireEvent.press(screen.getByTestId('standing-open'));
    await press('Logga in');

    expect(screen.getByRole('button', { name: 'Prova gratis utan konto' })).toBeOnTheScreen();
    await press('Prova gratis utan konto');

    expect(screen).toHavePathname('/');
    expect(offersStudy()).toBe(true);
  });

  it('offers nothing to try in a package without a free tier', async () => {
    jest.spyOn(releases, 'bundledReleases').mockReturnValue([withoutFreeTier(testRelease)]);
    await renderRouter(appDirectory, { initialUrl: '/' });
    await press('Logga in');

    expect(screen.getByLabelText('E-postadress')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Prova gratis utan konto' })).toBeNull();
  });
});
