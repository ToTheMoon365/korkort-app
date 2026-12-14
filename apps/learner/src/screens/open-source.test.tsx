// The open-source notices, opened from the settings through the app's real
// layout and router. The system test case TC-APP-108 compares the list with
// the packages and native libraries of a build on a device.
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';

import RootLayout from '../../app/_layout';
import type { Language } from '../i18n/languages';
import ar from '../i18n/texts/ar.json';
import en from '../i18n/texts/en.json';
import so from '../i18n/texts/so.json';
import sv from '../i18n/texts/sv.json';
import native from '../legal/native-libraries.json';
import notices from '../legal/open-source.json';
import { clearStoredChoices, setDeviceLanguage } from '../test/device';

import { OpenSourceScreen } from './OpenSourceScreen';
import { SettingsScreen } from './SettingsScreen';
import { StartScreen } from './StartScreen';

const routes = {
  _layout: RootLayout,
  index: StartScreen,
  settings: SettingsScreen,
  'open-source': OpenSourceScreen,
};

const texts = { sv, en, ar, so };

const nativeTexts: Record<string, string> = native.texts;

/**
 * The npm packages, and then the native libraries of the Android build with
 * their licence texts and, after them, the notices of their NOTICE files.
 */
const allNotices = [
  ...notices,
  ...native.libraries.map((library) => ({
    ...library,
    text: [library.text, library.notice]
      .map((key) => (key === undefined ? '' : (nativeTexts[key] ?? '')))
      .filter((text) => text !== '')
      .join('\n\n'),
  })),
];

function noticeOf(name: string) {
  const notice = allNotices.find((candidate) => candidate.name === name);
  if (notice === undefined) throw new Error(`The notices do not name ${name}.`);
  return notice;
}

/** The line under a package's name, written out here to check the translations. */
const versionLines: Record<Language, (version: string, licence: string) => string> = {
  sv: (version, licence) => `Version ${version} · Licens: ${licence}`,
  en: (version, licence) => `Version ${version} · Licence: ${licence}`,
  ar: (version, licence) => `الإصدار ${version} · الترخيص: ${licence}`,
  so: (version, licence) => `Nuqulka ${version} · Ruqsadda: ${licence}`,
};

/** The accessible name of a package's row in the interface language. */
function rowName(name: string, language: Language = 'sv') {
  const notice = noticeOf(name);
  return `${notice.name} ${versionLines[language](notice.version, notice.licence)}`;
}

// The screen renders more than 200 rows, which takes a few hundred
// milliseconds alone and several seconds when every test file runs at once
// on a CI runner, beyond Jest's usual 5 seconds.
jest.setTimeout(20_000);

beforeEach(() => {
  clearStoredChoices();
  setDeviceLanguage('sv');
});

