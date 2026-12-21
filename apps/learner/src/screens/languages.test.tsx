// The interface language and the reading direction across the app's screens,
// rendered with the real layout and router. The system test cases TC-APP-044
// and TC-APP-046 check the same on a device.
import { beforeEach, describe, expect, it } from '@jest/globals';
import { within } from '@testing-library/react-native';
import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';

import RootLayout from '../../app/_layout';
import type { Language } from '../i18n/languages';
import { clearStoredChoices, setDeviceLanguage } from '../test/device';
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

/** The choice of interface language. The settings also offer a secondary language (D-117). */
function interfaceLanguages() {
  return within(screen.getByTestId('interface-languages'));
}

async function chooseLanguage(ownName: string) {
  await fireEvent.press(interfaceLanguages().getByRole('radio', { name: new RegExp(ownName) }));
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
    await fireEvent.press(screen.getByTestId('settings'));
    await chooseLanguage('العربية');

    expect(screen.getByRole('header', { name: 'الإعدادات' })).toBeOnTheScreen();
    expectEveryTextIn('ar');

    await fireEvent.press(screen.getByRole('button', { name: /رجوع/ }));

    expect(screen.getByText('لم تحجز اختبارًا بعد')).toBeOnTheScreen();
    expectEveryTextIn('ar');
  });

  it('marks the chosen language as checked', async () => {
    await startApp();
    await fireEvent.press(screen.getByTestId('settings'));

    expect(interfaceLanguages().getByRole('radio', { name: /Svenska/ })).toBeChecked();
    await chooseLanguage('Soomaali');

    expect(interfaceLanguages().getByRole('radio', { name: /Soomaali/ })).toBeChecked();
    expect(interfaceLanguages().getByRole('radio', { name: /Svenska/ })).not.toBeChecked();
  });

  it("keeps the learner's choice when the app starts again, whatever the device language", async () => {
    setDeviceLanguage('so');
    const first = await startApp();
    await fireEvent.press(screen.getByTestId('settings'));
    await chooseLanguage('English');
    await first.unmount();

    await startApp();

    expect(screen.getByText('No test booked yet')).toBeOnTheScreen();
    expectEveryTextIn('en');
  });

  it('names each language in the language itself and in the interface language', async () => {
    await startApp();
    await fireEvent.press(screen.getByTestId('settings'));

    expect(interfaceLanguages().getByRole('radio', { name: 'العربية Arabiska' })).toBeOnTheScreen();
    expect(
      interfaceLanguages().getByRole('radio', { name: 'Soomaali Somaliska' }),
    ).toBeOnTheScreen();
    expect(interfaceLanguages().getByRole('radio', { name: 'Svenska' })).toBeOnTheScreen();
  });
});

describe('right-to-left interface (SWR-APP-060)', () => {
  it('lays out every screen from right to left with Arabic', async () => {
    setDeviceLanguage('ar', 'rtl');
    await startApp();

    expect(screen.getByTestId('home')).toHaveStyle({ direction: 'rtl' });
    expect(icon('door-plan-chevron')).toHaveStyle({ transform: [{ scaleX: -1 }] });

    await fireEvent.press(screen.getByTestId('settings'));

    expect(screen.getByTestId('screen')).toHaveStyle({ direction: 'rtl' });
    expect(icon('back-arrow')).toHaveStyle({ transform: [{ scaleX: -1 }] });
  });

  it('lays out every screen from left to right with the other languages', async () => {
    await startApp();

    expect(screen.getByTestId('home')).toHaveStyle({ direction: 'ltr' });
    expect(icon('door-plan-chevron')).toHaveStyle({ transform: [{ scaleX: 1 }] });
  });

  it('mirrors the screen at once when the learner switches between Swedish and Arabic', async () => {
    await startApp();
    await fireEvent.press(screen.getByTestId('settings'));
    await chooseLanguage('العربية');

    expect(screen.getByTestId('screen')).toHaveStyle({ direction: 'rtl' });
    expect(icon('back-arrow')).toHaveStyle({ transform: [{ scaleX: -1 }] });

    await chooseLanguage('Svenska');

    expect(screen.getByTestId('screen')).toHaveStyle({ direction: 'ltr' });
    expect(icon('back-arrow')).toHaveStyle({ transform: [{ scaleX: 1 }] });
  });
});

describe('right-to-left content (SWR-APP-061)', () => {
  it('writes an Arabic name from right to left in a Swedish interface', async () => {
    await startApp();
    await fireEvent.press(screen.getByTestId('settings'));

    expect(screen.getByTestId('screen')).toHaveStyle({ direction: 'ltr' });
    expect(interfaceLanguages().getByText('العربية')).toHaveStyle({
      direction: 'rtl',
      writingDirection: 'rtl',
    });
    expect(interfaceLanguages().getByText('Soomaali')).toHaveStyle({
      direction: 'ltr',
      writingDirection: 'ltr',
    });
  });
});
