// The move between a question and the overview, held at shares of its way.
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';
import { Dimensions, StyleSheet, Text, type ViewStyle } from 'react-native';
import * as Reanimated from 'react-native-reanimated';
import type { SharedValue } from 'react-native-reanimated';

import { LanguageProvider } from '../i18n/LanguageProvider';
import { clearStoredChoices, setDeviceLanguage } from '../test/device';

import { LevelHeading, LevelPage } from './levels';

beforeEach(() => {
  clearStoredChoices();
  setDeviceLanguage('sv');
});

afterEach(() => {
  jest.restoreAllMocks();
});

const hidden = { includeHiddenElements: true };

/** Where a page lies and how clearly it shows, with the move from the question, 0, to the overview, 1, at `at`. */
async function heldAt(at: number) {
  const move = { get: () => at } as SharedValue<number>;
  const shown = at > 0;
  await render(
    <LanguageProvider>
      <LevelHeading place={{ move, depth: 0, shown: !shown }}>
        <Text>Fråga 12 av 70</Text>
      </LevelHeading>
      <LevelHeading place={{ move, depth: 1, shown }}>
        <Text>Översikt</Text>
      </LevelHeading>
      <LevelPage place={{ move, depth: 0, shown: !shown }}>
        <Text>Frågan</Text>
      </LevelPage>
      <LevelPage place={{ move, depth: 1, shown }}>
        <Text>Svarsarket</Text>
      </LevelPage>
    </LanguageProvider>,
  );
  const styleOf = (text: string) => {
    const style = StyleSheet.flatten(
      screen.getByText(text, hidden).parent?.props.style as ViewStyle,
    );
    const [moved, scaled] = (style?.transform ?? []) as [
      { translateX: number }?,
      { scale: number }?,
    ];
    return { x: moved?.translateX, scale: scaled?.scale, opacity: Number(style?.opacity) };
  };
  return {
    question: styleOf('Frågan'),
    overview: styleOf('Svarsarket'),
    headings: [styleOf('Fråga 12 av 70').opacity, styleOf('Översikt').opacity],
  };
}

describe('the move between a question and the overview (D-187)', () => {
  const { width } = Dimensions.get('window');

  it('TC-APP-213 moves the pages side by side, never over each other, and never leaves the screen empty', async () => {
    for (const at of [0, 0.25, 0.5, 0.75, 1]) {
      const { question, overview } = await heldAt(at);
      expect(question.x).toBeCloseTo(-at * width);
      expect(Number(overview.x) - Number(question.x)).toBeCloseTo(width);
      expect(Math.max(question.opacity, overview.opacity)).toBeGreaterThan(0.3);
      await screen.unmount();
    }
  });

  it('TC-APP-213 changes what the top says where it stands, the old words out before the new come in', async () => {
    for (const [at, headings] of [
      [0, [1, 0]],
      [0.25, [0.5, 0]],
      [0.5, [0, 0]],
      [0.75, [0, 0.5]],
      [1, [0, 1]],
    ] as const) {
      expect((await heldAt(at)).headings).toEqual(headings);
      await screen.unmount();
    }
  });

  it('TC-APP-213 lets the overview come from the left in Arabic', async () => {
    setDeviceLanguage('ar', 'rtl');
    expect((await heldAt(0)).overview.x).toBeCloseTo(-width);
  });

  it('TC-APP-213 only fades with reduced motion', async () => {
    jest.spyOn(Reanimated, 'useReducedMotion').mockReturnValue(true);
    for (const at of [0, 0.4, 1]) {
      const { question, overview } = await heldAt(at);
      expect([question.x, question.scale, overview.x, overview.scale]).toEqual([
        undefined,
        undefined,
        undefined,
        undefined,
      ]);
      // One page at a time.
      expect(Math.min(question.opacity, overview.opacity)).toBe(0);
      await screen.unmount();
    }
  });

  it('TC-APP-213 lets touches and screen readers reach only the page that shows', async () => {
    await heldAt(1);
    const page = (text: string) => screen.getByText(text, hidden).parent;
    expect(page('Frågan')).toHaveStyle({ pointerEvents: 'none' });
    expect(page('Frågan')?.props.importantForAccessibility).toBe('no-hide-descendants');
    expect(page('Svarsarket')).not.toHaveStyle({ pointerEvents: 'none' });
    expect(screen.queryByText('Frågan')).toBeNull();
    expect(screen.getByText('Svarsarket')).toBeOnTheScreen();
  });
});
