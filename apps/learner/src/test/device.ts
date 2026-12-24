// Helpers that set up the device for a test: its language, the stored
// choice of interface language and the local store.
import { jest } from '@jest/globals';
import { getLocales, type Locale } from 'expo-localization';
import * as SecureStore from 'expo-secure-store';
import Storage from 'expo-sqlite/kv-store';

import { deleteStoresFromDevice, openStore } from '../store/StoreProvider';

/** Sets the language of the device, for example 'so' or 'de'. */
export function setDeviceLanguage(languageCode: string, textDirection: 'ltr' | 'rtl' = 'ltr') {
  const locale: Locale = {
    languageTag: languageCode,
    languageCode,
    languageScriptCode: null,
    regionCode: null,
    languageRegionCode: null,
    currencyCode: null,
    currencySymbol: null,
    languageCurrencyCode: null,
    languageCurrencySymbol: null,
    decimalSeparator: null,
    digitGroupingSeparator: null,
    textDirection,
    measurementSystem: null,
    temperatureUnit: null,
  };
  jest.mocked(getLocales).mockReturnValue([locale]);
}

/**
 * Lets the app's own check decide what is open, by the account and its
 * entitlements, until clearStoredChoices(). Without it, the learner of a test
 * without an API address has access to the whole package (setup.ts).
 */
export function lockAsTheApp() {
  secureItems().set('test.locks', 'on');
}

/** Forgets the stored choices and the session, as on a new install. */
export function clearStoredChoices() {
  Storage.clearSync();
  secureItems().clear();
}

/** The items in secure storage, from the mock in setup.ts. */
export function secureItems(): Map<string, string> {
  return (SecureStore as unknown as { mockItems: Map<string, string> }).mockItems;
}

/**
 * Gives the device an entitlement to a package, as a sync with the API
 * brings it (SWR-APP-100): by default to the test package until the end
 * of 2099.
 */
export function grantAccess(packageId = 'test', endsOn = '2099-12-31') {
  openStore().runSync('INSERT INTO entitlements (package, ends_on) VALUES (?, ?)', [
    packageId,
    endsOn,
  ]);
}

/** Removes the local stores with their releases and answers, as on a new install and as the app's own reset does. */
export function deleteStore() {
  deleteStoresFromDevice(['teoriproffs.db', 'teoriproffs-2.db', 'teoriproffs-3.db']);
}

/**
 * Makes the app behave as a development build, as the tests do by default,
 * or as a production build, where `__DEV__` is false. A production build
 * also carries no bundled release.
 */
export function setDevelopmentBuild(development: boolean) {
  Object.assign(globalThis, { __DEV__: development });
}
