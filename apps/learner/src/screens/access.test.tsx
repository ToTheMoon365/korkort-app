// Access to the package through the app's real layout, routes and local
// store (SWR-APP-001, SWR-APP-100). A fake API signs in with a code and
// answers the sync with the account's entitlements, as `POST /api/sync`
// does (services/api/test/sync.test.ts).
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { parseRelease } from '@kortklar/content-schema';
import type { SyncResponseBody } from '@kortklar/local-store';
import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';

import * as config from '../account/config';
import * as releases from '../content/releases';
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

const testPackageOnly = releases
  .bundledReleases()
  .map(parseRelease)
  .filter((release) => release.package.id === 'test');

const signInNotice =
  'Logga in med din e-postadress för att öva. Piloten är öppen för inbjudna testare.';
const noAccess = 'Ditt konto har ingen åtkomst till övningarna just nu.';

/** What the fake API answers: whether it can be reached, and the entitlements of the account. */
let api: { online: boolean; entitlements: SyncResponseBody['entitlements'] };

beforeEach(() => {
  jest.useFakeTimers({ now: new Date('2027-03-10T12:00:00Z') });
  jest.spyOn(releases, 'bundledReleases').mockReturnValue(testPackageOnly);
  clearStoredChoices();
  deleteStore();
  setDeviceLanguage('sv');
  jest.spyOn(config, 'apiUrl').mockReturnValue(apiUrl);
  api = { online: true, entitlements: [] };
  globalThis.fetch = jest.fn((url: string) => {
    if (!api.online) return Promise.reject(new TypeError('Network request failed'));
    const route = url.replace(apiUrl, '');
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

/** Whether the start screen offers the study of the package. */
function offersStudy(): boolean {
  const study = ['Öva', 'Gör ett prov', 'Vägmärken'].map((name) =>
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
    // The learner's own progress stays in reach.
    expect(screen.getByRole('button', { name: 'Framsteg' })).toBeOnTheScreen();

    await press('Logga in');
    await fireEvent.changeText(screen.getByLabelText('E-postadress'), 'tester@example.org');
    await fireEvent.press(
      screen.getByRole('checkbox', { name: /^Jag godkänner användarvillkoren/ }),
    );
    await press('Skicka kod');
    await fireEvent.changeText(screen.getByLabelText('Kod'), '123456');
    await press('Logga in');
    expect(await screen.findByText('Du är inloggad.')).toBeOnTheScreen();
    await press('Tillbaka');
    await wait(0);

    expect(offersStudy()).toBe(true);
    await press('Öva');
    expect(screen.getByRole('button', { name: /^Alla provområden/ })).toBeOnTheScreen();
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
    expect(screen.getByRole('button', { name: /^Alla provområden/ })).toBeOnTheScreen();
    await screen.unmount();

    jest.setSystemTime(new Date('2027-03-11T12:00:00Z'));
    await renderRouter(appDirectory, { initialUrl: '/practice' });
    await wait(0);
    expect(screen.getByText(noAccess)).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: /^Alla provområden/ })).toBeNull();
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
