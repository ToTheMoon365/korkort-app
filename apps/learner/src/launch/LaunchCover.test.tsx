// The launch screen (S29, SWR-APP-150). The stand-in for Reanimated ends
// each animation at once (src/test/setup.ts). A test that needs the cover to
// stay holds the animations, as on a device while they run, and a test of
// the timeline records when each animation starts and ends.
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import * as SplashScreen from 'expo-splash-screen';
import { Text } from 'react-native';
import * as Reanimated from 'react-native-reanimated';

import appJson from '../../app.json';
import { wordmarkLetters } from '../design/BrandWordmark';
import { colours } from '../design/tokens';
import { LanguageProvider } from '../i18n/LanguageProvider';
import { clearStoredChoices, setDeviceLanguage } from '../test/device';

import { LaunchCover, launchLayout, letterTime, useLaunched } from './LaunchCover';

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

/** One animation of the timeline: when it starts and ends after the cover appears, in ms. */
interface Step {
  start: number;
  end: number;
  /** Whether the animation hands over to the first screen when it ends. */
  handsOver: boolean;
  /** Whether the animation is part of another one. */
  inner: boolean;
}

/** Records the timeline, and gives the animations that the cover starts. */
function recordTimeline(): () => Step[] {
  const steps: Step[] = [];
  const add = (start: number, end: number, handsOver: boolean): Step => {
    const step = { start, end, handsOver, inner: false };
    steps.push(step);
    return step;
  };
  jest
    .spyOn(Reanimated, 'withTiming')
    .mockImplementation(((_value: unknown, config?: { duration?: number }, callback?: End) =>
      add(
        0,
        config?.duration ?? 300,
        callback !== undefined,
      )) as unknown as typeof Reanimated.withTiming);
  jest.spyOn(Reanimated, 'withDelay').mockImplementation(((delay: number, animation: Step) => {
    animation.inner = true;
    return add(delay + animation.start, delay + animation.end, animation.handsOver);
  }) as unknown as typeof Reanimated.withDelay);
  jest.spyOn(Reanimated, 'withSequence').mockImplementation(((...animations: Step[]) => {
    let end = 0;
    for (const animation of animations) {
      animation.inner = true;
      end += animation.end;
    }
    return add(
      animations[0]?.start ?? 0,
      end,
      animations.some((animation) => animation.handsOver),
    );
  }) as unknown as typeof Reanimated.withSequence);
  return () => steps.filter((step) => !step.inner);
}

/** The one animation that hands over to the first screen, and the ones that run before it. */
function beforeFade(steps: Step[]): { fade: Step; moving: Step[] } {
  const [fade, ...others] = steps.filter((step) => step.handsOver);
  expect(others).toHaveLength(0);
  if (fade === undefined) throw new Error('No animation hands over to the first screen');
  return { fade, moving: steps.filter((step) => step.start < fade.start) };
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
  it('TC-APP-116 covers the start with the mark, then hands over to the first screen', async () => {
    const ends = holdAnimations();
    await launch();
    expect(SplashScreen.hide).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('launch-mark', hidden)).toBeOnTheScreen();
    expect(screen.getByTestId('brand-wordmark', hidden)).toBeOnTheScreen();
    expect(
      screen.getByText('Appen som hjälper dig att klara kunskapsprovet', hidden),
    ).toBeOnTheScreen();
    expect(screen.getByText('Covered')).toBeOnTheScreen();

    await act(() => {
      for (const end of ends) end(true);
    });
    expect(screen.queryByTestId('launch-screen', hidden)).not.toBeOnTheScreen();
    expect(screen.getByText('Handed over')).toBeOnTheScreen();
  });

  it('TC-APP-116 builds the whole mark, holds it still for 2 s, then fades within 5 s', async () => {
    const timeline = recordTimeline();
    await launch();
    const steps = timeline();
    const { fade, moving } = beforeFade(steps);
    // What moves before the fade has ended 2 s before it, so the finished screen stands still.
    expect(fade.start - Math.max(...moving.map((step) => step.end))).toBeGreaterThanOrEqual(2000);
    expect(Math.max(...steps.map((step) => step.end))).toBe(fade.end);
    expect(fade.end).toBeLessThanOrEqual(5000);
  });

  it('TC-APP-116 brings the wordmark in letter by letter, the last letter as the mark is whole', async () => {
    const timeline = recordTimeline();
    await launch();
    expect(wordmarkLetters.map((shape) => shape.letter).join('')).toBe('kortklar');
    expect(screen.getAllByTestId('wordmark-letter', hidden)).toHaveLength(wordmarkLetters.length);
    const { moving } = beforeFade(timeline());
    const times = wordmarkLetters.map((_, index) => letterTime(index, wordmarkLetters.length));
    for (const time of times) expect(moving).toContainEqual(expect.objectContaining(time));
    // Each letter starts after the one before it.
    const starts = times.map((time) => time.start);
    expect(starts).toEqual([...new Set(starts)].sort((a, b) => a - b));
    // The last letter lands as the rest of the mark ends, so nothing waits for the wordmark.
    const end = Math.max(...moving.map((step) => step.end));
    expect(times.at(-1)?.end).toBe(end);
    expect(moving.filter((step) => step.end === end).length).toBeGreaterThan(1);
  });

  it('TC-APP-116 shows everything at once, holds it 2 s and fades when the device asks for reduced motion', async () => {
    jest.spyOn(Reanimated, 'useReducedMotion').mockReturnValue(true);
    const timeline = recordTimeline();
    await launch();
    const steps = timeline();
    expect(steps).toHaveLength(1);
    expect(steps[0]?.handsOver).toBe(true);
    // The whole mark stands still for 2 s before the fade.
    expect(steps[0]?.start).toBeGreaterThanOrEqual(2000);
  });

  it('TC-APP-116 says what the app is for in the interface language', async () => {
    holdAnimations();
    setDeviceLanguage('ar');
    await launch();
    expect(
      screen.getByText('التطبيق الذي يساعدك على النجاح في اختبار النظرية', hidden),
    ).toBeOnTheScreen();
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

  it('TC-APP-116 keeps the card close below the wave, with room for the line at the bottom, on every screen', () => {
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
      const { wave, card, mark, wordmark } = launchLayout(width, height);
      expect(wave.height).toBeLessThanOrEqual(height * 0.6);
      // The card stands below the lowest point of the wave, never on it, and not far from it.
      expect(card.top).toBeGreaterThan(wave.bottom);
      expect(card.top - wave.bottom).toBeLessThanOrEqual(32);
      expect(mark.size).toBeGreaterThanOrEqual(Math.min(200, width * 0.6));
      expect(wordmark.top).toBeGreaterThan(mark.top + mark.size / 2);
      // Below the wordmark, the line about the app has room for two lines at twice the text size.
      expect(wordmark.top + wordmark.height).toBeLessThanOrEqual(height - 140);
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
