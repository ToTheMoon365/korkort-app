// The head of Home as it shrinks into the bar (C36, D-164, D-171).
import { beforeEach, describe, expect, it } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { LanguageProvider } from '../i18n/LanguageProvider';
import { clearStoredChoices, setDeviceLanguage } from '../test/device';

import { HomeHead } from './HomeHead';

/** Home scrolled `y` dp down, and standing still there. */
function scrolledTo(y: number): SharedValue<number> {
  return { value: y, get: () => y, set: () => undefined } as unknown as SharedValue<number>;
}

function head(y: number) {
  return (
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 393, height: 852 },
        insets: { top: 24, left: 0, right: 0, bottom: 0 },
      }}
    >
      <LanguageProvider>
        <HomeHead
          name="Elin"
          picture=""
          test=""
          testDay={{ kind: 'none' }}
          standing={{
            kind: 'score',
            expected: 2,
            low: 0,
            high: 4,
            scored: 10,
            passMark: 8,
            weakest: undefined,
          }}
          ring={0.2}
          scroll={scrolledTo(y)}
          onHeight={() => undefined}
          onOpen={() => undefined}
          openHint=""
          onSettings={() => undefined}
        />
      </LanguageProvider>
    </SafeAreaProvider>
  );
}

/** The lines of the words as a phone lays them out at rest, in dp within the words. */
const laidOut = {
  'standing-hello': { y: 0, height: 36, width: 120 },
  'standing-days': { y: 36, height: 24, width: 150 },
  'standing-score': { y: 66, height: 48, width: 110 },
  'standing-last': { y: 114, height: 20, width: 200 },
} as const;

/** The head after Home has scrolled `y` dp, with its lines laid out. */
async function renderHead(y: number) {
  await render(head(y));
  for (const [testID, layout] of Object.entries(laidOut)) {
    await fireEvent(screen.getByTestId(testID), 'layout', {
      nativeEvent: { layout: { x: 0, ...layout } },
    });
  }
}

/** The style of a part of the head, as far as the tests read it. */
interface Drawn {
  opacity?: number;
  transform?: Record<string, number>[];
}

function styleOf(testID: string): Drawn {
  return (StyleSheet.flatten(
    screen.getByTestId(testID).props.style as Parameters<typeof StyleSheet.flatten>[0],
  ) ?? {}) as Drawn;
}

/** How large the words are, and how much of each line under the greeting shows. */
function words() {
  const scale = (styleOf('standing-words').transform ?? []).find((step) => 'scale' in step);
  return {
    scale: scale?.scale ?? 1,
    days: styleOf('standing-days').opacity ?? 1,
    score: styleOf('standing-score').opacity ?? 1,
    last: styleOf('standing-last').opacity ?? 1,
  };
}

beforeEach(() => {
  clearStoredChoices();
  setDeviceLanguage('sv');
});

describe('the head that shrinks into the bar (D-164, D-171)', () => {
  it('shows every line at its full size at rest', async () => {
    await renderHead(0);

    expect(screen.getByTestId('standing-hello')).toHaveTextContent('Hej Elin');
    expect(screen.getByTestId('standing-score')).toHaveTextContent('2 av 10');
    expect(words()).toEqual({ scale: 1, days: 1, score: 1, last: 1 });
  });

  it('shrinks the words with their room first, and then lets the lines go from the bottom up, as the PO asked on 2026-12-22', async () => {
    await renderHead(0);
    const steps = [];
    for (let y = 0; y <= 240; y += 4) {
      await screen.rerender(head(y));
      steps.push({ y, ...words() });
    }

    // The words shrink with the room and keep every line while they can shrink.
    const shrinking = steps.filter((step) => step.scale < 1 && step.scale > 0.78);
    expect(shrinking.length).toBeGreaterThan(0);
    for (const step of shrinking) {
      expect([step.days, step.score, step.last]).toEqual([1, 1, 1]);
    }
    for (const [index, step] of steps.entries()) {
      const before = steps[index - 1];
      // Nothing grows back while Home scrolls on.
      if (before !== undefined) {
        expect(step.scale).toBeLessThanOrEqual(before.scale);
        expect(step.days).toBeLessThanOrEqual(before.days);
        expect(step.score).toBeLessThanOrEqual(before.score);
        expect(step.last).toBeLessThanOrEqual(before.last);
      }
      // A line goes only after the lines under it.
      expect(step.last).toBeLessThanOrEqual(step.score);
      expect(step.score).toBeLessThanOrEqual(step.days);
    }
    // A stop between the lines leaves words that show, not an empty head.
    expect(steps.some((step) => step.last === 0 && step.days === 1)).toBe(true);
  });

  it('keeps only the greeting in the bar, a fifth smaller', async () => {
    await renderHead(1000);

    expect(words()).toEqual({ scale: 0.78, days: 0, score: 0, last: 0 });
    expect(styleOf('standing-hello').opacity).toBeUndefined();
  });
});
