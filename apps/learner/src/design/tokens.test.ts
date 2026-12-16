// The contrast of the colour tokens (SWR-APP-075), the automated part of
// TC-APP-057, and the line heights of the type scale. The system test case
// measures the screens.
import { describe, expect, it } from '@jest/globals';

import { textStyle } from './AppText';
import { colours, fontSizes, lineHeightFor } from './tokens';

/** The relative luminance of an sRGB colour such as #29588e, as WCAG 2.2 defines it. */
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

/** The solid colours, which are hex values; the overlay is a dimming, not a colour of its own. */
type Solid = Exclude<keyof typeof colours, 'overlay'>;

type Pair = [foreground: Solid, background: Solid];

/** Text and icons, and the backgrounds that the components put them on: at least 4.5:1. */
const textPairs: Pair[] = [
  ['text', 'background'],
  ['text', 'surface'],
  ['text', 'pressed'],
  ['text', 'selected'],
  ['text', 'correctBackground'],
  ['text', 'incorrectBackground'],
  ['text', 'warningBackground'],
  ['mutedText', 'background'],
  ['mutedText', 'surface'],
  ['mutedText', 'pressed'],
  ['mutedText', 'selected'],
  // The label of a disabled button.
  ['mutedText', 'divider'],
  ['accent', 'background'],
  ['accent', 'surface'],
  ['accent', 'pressed'],
  ['accent', 'selected'],
  ['onAccent', 'accent'],
  ['onAccent', 'accentPressed'],
  ['correct', 'background'],
  ['correct', 'correctBackground'],
  ['incorrect', 'background'],
  ['incorrect', 'incorrectBackground'],
  ['warning', 'background'],
  ['warning', 'warningBackground'],
];

/** The edges of fields and options, and bars, against what lies next to them: at least 3:1. */
const boundaryPairs: Pair[] = [
  ['border', 'background'],
  ['border', 'surface'],
  ['accent', 'background'],
  ['correct', 'background'],
  ['incorrect', 'background'],
  // The filled part of a progress bar on its track.
  ['accent', 'divider'],
];

describe('TC-APP-057 the contrast of the colour tokens (SWR-APP-075)', () => {
  const ratio = ([foreground, background]: Pair) =>
    contrast(colours[foreground], colours[background]);
  const below = (pairs: Pair[], minimum: number) =>
    pairs
      .filter((pair) => ratio(pair) < minimum)
      .map((pair) => `${pair.join(' on ')}: ${ratio(pair).toFixed(2)}`);

  it('meets WCAG 2.2 AA for text in the light appearance', () => {
    expect(below(textPairs, 4.5)).toEqual([]);
  });

  it('meets WCAG 2.2 AA for the edges of controls in the light appearance', () => {
    expect(below(boundaryPairs, 3)).toEqual([]);
  });

  it('measures as WCAG does', () => {
    expect(contrast('#000000', '#ffffff')).toBeCloseTo(21);
    expect(contrast('#29588e', '#ffffff')).toBeCloseTo(7.29, 2);
  });
});

describe('the line heights of the type scale', () => {
  it('gives each size of the scale its line height', () => {
    expect(Object.values(fontSizes).map((size) => lineHeightFor(size))).toEqual([
      20, 24, 28, 32, 40,
    ]);
  });

  it('gives Arabic 4 dp taller lines, and the display size 8', () => {
    expect(Object.values(fontSizes).map((size) => lineHeightFor(size, 'rtl'))).toEqual([
      24, 28, 32, 36, 48,
    ]);
  });

  it('gives a size outside the scale 1.4 times its size', () => {
    expect(lineHeightFor(18)).toBe(26);
    expect(lineHeightFor(18, 'rtl')).toBe(30);
  });

  it('keeps room for the letters when a screen changes the size of a text', () => {
    expect(textStyle({ fontSize: fontSizes.title }, 'ltr')).toMatchObject({
      lineHeight: 32,
      writingDirection: 'ltr',
    });
    expect(textStyle([{ fontSize: fontSizes.body }, { lineHeight: 30 }], 'rtl')).toMatchObject({
      lineHeight: 30,
      writingDirection: 'rtl',
    });
  });
});
