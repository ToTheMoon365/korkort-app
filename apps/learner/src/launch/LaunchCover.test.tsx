// The launch screen (S29, SWR-APP-150). The stand-in for Reanimated ends
// each animation at once (src/test/setup.ts). A test that needs the cover to
// stay holds the animations, as on a device while they run.
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import * as SplashScreen from 'expo-splash-screen';
import { Text } from 'react-native';
import * as Reanimated from 'react-native-reanimated';

import appJson from '../../app.json';
import { markBadge } from '../design/BrandMark';
import { launchColours } from '../design/tokens';

import { LaunchCover, markSize, useLaunched } from './LaunchCover';

/** The screen below the cover, which says whether the launch screen has handed over. */
function FirstScreen() {
  return <Text>{useLaunched() ? 'Handed over' : 'Covered'}</Text>;
}

async function launch() {
  await render(
    <LaunchCover>
      <FirstScreen />
    </LaunchCover>,
  );
}

/** Screen readers skip the cover, so the queries must include hidden elements to find it. */
const hidden = { includeHiddenElements: true };

type End = (finished?: boolean) => void;

/** Holds the animations, as on a device while they run, and gives their end callbacks. */
function holdAnimations(): End[] {
  const ends: End[] = [];
  jest.spyOn(Reanimated, 'withTiming').mockImplementation(((
    value: unknown,
    _config?: unknown,
    callback?: End,
  ) => {
    if (callback !== undefined) ends.push(callback);
    return value;
  }) as typeof Reanimated.withTiming);
  return ends;
}

/** The duration that an animation was given. */
function durationOf(config: unknown): number {
  return (config as { duration: number }).duration;
}

beforeEach(() => {
  jest.clearAllMocks();
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('the launch screen (SWR-APP-150)', () => {
  it('TC-APP-116 covers the start with the mark, then hands over to the first screen', async () => {
    const ends = holdAnimations();
    await launch();
    expect(SplashScreen.hide).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('launch-mark', hidden)).toBeOnTheScreen();
    expect(screen.getByText('Covered')).toBeOnTheScreen();

    await act(() => {
      for (const end of ends) end(true);
    });
    expect(screen.queryByTestId('launch-screen', hidden)).not.toBeOnTheScreen();
    expect(screen.getByText('Handed over')).toBeOnTheScreen();
  });

  it('TC-APP-116 pops the check onto the card and fades into the first screen within 0.7 s', async () => {
    const timing = jest.spyOn(Reanimated, 'withTiming');
    const delay = jest.spyOn(Reanimated, 'withDelay');
    await launch();
    // The badge grows to its size, the check draws to its end, and the cover fades out.
    expect(timing.mock.calls.map(([value]) => value)).toEqual([markBadge.r, 0, 0]);
    expect(delay).toHaveBeenCalledTimes(2);
    const [badgeMs = 0, checkMs = 0, fadeMs = 0] = timing.mock.calls.map(([, config]) =>
      durationOf(config),
    );
    const [checkDelay = 0, fadeDelay = 0] = delay.mock.calls.map(([ms]) => ms);
    // The mark is whole before the cover starts to fade.
    expect(badgeMs).toBeLessThanOrEqual(fadeDelay);
    expect(checkDelay + checkMs).toBeLessThanOrEqual(fadeDelay);
    expect(fadeDelay + fadeMs).toBeLessThanOrEqual(700);
    expect(screen.getByText('Handed over')).toBeOnTheScreen();
  });

  it('TC-APP-116 only fades when the device asks for reduced motion', async () => {
    jest.spyOn(Reanimated, 'useReducedMotion').mockReturnValue(true);
    const timing = jest.spyOn(Reanimated, 'withTiming');
    const delay = jest.spyOn(Reanimated, 'withDelay');
    await launch();
    expect(timing.mock.calls.map(([value]) => value)).toEqual([0]);
    expect(delay.mock.calls[0]?.[0]).toBe(0);
    expect(screen.getByText('Handed over')).toBeOnTheScreen();
  });

  it('TC-APP-116 hands over at a tap, and screen readers skip it', async () => {
    holdAnimations();
    await launch();
    const cover = screen.getByTestId('launch-screen', hidden);
    expect(cover).toHaveProp('importantForAccessibility', 'no-hide-descendants');
    expect(cover).toHaveProp('accessibilityElementsHidden', true);

    await fireEvent(cover, 'touchStart');
    expect(screen.queryByTestId('launch-screen', hidden)).not.toBeOnTheScreen();
    expect(screen.getByText('Handed over')).toBeOnTheScreen();
  });

  it('TC-APP-116 gives the native splash screen the colours and the size of the launch screen', () => {
    const plugins = appJson.expo.plugins as unknown[];
    const entry = plugins.find(
      (plugin) => Array.isArray(plugin) && plugin[0] === 'expo-splash-screen',
    ) as [string, SplashConfig] | undefined;
    const config = entry?.[1];
    expect(config?.backgroundColor).toBe(launchColours.light.background);
    expect(config?.dark.backgroundColor).toBe(launchColours.dark.background);
    expect(config?.imageWidth).toBe(markSize);
    expect(config?.dark.image).toBe(config?.image);
  });
});

interface SplashConfig {
  backgroundColor: string;
  image: string;
  imageWidth: number;
  dark: { backgroundColor: string; image: string };
}
