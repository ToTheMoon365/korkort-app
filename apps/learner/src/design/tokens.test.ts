// The contrast of the colour tokens (SWR-APP-075), the automated part of
// TC-APP-057, and the line heights of the type scale. The system test case
// measures the screens.
import { describe, expect, it } from '@jest/globals';

import { contrast, over } from '../test/contrast';

import { textStyle } from './AppText';
import { colours, fontSizes, lineHeightFor, meaningColours, partSizes } from './tokens';

/** The solid colours, which are hex values; the others lie over them and let them through. */
type Solid = Exclude<keyof typeof colours, 'overlay' | 'pressGround' | 'pressGroundOnTint'>;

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

  it('meets WCAG 2.2 AA for the words of a row or a link that the learner presses', () => {
    const grounds = [
      ...(['background', 'surface'] as const).map((under) =>
        over(colours.pressGround, colours[under]),
      ),
      ...(['correctBackground', 'incorrectBackground'] as const).map((under) =>
        over(colours.pressGroundOnTint, colours[under]),
      ),
    ];
    const inks = [
      ...(['text', 'mutedText', 'accent'] as const).map((ink) => colours[ink]),
      ...Object.values(meaningColours).map((meaning) => meaning.ink),
    ];
    expect(
      grounds.flatMap((ground) =>
        inks
          .filter((ink) => contrast(ink, ground) < 4.5)
          .map((ink) => `${ink} on ${ground}: ${contrast(ink, ground).toFixed(2)}`),
      ),
    ).toEqual([]);
  });

  it('gives the ground of a press on white the fill of a pressed control', () => {
    expect(over(colours.pressGround, colours.surface)).toBe(colours.pressed);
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

  it('gives the sizes of the parts the line heights of the sheets, and Arabic 4 dp more, or 8 for the score', () => {
    expect(Object.values(partSizes).map((size) => lineHeightFor(size))).toEqual([
      18, 21, 26, 32, 36, 50,
    ]);
    expect(Object.values(partSizes).map((size) => lineHeightFor(size, 'rtl'))).toEqual([
      22, 25, 30, 36, 40, 58,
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
