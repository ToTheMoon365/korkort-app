// The launch screen (S29, SWR-APP-150). The stand-in for Reanimated ends
// each animation at once (src/test/setup.ts). A test that needs the cover to
// stay holds the animation, as on a device while it runs.
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import * as SplashScreen from 'expo-splash-screen';
import { Text } from 'react-native';
import * as Reanimated from 'react-native-reanimated';

import appJson from '../../app.json';
import { logoLetters } from '../design/logo';
import { colours } from '../design/tokens';
import { LanguageProvider } from '../i18n/LanguageProvider';
import { clearStoredChoices, setDeviceLanguage } from '../test/device';

import { LaunchCover, launchLogoWidth, useLaunched } from './LaunchCover';
import { logoHeight } from './LaunchLogo';
import { launchTimes } from './launchMotion';

/** The screen below the cover, which says whether the launch screen has handed over. */
function FirstScreen() {
  return <Text>{useLaunched() ? 'Handed over' : 'Covered'}</Text>;
}

async function launch() {
  await render(
    <LanguageProvider>
      <LaunchCover>
        <FirstScreen />
      </LaunchCover>
    </LanguageProvider>,
  );
}

/** Screen readers skip the cover, so the queries must include hidden elements to find it. */
const hidden = { includeHiddenElements: true };

type End = (finished?: boolean) => void;

/** Holds the launch screen's clock, as on a device while it runs, and says how it runs. */
function holdClock() {
  const runs: { to: unknown; ms: number | undefined; end: End | undefined }[] = [];
  jest.spyOn(Reanimated, 'withTiming').mockImplementation(((
    to: unknown,
    config?: { duration?: number },
    end?: End,
  ) => {
    runs.push({ to, ms: config?.duration, end });
    return to;
  }) as typeof Reanimated.withTiming);
  return runs;
}

beforeEach(() => {
  jest.clearAllMocks();
  clearStoredChoices();
  setDeviceLanguage('sv');
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('the launch screen (SWR-APP-150)', () => {
  it('TC-APP-116 covers the start with the logo, then hands over to the first screen', async () => {
    const runs = holdClock();
    await launch();
    expect(SplashScreen.hide).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('launch-mark', hidden)).toBeOnTheScreen();
    expect(screen.getByTestId('launch-name', hidden)).toBeOnTheScreen();
    expect(screen.getAllByTestId('launch-letter', hidden)).toHaveLength(logoLetters.length);
    expect(
      screen.getByText('Appen som hjälper dig att klara kunskapsprovet', hidden),
    ).toBeOnTheScreen();
    expect(screen.getByText('Covered')).toBeOnTheScreen();

    await act(() => {
      for (const { end } of runs) end?.(true);
    });
    expect(screen.queryByTestId('launch-screen', hidden)).not.toBeOnTheScreen();
    expect(screen.getByText('Handed over')).toBeOnTheScreen();
  });

  it('TC-APP-116 runs one clock from the start of the motion to the end of the fade', async () => {
    const runs = holdClock();
    await launch();
    expect(runs).toHaveLength(1);
    expect(runs[0]).toMatchObject({ to: launchTimes.fade.to, ms: launchTimes.fade.to });
  });

  it('TC-APP-116 shows the finished logo at once when the device asks for reduced motion', async () => {
    jest.spyOn(Reanimated, 'useReducedMotion').mockReturnValue(true);
    const runs = holdClock();
    await launch();
    // The clock starts where the logo is done, so it stands still for 2 s and then fades.
    expect(runs).toHaveLength(1);
    expect(runs[0]).toMatchObject({
      to: launchTimes.fade.to,
      ms: launchTimes.fade.to - launchTimes.still,
    });
  });

  it('TC-APP-116 says what the app is for in the interface language', async () => {
    holdClock();
    setDeviceLanguage('ar');
    await launch();
    expect(
      screen.getByText('التطبيق الذي يساعدك على النجاح في اختبار النظرية', hidden),
    ).toBeOnTheScreen();
  });

  it('TC-APP-116 hands over at a tap, and screen readers skip it', async () => {
    holdClock();
    await launch();
    const cover = screen.getByTestId('launch-screen', hidden);
    expect(cover).toHaveProp('importantForAccessibility', 'no-hide-descendants');
    expect(cover).toHaveProp('accessibilityElementsHidden', true);

    await fireEvent(cover, 'touchStart');
    expect(screen.queryByTestId('launch-screen', hidden)).not.toBeOnTheScreen();
    expect(screen.getByText('Handed over')).toBeOnTheScreen();
  });

  it('TC-APP-116 centres the logo on one colour that fills the screen', async () => {
    holdClock();
    await launch();
    expect(screen.getByTestId('launch-screen', hidden)).toHaveStyle({
      position: 'absolute',
      top: 0,
      bottom: 0,
      left: 0,
      right: 0,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colours.background,
    });
  });

  it('TC-APP-116 fits the logo on every screen, with room for the line at the bottom', () => {
    const screens = [
      [320, 568], // a small phone
      [360, 640], // a small Android phone
      [393, 852], // a common phone
      [430, 932], // a large phone
      [673, 841], // the inner screen of a foldable
      [800, 1280], // a tablet
      [1280, 800], // a tablet on its side
    ] as const;
    for (const [width, height] of screens) {
      const logo = launchLogoWidth(width, height);
      expect(logo).toBeGreaterThanOrEqual(240);
      expect(logo).toBeLessThanOrEqual(width - 64);
      // Below the logo, the line about the app has room for two lines at twice the text size.
      expect((height + logoHeight(logo)) / 2).toBeLessThanOrEqual(height - 140);
    }
  });

  it('TC-APP-116 gives the native splash screen the background of the launch screen and the app', () => {
    const plugins = appJson.expo.plugins as unknown[];
    const entry = plugins.find(
      (plugin) => Array.isArray(plugin) && plugin[0] === 'expo-splash-screen',
    ) as [string, SplashConfig] | undefined;
    const config = entry?.[1];
    expect(config?.backgroundColor).toBe(colours.background);
    // The app has only its light appearance until WP-052, so the dark mode of the phone changes nothing.
    expect(config?.dark).toBeUndefined();
  });
});

interface SplashConfig {
  backgroundColor: string;
  image: string;
  dark?: { backgroundColor: string; image: string };
}
