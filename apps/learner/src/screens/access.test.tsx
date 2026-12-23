// Access to the package through the app's real layout, routes and local
// store (SWR-APP-001, SWR-APP-100), the free tier without access
// (SWR-APP-095, SWR-APP-096, SWR-APP-097), and the locked functions, which
// lead to the sign-in, or from it to the free tier (SWR-APP-152,
// SWR-APP-153). A fake API signs in with a code and answers the sync with
// the account's entitlements, as `POST /api/sync` does
// (services/api/test/sync.test.ts).
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { parseRelease, type ContentRelease, type FreeTier } from '@kortklar/content-schema';
import {
  ongoingExam,
  publishedQuestions,
  unconfirmedEvents,
  type SyncRequestBody,
  type SyncResponseBody,
} from '@kortklar/local-store';
import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';

import * as config from '../account/config';
import * as releases from '../content/releases';
import { openStore } from '../store/StoreProvider';
import {
  clearStoredChoices,
  deleteStore,
  grantAccess,
  secureItems,
  setDeviceLanguage,
} from '../test/device';

/** The app's folder of routes. Jest runs in the app's folder. */
const appDirectory = './app';
const apiUrl = 'https://api.kortklar.test';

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
const freeNotice =
  'Du provar appen gratis, med några övningsfrågor och ett kortare prov. Logga in med din e-postadress för att öva på allt. Piloten är öppen för inbjudna testare.';
const freeWithoutAccess =
  'Ditt konto har ingen åtkomst till alla övningar just nu. Du kan öva på gratisfrågorna och göra gratisprovet.';

/** The name that screen readers give a function that needs an account (SWR-APP-096). */
function locked(name: string): string {
  return `${name}. Låst, logga in för att låsa upp.`;
}

/** The name that screen readers give a function that needs access to the package. */
function lockedForAccount(name: string): string {
  return `${name}. Låst, kräver åtkomst till paketet.`;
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

/** Signs in with a code from the start screen's notice, which leads back to the start screen. */
async function signInThroughTheApp() {
  await press('Logga in');
  await signInWithCode();
  await wait(0);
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
  it("opens the study in a build without the API, as before the pilot's server runs (D-116)", async () => {
    jest.spyOn(config, 'apiUrl').mockReturnValue(undefined);
    await renderRouter(appDirectory, { initialUrl: '/' });

    expect(offersStudy()).toBe(true);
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

  it.each(['/practice', '/exam', '/signs'])(
    'guards %s, wherever it is opened from',
    async (initialUrl) => {
      await renderRouter(appDirectory, { initialUrl });

      expect(screen.getByText(signInNotice)).toBeOnTheScreen();
      await press('Logga in');
      expect(screen.getByLabelText('E-postadress')).toBeOnTheScreen();
    },
  );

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
    expect(screen.getByText(noAccess)).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: /^Blandade frågor, / })).toBeNull();
  });

  it("never gives the access in another account's store to the account that is signed in", async () => {
    grantAccess();
    secureItems().set('sync.account', 'first@example.org');
    signedIn('second@example.org');
    await renderRouter(appDirectory, { initialUrl: '/' });
    await wait(0);

    expect(offersStudy()).toBe(false);
    expect(
      screen.getByText(
        'Studierna på den här enheten hör till ett annat konto. Logga ut i inställningarna och logga in med det kontot.',
      ),
    ).toBeOnTheScreen();
  });
});

