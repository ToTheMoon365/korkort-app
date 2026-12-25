// The purchases and their receipts (S51) through the app's real layout,
// router and local store: the row in the settings, the paper receipt, the file
// that the phone gets, and the same without a connection. The purchases come
// with the sync of the test server, as the API gives them (SWR-API-110).
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { parseRelease } from '@teoriproffs/content-schema';
import type { DevicePurchase } from '@teoriproffs/local-store';
import * as Print from 'expo-print';
import { act, fireEvent, screen, within } from 'expo-router/testing-library';
import * as Sharing from 'expo-sharing';
import { Linking } from 'react-native';

import * as config from '../account/config';
import * as testPurchases from '../account/testPurchases';
import * as testServer from '../account/testServer';
import * as releases from '../content/releases';
import {
  clearStoredChoices,
  deleteStore,
  lockAsTheApp,
  secureItems,
  setDeviceLanguage,
} from '../test/device';
import { press, restart, signedIn, start, wait } from '../test/offer';
import { rowSays } from '../test/settings';

jest.mock('expo-print', () => ({ printToFileAsync: jest.fn() }));
jest.mock('expo-sharing', () => ({ shareAsync: jest.fn() }));
// The files that the app has written, by their address.
const mockFiles = new Map<string, string>();
jest.mock('expo-file-system', () => ({
  Paths: { cache: 'file:///cache' },
  File: class {
    uri: string;
    constructor(folder: string, name: string) {
      this.uri = `${folder}/${name}`;
    }
    write(content: string, { encoding }: { encoding: string }) {
      mockFiles.set(this.uri, `${encoding}:${content}`);
      return Promise.resolve();
    }
  },
}));

const print = jest.mocked(Print.printToFileAsync);
const share = jest.mocked(Sharing.shareAsync);

const testPackageOnly = releases
  .bundledReleases()
  .map(parseRelease)
  .filter((release) => release.package.id === 'test');

/** Three months in the App Store, half an hour past midnight in Sweden, when it was still the day before in most of the world. */
const threeMonths: DevicePurchase = {
  id: 'three',
  number: '7F3A 21C9',
  soldBy: 'app-store',
  packages: ['test'],
  months: 3,
  endsOn: '2027-03-20',
  amount: 34_900,
  vat: 6_980,
  currency: 'SEK',
  status: 'paid',
  orderedAt: Date.UTC(2026, 11, 19, 23, 29),
  paidAt: Date.UTC(2026, 11, 19, 23, 30),
  test: false,
};

/** A month on the web in the summer, whose access is over. */
const month: DevicePurchase = {
  ...threeMonths,
  id: 'month',
  number: '58D0 E4B7',
  soldBy: 'web',
  months: 1,
  endsOn: '2026-08-01',
  amount: 19_900,
  vat: 3_980,
  orderedAt: Date.UTC(2026, 6, 1, 12, 32),
  paidAt: Date.UTC(2026, 6, 1, 12, 32),
};

const waiting: DevicePurchase = {
  ...threeMonths,
  id: 'waiting',
  soldBy: 'google-play',
  endsOn: null,
  status: 'waiting',
  paidAt: null,
};

const refunded: DevicePurchase = {
  ...threeMonths,
  id: 'refunded',
  refundedAt: Date.UTC(2026, 11, 22, 10),
};

/** What the account has bought, the latest first, as every sync gives it. */
let bought: DevicePurchase[] = [];