describe('open-source notices (SWR-APP-142)', () => {
  it('opens from the settings and lists every package with its version and licence', async () => {
    await renderRouter(routes, { initialUrl: '/' });
    await fireEvent.press(screen.getByRole('button', { name: 'Inställningar' }));

    expect(screen.getByRole('header', { name: 'Om appen' })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('link', { name: 'Öppen källkod' }));

    expect(screen.getByRole('header', { name: 'Öppen källkod' })).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'Bibliotek i Android-appen' })).toBeOnTheScreen();
    expect(notices.length).toBeGreaterThan(0);
    expect(native.libraries.length).toBeGreaterThan(0);
    // One query for all rows, in the order of the list, because a query by
    // name for each of the 200 rows takes too long.
    const rows = screen.getAllByRole('button', { name: / · Licens: / });
    expect(rows).toHaveLength(allNotices.length);
    allNotices.forEach((notice, index) => {
      expect(rows[index]).toHaveAccessibleName(rowName(notice.name));
      expect(rows[index]).toBeCollapsed();
    });
  });

  it("shows the licence texts of the Android build's native libraries", async () => {
    await renderRouter(routes, { initialUrl: '/open-source' });
    const reactAndroid = noticeOf('com.facebook.react:react-android');
    const androidx = allNotices.find((notice) => notice.name.startsWith('androidx.'));
    if (androidx === undefined) throw new Error('The native libraries name no AndroidX library.');

    await fireEvent.press(screen.getByRole('button', { name: rowName(reactAndroid.name) }));
    await fireEvent.press(screen.getByRole('button', { name: rowName(androidx.name) }));

    expect(screen.getByText(reactAndroid.text)).toHaveTextContent(/Copyright \(c\) Meta Platforms/);
    expect(androidx.licence).toBe('Apache-2.0');
    expect(screen.getAllByText(androidx.text)[0]).toHaveTextContent(
      /Apache License\s+Version 2\.0/,
    );
  });

  it('shows the notices of the NOTICE files of a native library after its licence text', async () => {
    await renderRouter(routes, { initialUrl: '/open-source' });
    const withNotice = native.libraries.filter((library) => library.notice !== undefined);
    const commonsIo = noticeOf('commons-io:commons-io');

    expect(withNotice.length).toBeGreaterThan(0);
    await fireEvent.press(screen.getByRole('button', { name: rowName(commonsIo.name) }));

    expect(screen.getByText(commonsIo.text)).toHaveTextContent(
      /Apache License\s+Version 2\.0[\s\S]+Apache Commons IO\s+Copyright/,
    );
  });

  it('shows the full licence text of a package when the learner opens it, and hides it again', async () => {
    await renderRouter(routes, { initialUrl: '/open-source' });
    const react = noticeOf('react');
    const row = screen.getByRole('button', { name: rowName('react') });

    expect(screen.queryByText(react.text)).not.toBeOnTheScreen();

    await fireEvent.press(row);

    expect(row).toBeExpanded();
    expect(screen.getByText(react.text)).toBeOnTheScreen();
    expect(screen.getByText(react.text)).toHaveTextContent(/Copyright \(c\) Meta Platforms/);

    await fireEvent.press(row);

    expect(row).toBeCollapsed();
    expect(screen.queryByText(react.text)).not.toBeOnTheScreen();
  });

  it('keeps several licence texts open at once', async () => {
    await renderRouter(routes, { initialUrl: '/open-source' });

    await fireEvent.press(screen.getByRole('button', { name: rowName('react') }));
    await fireEvent.press(screen.getByRole('button', { name: rowName('expo') }));

    expect(screen.getByText(noticeOf('react').text)).toBeOnTheScreen();
    expect(screen.getByText(noticeOf('expo').text)).toBeOnTheScreen();
  });

  it.each([
    ['sv', 'Öppen källkod'],
    ['en', 'Open-source software'],
    ['ar', 'البرمجيات مفتوحة المصدر'],
    ['so', 'Barnaamijyada il-furan'],
  ] as const)('shows its own texts in the interface language: %s', async (language, title) => {
    setDeviceLanguage(language, language === 'ar' ? 'rtl' : 'ltr');
    await renderRouter(routes, { initialUrl: '/open-source' });
    const own = texts[language].openSource;

    expect(screen.getByRole('header', { name: title })).toBeOnTheScreen();
    expect(screen.getByText(own.intro)).toBeOnTheScreen();
    expect(screen.getByText(own.originalLanguage)).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: own.nativeTitle })).toBeOnTheScreen();
    expect(screen.getByText(own.nativeIntro)).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: rowName('react', language) })).toBeOnTheScreen();
  });
});

describe('open-source notices in Arabic (SWR-APP-060, SWR-APP-061)', () => {
  it('lays the screen out from right to left and writes the licence texts from left to right', async () => {
    setDeviceLanguage('ar', 'rtl');
    await renderRouter(routes, { initialUrl: '/' });
    await fireEvent.press(screen.getByRole('button', { name: 'الإعدادات' }));

    expect(screen.getByTestId('open-source-chevron', { includeHiddenElements: true })).toHaveStyle({
      transform: [{ scaleX: -1 }],
    });

    await fireEvent.press(screen.getByRole('link', { name: 'البرمجيات مفتوحة المصدر' }));
    await fireEvent.press(screen.getByRole('button', { name: rowName('react', 'ar') }));

    expect(screen.getByTestId('screen')).toHaveStyle({ direction: 'rtl' });
    expect(screen.getByText('react')).toHaveStyle({ direction: 'ltr', writingDirection: 'ltr' });
    expect(screen.getByText(noticeOf('react').text)).toHaveStyle({
      direction: 'ltr',
      writingDirection: 'ltr',
    });
  });
});