describe('TC-APP-073 the free tier without an account, and the rest locked (SWR-APP-095, SWR-APP-096, SWR-APP-097, SWR-APP-152)', () => {
  beforeEach(() => {
    jest.spyOn(releases, 'bundledReleases').mockReturnValue([testRelease]);
  });

  it('offers the free practice and the free exam without an account, and keeps the rest for an account', async () => {
    await renderRouter(appDirectory, { initialUrl: '/' });

    expect(screen.getByTestId('door-practice')).toBeOnTheScreen();
    expect(screen.getByTestId('door-exam')).toBeOnTheScreen();
    expect(screen.getByText(freeNotice)).toBeOnTheScreen();
    // The rest shows locked.
    expect(screen.getByTestId('standing-open')).toHaveProp('accessibilityHint', locked('Framsteg'));
    expect(screen.getByRole('button', { name: locked('Vägmärken') })).toBeOnTheScreen();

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
        name: `Logga in för alla ${String(all)} frågor, ${String(free)} frågor är fria att öva på`,
      }),
    ).toBeOnTheScreen();
  });

  it('keeps the road signs for an account, also when a link opens them', async () => {
    await renderRouter(appDirectory, { initialUrl: '/signs' });

    expect(screen.getByText(signInNotice)).toBeOnTheScreen();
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

    await renderRouter(appDirectory, { initialUrl: '/' });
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
      screen.getByRole('button', { name: 'Logga in för hela provet, 12 frågor på 10 minuter' }),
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

  it('gives an account without access the free tier, with the way to access', async () => {
    signedIn();
    await renderRouter(appDirectory, { initialUrl: '/' });
    await wait(0);

    expect(screen.getByTestId('door-practice')).toBeOnTheScreen();
    expect(screen.getByTestId('door-exam')).toBeOnTheScreen();
    expect(screen.getByText(freeWithoutAccess)).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Åtkomst och köp' })).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Logga in' })).toBeNull();
    // The progress is the account's own, and a lock leads to access and purchase.
    expect(screen.getByTestId('standing-open')).toBeOnTheScreen();
    await press(lockedForAccount('Vägmärken'));
    expect(await screen.findByRole('header', { name: 'Åtkomst och köp' })).toBeOnTheScreen();
  });

  it('opens the sign-in from a lock, and the road signs after the sign-in', async () => {
    api.entitlements = [{ package: 'test', endsOn: '2027-06-30' }];
    await renderRouter(appDirectory, { initialUrl: '/' });

    await press(locked('Vägmärken'));
    expect(screen).toHavePathname('/sign-in');
    await signInWithCode();

    expect(await screen.findByRole('header', { name: 'Vägmärken' })).toBeOnTheScreen();
    expect(screen).toHavePathname('/signs');
    // The sign-in is gone, so back leads to the start screen, which offers everything.
    await press('Tillbaka');
    expect(offersStudy()).toBe(true);
  });

  it('opens the progress after the sign-in, also when a link opened it', async () => {
    api.entitlements = [{ package: 'test', endsOn: '2027-06-30' }];
    await renderRouter(appDirectory, { initialUrl: '/progress' });
    expect(
      screen.getByText('Logga in med din e-postadress för att se dina framsteg.'),
    ).toBeOnTheScreen();

    await press('Logga in');
    await signInWithCode();

    expect(await screen.findByRole('header', { name: 'Framsteg' })).toBeOnTheScreen();
    expect(screen).toHavePathname('/progress');
  });

  it('goes back to the practice after the sign-in from its lock, which then offers the whole package', async () => {
    api.entitlements = [{ package: 'test', endsOn: '2027-06-30' }];
    await renderRouter(appDirectory, { initialUrl: '/practice' });
    const all = publishedQuestions(openStore(), 'test').length;

    await fireEvent.press(screen.getByTestId('practice-unlock'));
    await signInWithCode();

    expect(
      await screen.findByRole('button', {
        name: `Blandade frågor, ${String(all)} frågor från alla områden`,
      }),
    ).toBeOnTheScreen();
    expect(screen.queryByTestId('practice-unlock')).toBeNull();
  });

  it('goes back to the exam after the sign-in from its lock, which then is the whole exam', async () => {
    api.entitlements = [{ package: 'test', endsOn: '2027-06-30' }];
    await renderRouter(appDirectory, { initialUrl: '/exam' });

    await fireEvent.press(screen.getByTestId('exam-unlock'));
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

  it('opens the coach about the question after the sign-in from its lock', async () => {
    api.entitlements = [{ package: 'test', endsOn: '2027-06-30' }];
    await renderRouter(appDirectory, { initialUrl: '/practice/session' });
    const question = screen.getByText(/^Testfråga \d+ i testområde \d+/);
    const text = question.props.children as string;
    await fireEvent.press(screen.getByTestId('option-a'));
    await press('Svara');

    await press(locked('Fråga coachen'));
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

    expect(screen.getByRole('button', { name: 'Prova gratis utan konto' })).toBeOnTheScreen();
    await press('Prova gratis utan konto');

    expect(screen).toHavePathname('/');
    expect(screen.getByTestId('door-practice')).toBeOnTheScreen();
    expect(screen.getByText(freeNotice)).toBeOnTheScreen();
  });

  it('offers nothing to try in a package without a free tier', async () => {
    jest.spyOn(releases, 'bundledReleases').mockReturnValue([withoutFreeTier(testRelease)]);
    await renderRouter(appDirectory, { initialUrl: '/' });
    await press('Logga in');

    expect(screen.getByLabelText('E-postadress')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Prova gratis utan konto' })).toBeNull();
  });
});
