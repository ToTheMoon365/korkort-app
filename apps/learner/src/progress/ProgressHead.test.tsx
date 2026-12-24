// The head of Framsteg as the page scrolls it into the slim bar (C57, D-200).
import { beforeEach, describe, expect, it } from '@jest/globals';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import type { HomeFrame } from '../home/homeFrame';
import { LanguageProvider } from '../i18n/LanguageProvider';
import { clearStoredChoices, setDeviceLanguage } from '../test/device';

import type { ProgressFacts } from './progressFacts';
import { ProgressHead, type HeadWords } from './ProgressHead';

const facts: ProgressFacts = {
  standing: {
    kind: 'score',
    expected: 48,
    low: 43,
    high: 53,
    scored: 65,
    passMark: 52,
    weakest: undefined,
  },
  status: { kind: 'left', count: 4 },
  chance: { times: 3, parts: 3, words: 'times' },
  answered: 214,
  needed: 0,
  development: undefined,
  areas: [],
  practice: { card: { kind: 'mixed' }, areas: [], start: { kind: 'all' } },
  offered: 90,
  pass: 0.8,
};

const words: HeadWords = {
  number: { value: '48', of: 'av 65' },
  status: '4 rätt kvar till godkänt',
  range: 'Trolig poäng 43–53 · godkänt 52',
  chance: [
    { text: 'Idag skulle du klara provet', strong: false },
    { text: '3 gånger av 10', strong: true },
  ],
  spoken: '',
};

/** A shared value that stands still, such as the page scrolled `y` dp down. */
function still<Value>(value: Value): SharedValue<Value> {
  return { value, get: () => value, set: () => undefined } as unknown as SharedValue<Value>;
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
        <ProgressHead
          name="Elin"
          picture=""
          test=""
          facts={facts}
          words={words}
          scroll={still(y)}
          growth={{
            home: still<HomeFrame | undefined>(undefined),
            shape: still(1),
            own: still(1),
          }}
          onHeight={() => undefined}
        />
      </LanguageProvider>
    </SafeAreaProvider>
  );
}

const hidden = { includeHiddenElements: true } as const;

/** The tops of the lines on the screen at rest, as a phone lays them out in dp. */
const tops = { 'progress-number': 124, 'progress-status': 178 } as const;
/** Where the back button and the tag of the bar end, under a status bar of 24 dp. */
const barEnd = 24 + 46;

/** The head after the page has scrolled `y` dp, with its lines laid out. */
async function renderHead(y: number) {
  await render(head(y));
  const lay = async (testID: string, top: number) => {
    await fireEvent(screen.getByTestId(testID, hidden), 'layout', {
      nativeEvent: { layout: { x: 0, y: top, width: 120, height: 30 } },
    });
  };
  // The words begin 62 dp under the status bar, and the score 38 dp into them.
  await lay('progress-number', 0);
  await lay('progress-status', 54);
}

function styleOf(testID: string) {
  return (StyleSheet.flatten(
    screen.getByTestId(testID, hidden).props.style as Parameters<typeof StyleSheet.flatten>[0],
  ) ?? {}) as { opacity?: number; transform?: Record<string, number>[] };
}

const shownOf = (testID: string) => styleOf(testID).opacity ?? 1;

beforeEach(() => {
  clearStoredChoices();
  setDeviceLanguage('sv');
});

describe('the head of Framsteg in the slim bar (C57)', () => {
  it('shows every line at rest, and no small score', async () => {
    await renderHead(0);

    expect(shownOf('progress-number')).toBe(1);
    expect(shownOf('progress-status')).toBe(1);
    expect(shownOf('progress-small')).toBe(0);
    expect(screen.getAllByTestId('progress-part-done', hidden)).toHaveLength(3);
  });

  it('TC-APP-239 keeps the score in view as the page scrolls: each line goes out under the bar, and then the score stands small in it', async () => {
    await renderHead(0);
    let before = { number: 1, status: 1, small: 0 };
    let together = 0;
    for (let y = 0; y <= 400; y += 2) {
      await act(async () => {
        await screen.rerender(head(y));
      });
      const now = {
        number: shownOf('progress-number'),
        status: shownOf('progress-status'),
        small: shownOf('progress-small'),
      };
      // No line crosses the back button and the tag of the bar.
      if (tops['progress-number'] - y <= barEnd) expect(now.number).toBe(0);
      if (tops['progress-status'] - y <= barEnd) expect(now.status).toBe(0);
      // Nothing comes back while the page scrolls on.
      expect(now.number).toBeLessThanOrEqual(before.number);
      expect(now.status).toBeLessThanOrEqual(before.status);
      expect(now.small).toBeGreaterThanOrEqual(before.small);
      // The small score takes over from the large one, so they never both stand there in full.
      together = Math.max(together, now.number + now.small);
      before = now;
    }
    expect(before).toEqual({ number: 0, status: 0, small: 1 });
    expect(together).toBeLessThanOrEqual(1);
    expect(screen.getByTestId('progress-small', hidden)).toHaveTextContent('48av 65');
  });
});
