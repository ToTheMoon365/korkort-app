// The contrast of the colour tokens in both appearances (SWR-APP-075), the
// automated part of TC-APP-057. The system test case measures the screens.
import { describe, expect, it } from '@jest/globals';

import { palettes, type Colours } from './tokens';

/** The relative luminance of an sRGB colour such as #0C5BB0, as WCAG 2.2 defines it. */
function luminance(colour: string): number {
  const [red, green, blue] = [1, 3, 5].map((start) => {
    const channel = Number.parseInt(colour.slice(start, start + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * (red ?? 0) + 0.7152 * (green ?? 0) + 0.0722 * (blue ?? 0);
}

/** The contrast ratio of two colours, from 1 to 21. */
function contrast(first: string, second: string): number {
  const [lighter, darker] = [luminance(first), luminance(second)].sort((a, b) => b - a);
  return ((lighter ?? 0) + 0.05) / ((darker ?? 0) + 0.05);
}

type Pair = [foreground: keyof Colours, background: keyof Colours];

/** Text and the backgrounds that it appears on: at least 4.5:1. */
const textPairs: Pair[] = [
  ['text', 'background'],
  ['text', 'surface'],
  ['text', 'pressed'],
  ['text', 'selected'],
  ['text', 'correctBackground'],
  ['text', 'incorrectBackground'],
  ['mutedText', 'background'],
  ['mutedText', 'surface'],
  ['accent', 'background'],
  ['accent', 'surface'],
  ['accent', 'selected'],
  ['onAccent', 'accent'],
  ['onAccent', 'accentPressed'],
  ['onAccentMuted', 'accent'],
  ['onSelected', 'selected'],
  ['correct', 'background'],
  ['correct', 'correctBackground'],
  ['incorrect', 'background'],
  ['incorrect', 'incorrectBackground'],
  ['onSign', 'sign'],
  ['onSignMuted', 'sign'],
  ['sign', 'onSign'],
  ['sign', 'onSignPressed'],
  ['onSign', 'signPressed'],
];

/** Control borders and focus rings against what lies next to them: at least 3:1. */
const boundaryPairs: Pair[] = [
  ['border', 'background'],
  ['border', 'surface'],
  ['accent', 'background'],
  ['incorrect', 'background'],
  ['onSignMuted', 'sign'],
];

describe('TC-APP-057 the contrast of the colour tokens (SWR-APP-075)', () => {
  it.each(['light', 'dark'] as const)('meets WCAG 2.2 AA in the %s appearance', (appearance) => {
    const colours = palettes[appearance];
    const ratio = ([foreground, background]: Pair) =>
      contrast(colours[foreground], colours[background]);
    const below = (pairs: Pair[], minimum: number) =>
      pairs
        .filter((pair) => ratio(pair) < minimum)
        .map((pair) => `${pair.join(' on ')}: ${ratio(pair).toFixed(2)}`);

    expect(below(textPairs, 4.5)).toEqual([]);
    expect(below(boundaryPairs, 3)).toEqual([]);
  });

  it('measures as WCAG does', () => {
    expect(contrast('#000000', '#FFFFFF')).toBeCloseTo(21);
    expect(contrast('#0C5BB0', '#FFFFFF')).toBeCloseTo(6.69, 1);
  });
});
