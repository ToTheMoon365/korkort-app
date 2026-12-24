// Hela vägen (S28) through the app's real layout and router: what the free
// version and the whole package hold (SWR-APP-263), and the purchase (SWR-APP-099). A
// fake fetch answers as the API does, and the browser is a
// stand-in that records the address it gets. The system test case
// TC-APP-076 buys with Mollie's test card against the pilot's server.
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { parseRelease } from '@teoriproffs/content-schema';
import type { SyncResponseBody } from '@teoriproffs/local-store';
import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { Linking } from 'react-native';

import * as config from '../account/config';
import * as releases from '../content/releases';
import { isCheckoutAddress } from '../purchase/checkout';
import { clearStoredChoices, deleteStore, secureItems, setDeviceLanguage } from '../test/device';

/** The app's folder of routes. Jest runs in the app's folder. */
const appDirectory = './app';
const apiUrl = 'https://api.teoriproffs.test';
/** The checkout token of the tests, which is no secret. */
const token = 'test-token';
const checkout = `https://teoriproffs.test/kop#token=${token}`;

const testPackageOnly = releases
  .bundledReleases()
  .map(parseRelease)
  .filter((release) => release.package.id === 'test');

/** What the fake API answers, and the requests for a checkout token that it got. */
let api: {
  online: boolean;
  entitlements: SyncResponseBody['entitlements'];
  checkout: { status: number; url?: string };
  tokenRequests: { authorization: string | undefined }[];
};
let opened: string[];