beforeEach(() => {
  jest.useFakeTimers({ now: new Date('2026-12-25T12:00:00+01:00') });
  jest.spyOn(releases, 'bundledReleases').mockReturnValue(testPackageOnly);
  jest.spyOn(config, 'apiUrl').mockReturnValue(undefined);
  jest.spyOn(testPurchases, 'purchasesOf').mockImplementation(() => bought);
  clearStoredChoices();
  deleteStore();
  setDeviceLanguage('sv');
  lockAsTheApp();
  signedIn('elin@exempel.se');
  bought = [];
  print.mockReset();
  print.mockResolvedValue({ uri: 'file:///print/1.pdf', numberOfPages: 1, base64: 'JVBERi0=' });
  mockFiles.clear();
  share.mockReset();
  share.mockResolvedValue(undefined);
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

const plain = (text: string) => text.replaceAll('\u00a0', ' ');

/** The texts of a part of the page as a screen reader meets them, with plain spaces. */
function says(testID: string): string[] {
  return within(screen.getByTestId(testID))
    .getAllByText(/./)
    .map((text) => plain(String(text.props.children)));
}

/** Opens the receipts from the row of the settings. */
async function openReceipts() {
  await start('/settings');
  await fireEvent.press(screen.getByTestId('settings-purchases'));
  await wait(1000);
  expect(screen).toHavePathname('/receipts');
}

describe('TC-APP-270 purchases and receipts (SWR-APP-327, SWR-APP-328, SWR-APP-329)', () => {
  it('has no row and no page for an account that has bought nothing', async () => {
    await start('/settings');
    expect(screen.getByTestId('settings-whole-way')).toBeOnTheScreen();
    expect(screen.queryByTestId('settings-purchases')).toBeNull();
    await restart('/receipts');
    expect(screen).toHavePathname('/settings');
  });

  it('opens the latest purchase as a receipt in Swedish time', async () => {
    bought = [threeMonths];
    await openReceipts();
    expect(screen.getByRole('header', { name: 'Ditt köp' })).toBeOnTheScreen();
    expect(screen.getByText('Betalt en gång, inget förnyas')).toBeOnTheScreen();
    expect(says('receipt')).toEqual([
      'Teoriproffs',
      'Kvitto',
      'Betalt',
      'Hela vägen, 3 månader',
      'Gäller till och med 20 mars 2027',
      'Köpt',
      '20 december 2026, 00:30',
      'Betalsätt',
      'App Store',
      'Köpnummer',
      '7F3A 21C9',
      'Totalt',
      '349 kr',
      'Varav moms 25 %: 69,80 kr',
    ]);
    // Nothing else is there to open.
    expect(screen.queryByTestId('other-purchases')).toBeNull();
    await fireEvent.press(screen.getByTestId('back-button'));
    await wait(500);
    expect(rowSays('settings-purchases')).toBe('Köp och kvitton, 349 kr, 20 december 2026');
  });

  it('opens an earlier purchase in the place of the latest one, and the latest again', async () => {
    bought = [threeMonths, month];
    await openReceipts();
    expect(screen.getByRole('header', { name: 'Dina köp' })).toBeOnTheScreen();
    expect(says('other-purchases')).toEqual(['Tidigare köp', '1 månad', '199 kr, 1 juli 2026']);

    await fireEvent.press(screen.getByTestId('purchase-0'));
    expect(says('receipt')).toEqual([
      'Teoriproffs',
      'Kvitto',
      'Betalt',
      'Hela vägen, 1 månad',
      'Gällde till och med 1 augusti 2026',
      'Köpt',
      '1 juli 2026, 14:32',
      'Betalsätt',
      'På webben',
      'Köpnummer',
      '58D0 E4B7',
      'Totalt',
      '199 kr',
      'Varav moms 25 %: 39,80 kr',
    ]);
    // The latest one is not earlier than this one.
    expect(says('other-purchases')).toEqual(['Andra köp', '3 månader', '349 kr, 20 december 2026']);

    await fireEvent.press(screen.getByTestId('purchase-0'));
    expect(says('receipt')).toContain('Hela vägen, 3 månader');
    expect(says('other-purchases')[0]).toBe('Tidigare köp');
  });

  it('says that a purchase waits, and gives its receipt when someone has approved it', async () => {
    bought = [waiting];
    await start('/settings');
    expect(rowSays('settings-purchases')).toBe('Köp och kvitton, Väntar på godkännande');
    expect(rowSays('settings-whole-way')).toBe(
      'Du har gratisversionen, Köpet väntar på godkännande',
    );
    await fireEvent.press(screen.getByTestId('settings-purchases'));
    await wait(1000);
    expect(says('receipt')).toEqual([
      'Teoriproffs',
      'Kvitto',
      'Väntar',
      'Hela vägen, 3 månader',
      'Kvittot kommer när köpet är godkänt',
      'Beställt',
      '20 december 2026, 00:29',
      'Betalsätt',
      'Google Play',
      'Köpnummer',
      '7F3A 21C9',
      'Totalt',
      '349 kr',
      'Varav moms 25 %: 69,80 kr',
    ]);
    expect(screen.queryByTestId('keep-receipt')).toBeNull();

    // The page asks for itself, without a press.
    bought = [{ ...threeMonths, id: 'waiting', soldBy: 'google-play' }];
    await wait(6000);
    expect(says('receipt')).toContain('Betalt');
    expect(says('receipt')).toContain('20 december 2026, 00:30');
    expect(screen.getByTestId('keep-receipt')).toBeOnTheScreen();
  });

  it('says on which day the money came back', async () => {
    bought = [refunded];
    await start('/settings');
    expect(rowSays('settings-purchases')).toBe('Köp och kvitton, Återbetalt 22 december 2026');
    await fireEvent.press(screen.getByTestId('settings-purchases'));
    await wait(1000);
    const receipt = says('receipt');
    expect(receipt[2]).toBe('Återbetalt');
    expect(receipt[4]).toBe('Gällde till och med 22 december 2026');
    expect(receipt.at(-1)).toBe('Återbetalt 22 december 2026');
  });

  it('says that no money was drawn in a test', async () => {
    bought = [{ ...threeMonths, soldBy: 'Testservern', test: true }];
    await openReceipts();
    const receipt = says('receipt');
    expect(receipt[2]).toBe('Test');
    expect(receipt).toContain('Testservern');
    expect(receipt.at(-1)).toBe('Inga pengar drogs');
  });
});

describe('TC-APP-271 the receipt as a file (SWR-APP-330, SWR-APP-331)', () => {
  /** The texts of the file, line by line, with plain spaces. */
  function fileSays(): string[] {
    const { html = '' } = print.mock.calls.at(-1)?.[0] ?? {};
    return plain(html.slice(html.indexOf('<body>')))
      .replace(/<(br|\/div|\/small|\/span|\/p|\/h\d)>/g, '\n')
      .replace(/<[^>]*>/g, '')
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line !== '');
  }

  it('gives the phone a PDF with the receipt and what the buyer agreed to', async () => {
    bought = [threeMonths];
    await openReceipts();
    await press('Ladda ner kvitto');
    await wait(500);
    // One page of A4, in points.
    expect(print).toHaveBeenCalledWith(expect.objectContaining({ width: 595, height: 842 }));
    expect([...mockFiles]).toEqual([
      ['file:///cache/Kvitto Teoriproffs 2026-12-20.pdf', 'base64:JVBERi0='],
    ]);
    expect(share).toHaveBeenCalledTimes(1);
    expect(share).toHaveBeenCalledWith(
      'file:///cache/Kvitto Teoriproffs 2026-12-20.pdf',
      expect.objectContaining({ mimeType: 'application/pdf', UTI: 'com.adobe.pdf' }),
    );
    expect(fileSays()).toEqual([
      'Teoriproffs',
      'Kvitto',
      'Säljare',
      'Teoriproffs',
      'Köpare',
      'elin@exempel.se',
      'Köpnummer',
      '7F3A 21C9',
      '20 december 2026',
      'kl. 00:30',
      'Hela vägen, bil, 3 månader',
      '279,20 kr',
      'Till och med 20 mars 2027',
      'Moms 25 %',
      '69,80 kr',
      'Totalt',
      '349,00 kr',
      'Betalt med App Store den 20 december 2026 kl. 00:30.',
      'Det här gäller',
      'Köpet betalas en gång och förnyas inte.',
      'Du ville börja direkt och vet att ångerrätten på 14 dagar då inte gäller.',
      'Garantin ger 60 dagar gratis om du var provklar men inte klarade provet.',
    ]);
  });

  it('gives the file of the purchase that is open, and says that a refunded one was refunded', async () => {
    bought = [refunded, month];
    await openReceipts();
    await press('Ladda ner kvitto');
    await wait(500);
    expect(fileSays()).toContain('Till och med 22 december 2026');
    expect(fileSays()).toContain('Betalt med App Store den 20 december 2026 kl. 00:30.');
    expect(fileSays()).toContain('Återbetalt den 22 december 2026.');

    await fireEvent.press(screen.getByTestId('purchase-0'));
    await press('Ladda ner kvitto');
    await wait(500);
    expect(share).toHaveBeenLastCalledWith(
      'file:///cache/Kvitto Teoriproffs 2026-07-01.pdf',
      expect.anything(),
    );
    expect(fileSays()).toContain('Betalt på webben den 1 juli 2026 kl. 14:32.');
  });

  it('says in the file of a test that no money was drawn', async () => {
    bought = [{ ...threeMonths, soldBy: 'Testservern', test: true }];
    await openReceipts();
    await press('Ladda ner kvitto');
    await wait(500);
    expect(fileSays()).toContain('Betalt med Testservern den 20 december 2026 kl. 00:30.');
    expect(fileSays()).toContain('Ett testköp. Inga pengar drogs.');
  });

  it('makes one file at a time, says when it could not, and makes it at the next press', async () => {
    bought = [threeMonths];
    await openReceipts();
    let fail: (error: Error) => void = () => undefined;
    print.mockImplementationOnce(
      () =>
        new Promise((_, reject) => {
          fail = reject;
        }),
    );
    await press('Ladda ner kvitto');
    const working = screen.getByRole('button', { name: 'Kvittot görs' });
    await fireEvent.press(working);
    expect(print).toHaveBeenCalledTimes(1);
    await act(() => {
      fail(new Error('No room on the device.'));
    });
    expect(screen.getByText('Kvittot gick inte att göra. Försök igen.')).toBeOnTheScreen();
    expect(share).not.toHaveBeenCalled();

    await press('Ladda ner kvitto');
    await wait(500);
    expect(share).toHaveBeenCalledTimes(1);
    expect(screen.queryByText('Kvittot gick inte att göra. Försök igen.')).toBeNull();
  });
});

describe('TC-APP-272 purchases without a connection (SWR-APP-332)', () => {
  /** Takes the connection away: the test server, which is all that the app reaches, does not answer. */
  function offline() {
    jest.spyOn(testServer, 'sharedTestServer').mockReturnValue({
      url: testServer.testServerUrl,
      fetch: () => Promise.reject(new TypeError('Network request failed')),
    });
  }

  it('opens the receipt and makes its file without a connection', async () => {
    bought = [threeMonths];
    await start('/settings');
    expect(screen.getByTestId('settings-purchases')).toBeOnTheScreen();
    await screen.unmount();

    offline();
    await openReceipts();
    expect(says('receipt')).toContain('7F3A 21C9');
    await press('Ladda ner kvitto');
    await wait(500);
    expect(share).toHaveBeenCalledTimes(1);
  });

  it('never shows them to another account on the same phone, or to nobody', async () => {
    bought = [threeMonths];
    await start('/settings');
    expect(screen.getByTestId('settings-purchases')).toBeOnTheScreen();
    await screen.unmount();

    offline();
    signedIn('noah@exempel.se');
    await start('/settings');
    expect(screen.queryByTestId('settings-purchases')).toBeNull();
    await screen.unmount();

    secureItems().clear();
    lockAsTheApp();
    await start('/settings');
    expect(screen.queryByTestId('settings-purchases')).toBeNull();
  }, 20_000);
});

describe('TC-APP-273 the receipt of the store (SWR-APP-333)', () => {
  it.each([
    ['app-store', 'Se köpet i App Store', 'https://reportaproblem.apple.com'],
    ['google-play', 'Se köpet i Google Play', 'https://play.google.com/store/account/orderhistory'],
  ])('leads from a purchase in %s to the purchases of the store', async (soldBy, link, page) => {
    const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    bought = [{ ...threeMonths, soldBy }];
    await openReceipts();
    await fireEvent.press(screen.getByRole('link', { name: link }));
    expect(openURL).toHaveBeenCalledWith(page);
  });

  it('leads nowhere from a purchase on the web', async () => {
    bought = [month];
    await openReceipts();
    expect(screen.queryByTestId('receipt-in-store')).toBeNull();
    expect(screen.queryByRole('link')).toBeNull();
  });
});
