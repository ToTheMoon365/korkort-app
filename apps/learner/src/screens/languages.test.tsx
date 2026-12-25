// The interface language and the reading direction across the app's screens,
// rendered with the real layout and router. The system test cases TC-APP-044
// and TC-APP-046 check the same on a device.
import { beforeEach, describe, expect, it } from '@jest/globals';
import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { StyleSheet, type ViewStyle } from 'react-native';

import RootLayout from '../../app/_layout';
import type { Language } from '../i18n/languages';
import { clearStoredChoices, setDeviceLanguage } from '../test/device';
import { choose, leaveSettings, openSettings, rowSays } from '../test/settings';
import { isTextOf, shownTexts } from '../test/texts';

import { SettingsScreen } from './SettingsScreen';
import { StartScreen } from './StartScreen';

const routes = { _layout: RootLayout, index: StartScreen, settings: SettingsScreen };

async function startApp() {
  return renderRouter(routes, { initialUrl: '/' });
}

function expectEveryTextIn(language: Language) {
  const isText = isTextOf(language);
  // The next step on Home names a moment of the package in the content's language.
  const content = screen.queryByTestId('next-step-title')?.props.children as string | undefined;
  const shown = shownTexts().filter((text) => text !== content);
  expect(shown.length).toBeGreaterThan(0);
  expect(shown.filter((text) => !isText(text))).toEqual([]);
}

/** The icons are decoration, which screen readers skip. */
function icon(testID: string) {
  return screen.getByTestId(testID, { includeHiddenElements: true });
}

/** The arrow in the back button, which turns with the reading direction. */
function backArrow() {
  const [arrow] = screen
    .getByTestId('back-button')
    .queryAll(
      (part) =>
        StyleSheet.flatten(part.props.style as ViewStyle | undefined)?.transform !== undefined,
    );
  return arrow;
}

/** Chooses the interface language. The settings also offer a secondary language (D-117). */
async function chooseLanguage(language: Language) {
  await choose('settings-language', `language-${language}`);
}

beforeEach(() => {
  clearStoredChoices();
  setDeviceLanguage('sv');
});

describe('interface language (SWR-APP-058)', () => {
  it('starts in the device language when the device is set to Somali', async () => {
    setDeviceLanguage('so');
    await startApp();

    expect(screen.getByText('Weli imtixaan ma aadan ballansan')).toBeOnTheScreen();
    expectEveryTextIn('so');
  });

  it('starts in Swedish when the device is set to German', async () => {
    setDeviceLanguage('de');
    await startApp();

    expect(screen.getByText('Inget prov bokat än')).toBeOnTheScreen();
    expectEveryTextIn('sv');
  });

  it('shows every text in Arabic after the learner chooses Arabic in the settings', async () => {
    setDeviceLanguage('de');
    await startApp();
    await openSettings();
    await chooseLanguage('ar');

    expect(screen.getByRole('header', { name: 'الإعدادات' })).toBeOnTheScreen();
    expectEveryTextIn('ar');

    expect(screen.getByRole('button', { name: /رجوع/ })).toBeOnTheScreen();
    await leaveSettings();

    expect(screen.getByText('لم تحجز اختبارًا بعد')).toBeOnTheScreen();
    expectEveryTextIn('ar');
  });

  it('marks the chosen language as checked', async () => {
    await startApp();
    await openSettings();

    expect(rowSays('settings-language')).toBe('Appens språk, Svenska');
    await fireEvent.press(screen.getByTestId('settings-language'));
    expect(screen.getByTestId('language-sv')).toBeChecked();
    await fireEvent.press(screen.getByTestId('language-so'));

    expect(screen.getByTestId('language-so')).toBeChecked();
    expect(screen.getByTestId('language-sv')).not.toBeChecked();
    expect(rowSays('settings-language')).toMatch(/, Soomaali$/);
  });

  it("keeps the learner's choice when the app starts again, whatever the device language", async () => {
    setDeviceLanguage('so');
    const first = await startApp();
    await openSettings();
    await chooseLanguage('en');
    await first.unmount();

    await startApp();

    expect(screen.getByText('No test booked yet')).toBeOnTheScreen();
    expectEveryTextIn('en');
  });

  it('names each language in the language itself and in the interface language', async () => {
    await startApp();
    await openSettings();

    await fireEvent.press(screen.getByTestId('settings-language'));
    expect(screen.getByRole('radio', { name: 'العربية, Arabiska' })).toBeOnTheScreen();
    expect(screen.getByRole('radio', { name: 'Soomaali, Somaliska' })).toBeOnTheScreen();
    expect(screen.getByRole('radio', { name: 'Svenska' })).toBeOnTheScreen();
  });
});

describe('right-to-left interface (SWR-APP-060)', () => {
  it('lays out every screen from right to left with Arabic', async () => {
    setDeviceLanguage('ar', 'rtl');
    await startApp();

    expect(screen.getByTestId('home')).toHaveStyle({ direction: 'rtl' });
    expect(icon('door-plan-chevron')).toHaveStyle({ transform: [{ scaleX: -1 }] });

    await openSettings();

    expect(screen.getByTestId('settings-page')).toHaveStyle({ direction: 'rtl' });
    expect(backArrow()).toHaveStyle({ transform: [{ scaleX: -1 }] });
  });

  it('lays out every screen from left to right with the other languages', async () => {
    await startApp();

    expect(screen.getByTestId('home')).toHaveStyle({ direction: 'ltr' });
    expect(icon('door-plan-chevron')).toHaveStyle({ transform: [{ scaleX: 1 }] });
  });

  it('mirrors the screen at once when the learner switches between Swedish and Arabic', async () => {
    await startApp();
    await openSettings();
    await chooseLanguage('ar');

    expect(screen.getByTestId('settings-page')).toHaveStyle({ direction: 'rtl' });
    expect(backArrow()).toHaveStyle({ transform: [{ scaleX: -1 }] });

    await chooseLanguage('sv');

    expect(screen.getByTestId('settings-page')).toHaveStyle({ direction: 'ltr' });
    expect(backArrow()).toHaveStyle({ transform: [{ scaleX: 1 }] });
  });
});
