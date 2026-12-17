// Access and purchase (S28) through the app's real layout and router
// (SWR-APP-099). A fake fetch answers as the API does, and the browser is a
// stand-in that records the address it gets. The system test case
// TC-APP-076 buys with Mollie's test card against the pilot's server.
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { parseRelease } from '@kortklar/content-schema';
import type { SyncResponseBody } from '@kortklar/local-store';
import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { Linking } from 'react-native';

import * as config from '../account/config';
import * as releases from '../content/releases';
import { isCheckoutAddress } from '../purchase/checkout';
import { clearStoredChoices, deleteStore, secureItems, setDeviceLanguage } from '../test/device';

/** The app's folder of routes. Jest runs in the app's folder. */
const appDirectory = './app';
const apiUrl = 'https://api.kortklar.test';
/** The checkout token of the tests, which is no secret. */
const token = 'test-token';
const checkout = `https://kortklar.test/kop#token=${token}`;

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
    entitlements: [{ package: 'test', endsOn: '2027-03-31' }],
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

/** Opens access and purchase from the settings, after the first sync. */
async function openPurchase() {
  await renderRouter(appDirectory, { initialUrl: '/settings' });
  await wait(0);
  await press('Åtkomst och köp');
}

describe('the pilot checkout (SWR-APP-099)', () => {
  it('TC-APP-115 opens the web checkout in the browser with a token for the signed-in account', async () => {
    signedIn();
    await openPurchase();
    expect(
      screen.getByText('Du har tillgång till Testpaketet till och med 31 mars 2027.'),
    ).toBeOnTheScreen();
    expect(
      screen.getByText('Under piloten är köpet ett test. Inga pengar dras.'),
    ).toBeOnTheScreen();

    await press('Köp tillgång');
    await wait(0);
    expect(api.tokenRequests).toEqual([{ authorization: 'Bearer session-token' }]);
    expect(opened).toEqual([checkout]);
    expect(screen.getByTestId('purchase-outcome')).toHaveTextContent(
      'Köpet öppnades i webbläsaren. När du har betalat och kommer tillbaka hit hämtar appen din tillgång.',
    );
  });

  it('TC-APP-115 leads an account without access from the start screen to the purchase', async () => {
    signedIn();
    api.entitlements = [];
    await renderRouter(appDirectory, { initialUrl: '/' });
    await wait(0);
    // The test package has a free tier, which the account may study meanwhile (SWR-APP-096).
    expect(
      screen.getByText(
        'Ditt konto har ingen åtkomst till alla övningar just nu. Du kan öva på gratisfrågorna och göra gratisprovet.',
      ),
    ).toBeOnTheScreen();

    await press('Åtkomst och köp');
    expect(screen.getByText('Du har ingen tillgång till Testpaketet just nu.')).toBeOnTheScreen();
    await press('Köp tillgång');
    await wait(0);
    expect(opened).toEqual([checkout]);
  });

  it('says that purchases are not open while the API takes no payments', async () => {
    signedIn();
    api.checkout = { status: 503 };
    await openPurchase();
    await press('Köp tillgång');
    await wait(0);
    expect(screen.getByTestId('purchase-outcome')).toHaveTextContent('Köp är inte öppet ännu.');
    expect(opened).toEqual([]);
  });

  it('says when the server cannot be reached, or the session has ended', async () => {
    signedIn();
    await openPurchase();
    api.online = false;
    await press('Köp tillgång');
    await wait(0);
    expect(screen.getByTestId('purchase-outcome')).toHaveTextContent(
      'Det gick inte att nå servern. Kontrollera anslutningen och försök igen.',
    );

    api.online = true;
    api.checkout = { status: 401 };
    await press('Köp tillgång');
    await wait(0);
    expect(screen.getByTestId('purchase-outcome')).toHaveTextContent(
      'Din inloggning har gått ut. Logga in igen för att köpa.',
    );
    expect(opened).toEqual([]);
  });

  it('opens no address but the web checkout over https with a token', async () => {
    signedIn();
    api.checkout = { status: 201, url: 'http://kortklar.test/kop#token=abc' };
    await openPurchase();
    await press('Köp tillgång');
    await wait(0);
    expect(opened).toEqual([]);

    for (const url of [
      'javascript:alert(1)//#token=abc',
      'intent://kop#token=abc',
      'https://kortklar.test/kop?token=abc',
      'https://kortklar.test/kop#token=abc&next=x',
    ]) {
      expect(isCheckoutAddress(url)).toBe(false);
    }
    expect(isCheckoutAddress(checkout)).toBe(true);
  });

  it('asks a learner who is not signed in to sign in first', async () => {
    await renderRouter(appDirectory, { initialUrl: '/purchase' });
    expect(screen.getByText('Logga in för att se din tillgång och köpa.')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Köp tillgång' })).toBeNull();
    await press('Logga in');
    expect(screen.getByLabelText('E-postadress')).toBeOnTheScreen();
  });
});
