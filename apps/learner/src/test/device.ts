// Helpers that set up the device for a test: its language, the stored
// choice of interface language and the local store.
import { jest } from '@jest/globals';
import { getLocales, type Locale } from 'expo-localization';
import { deleteDatabaseSync } from 'expo-sqlite';
import * as SecureStore from 'expo-secure-store';
import Storage from 'expo-sqlite/kv-store';

import { openStore, storeName } from '../store/StoreProvider';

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

/** Removes the local store with its releases and answers, as on a new install. */
export function deleteStore() {
  deleteDatabaseSync(storeName);
}

/**
 * Makes the app behave as a development build, as the tests do by default,
 * or as a production build, where `__DEV__` is false. A production build
 * also carries no bundled release.
 */
export function setDevelopmentBuild(development: boolean) {
  Object.assign(globalThis, { __DEV__: development });
}