beforeEach(() => {
  jest.useFakeTimers({ now: new Date('2027-03-10T12:00:00Z') });
  jest.spyOn(releases, 'bundledReleases').mockReturnValue(testPackageOnly);
  clearStoredChoices();
  deleteStore();
  setDeviceLanguage('sv');
  jest.spyOn(config, 'apiUrl').mockReturnValue(apiUrl);
  api = {
    online: true,
    entitlements: [],
    checkout: { status: 201, url: checkout },
    tokenRequests: [],
  };
  opened = [];
  jest.spyOn(Linking, 'openURL').mockImplementation((url: string) => {
    opened.push(url);
    return Promise.resolve();
  });
  globalThis.fetch = jest.fn((url: string, init?: { headers?: Record<string, string> }) => {
    if (!api.online) return Promise.reject(new TypeError('Network request failed'));
    const route = url.replace(apiUrl, '');
    if (route === '/api/checkout-tokens') {
      api.tokenRequests.push({ authorization: init?.headers?.authorization });
      const body =
        api.checkout.status === 201
          ? { token, expiresAt: '', url: api.checkout.url }
          : { error: 'Payments are off.' };
      return Promise.resolve({ status: api.checkout.status, json: () => Promise.resolve(body) });
    }
    const body: unknown =
      route === '/api/sync'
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

/** Opens Hela vägen from the settings, after the first sync. */
async function openPurchase() {
  await renderRouter(appDirectory, { initialUrl: '/settings' });
  await wait(0);
  await press('Hela vägen');
}

describe('TC-APP-223 what the free version and Hela vägen hold, side by side (SWR-APP-263)', () => {
  /** Each part with its count in the free version and in Hela vägen, as a screen reader hears it. */
  const versions = [
    'Övning, frågor att öva på. Gratis 5, Hela vägen 90.',
    'Prov, frågor i provet. Gratis 10, Hela vägen 12.',
    'Teorikunskap, moment att läsa. Gratis 3, Hela vägen 9.',
    'Vägmärken, skyltar att öva på. Gratis 6, Hela vägen 12.',
    'AI-coachen, frågor om dagen. Gratis 3, Hela vägen 20.',
  ];

  it('counts them from the release on the phone, and says that the account has the free version', async () => {
    signedIn();
    await openPurchase();

    expect(screen.getByTestId('purchase-access')).toHaveTextContent('Du har gratisversionen.');
    for (const row of versions) expect(screen.getByLabelText(row)).toBeOnTheScreen();
  });

  it('says to a learner with access until when it holds, and sells nothing', async () => {
    signedIn();
    api.entitlements = [{ package: 'test', endsOn: '2027-03-31' }];
    await openPurchase();

    expect(screen.getByTestId('purchase-access')).toHaveTextContent(
      'Du har Hela vägen till och med 31 mars 2027.',
    );
    for (const row of versions) expect(screen.getByLabelText(row)).toBeOnTheScreen();
    expect(screen.queryByTestId('purchase-buy')).toBeNull();
  });

  it('shows no road signs in a package that has none', async () => {
    const [release] = testPackageOnly;
    if (release === undefined) throw new Error('The development build has no test package.');
    jest.spyOn(releases, 'bundledReleases').mockReturnValue([{ ...release, roadSigns: [] }]);
    signedIn();
    await openPurchase();

    expect(screen.queryByLabelText(/^Vägmärken, /)).toBeNull();
    expect(screen.getByLabelText(/^Teorikunskap, /)).toBeOnTheScreen();
  });

  it('asks a learner who is not signed in to sign in first', async () => {
    await renderRouter(appDirectory, { initialUrl: '/purchase' });

    expect(screen.getByTestId('purchase-access')).toHaveTextContent('Du har gratisversionen.');
    for (const row of versions) expect(screen.getByLabelText(row)).toBeOnTheScreen();
    expect(screen.queryByTestId('purchase-buy')).toBeNull();
    await press('Logga in');
    expect(screen.getByLabelText('E-postadress')).toBeOnTheScreen();
  });
});

describe('the pilot checkout (SWR-APP-099)', () => {
  it('TC-APP-115 opens the web checkout in the browser with a token for the signed-in account', async () => {
    signedIn();
    await openPurchase();
    await press('Skaffa Hela vägen');
    await wait(0);

    expect(api.tokenRequests).toEqual([{ authorization: 'Bearer session-token' }]);
    expect(opened).toEqual([checkout]);
    expect(
      screen.getByText(
        'Köpet öppnades i webbläsaren. När du har betalat och kommer tillbaka hit öppnas Hela vägen.',
      ),
    ).toBeOnTheScreen();
  });

  it('TC-APP-115 leads an account with the free version from a lock to the purchase', async () => {
    signedIn();
    await renderRouter(appDirectory, { initialUrl: '/exam' });
    await wait(0);

    await fireEvent.press(screen.getByTestId('exam-unlock'));
    await press('Se Hela vägen');
    expect(screen).toHavePathname('/purchase');
    await press('Skaffa Hela vägen');
    await wait(0);
    expect(opened).toEqual([checkout]);
  });

  it('says that it is not for sale while the API takes no payments', async () => {
    signedIn();
    api.checkout = { status: 503 };
    await openPurchase();
    await press('Skaffa Hela vägen');
    await wait(0);

    expect(screen.getByText(/^Hela vägen går inte att köpa än\./)).toBeOnTheScreen();
    expect(opened).toEqual([]);
  });

  it('says when the server cannot be reached, or the session has ended', async () => {
    signedIn();
    await openPurchase();
    api.online = false;
    await press('Skaffa Hela vägen');
    await wait(0);
    expect(
      screen.getByText('Det gick inte att nå servern. Kontrollera anslutningen och försök igen.'),
    ).toBeOnTheScreen();

    api.online = true;
    api.checkout = { status: 401 };
    await press('Skaffa Hela vägen');
    await wait(0);
    expect(
      screen.getByText('Din inloggning har gått ut. Logga in igen för att köpa.'),
    ).toBeOnTheScreen();
    expect(opened).toEqual([]);
  });

  it('opens no address but the web checkout over https with a token', async () => {
    signedIn();
    api.checkout = { status: 201, url: 'http://teoriproffs.test/kop#token=abc' };
    await openPurchase();
    await press('Skaffa Hela vägen');
    await wait(0);
    expect(opened).toEqual([]);

    for (const url of [
      'javascript:alert(1)//#token=abc',
      'intent://kop#token=abc',
      'https://teoriproffs.test/kop?token=abc',
      'https://teoriproffs.test/kop#token=abc&next=x',
    ]) {
      expect(isCheckoutAddress(url)).toBe(false);
    }
    expect(isCheckoutAddress(checkout)).toBe(true);
  });
});
