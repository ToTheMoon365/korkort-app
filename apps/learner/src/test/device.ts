// Helpers that set up the device for a test: its language and the stored
// choice of interface language.
import { jest } from '@jest/globals';
import { getLocales, type Locale } from 'expo-localization';
import Storage from 'expo-sqlite/kv-store';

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

/** Forgets the stored choice of interface language, as on a new install. */
export function clearStoredChoices() {
  Storage.clearSync();
}
