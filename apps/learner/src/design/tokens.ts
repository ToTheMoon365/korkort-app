// The design tokens of the learner app (design language, ADR-012). The
// background is milk white (D-131), the text has the navy ink of the wordmark,
// and one deep blue accent marks the main action, links and the selection.
// Every pair of text or control border and its background that the
// components use meets WCAG 2.2 AA, and tokens.test.ts measures each pair
// (TC-APP-057). Colour is never the only sign of a state: an icon and a text
// go with it (WCAG 1.4.1). The dark palette follows in WP-052.

import type { Direction } from '../i18n/languages';

export const colours = {
  /** Milk white, on every screen (D-131). */
  background: '#faf7f2',
  /** Fields, options and panels on the background. */
  surface: '#ffffff',
  /** Lines that only separate, and the track of a progress bar. */
  divider: '#e6dfd3',
  /** A row or an option while the learner presses it. */
  pressed: '#efe9df',
  /** Text and icons, in the ink of the wordmark. */
  text: '#1e2a3b',
  /** Hints and details. */
  mutedText: '#4a5568',
  /** The edge of fields and options. */
  border: '#7d8799',
  /** The main button, links and the selection. */
  accent: '#29588e',
  /** The main button while the learner presses it. */
  accentPressed: '#214a78',
  onAccent: '#ffffff',
  /** The background of a selected option. */
  selected: '#e8f0f9',
  correct: '#166534',
  correctBackground: '#eaf6ee',
  incorrect: '#b42318',
  incorrectBackground: '#fcefed',
  /** A warning, such as little time left. */
  warning: '#8a4b0f',
  warningBackground: '#fbf1e2',
  /** Dims the screen behind a notice, in the ink of the text. */
  overlay: 'rgba(30, 42, 59, 0.5)',
} as const;

/**
 * The brand (D-130, D-131): a white driving licence card with a green check,
 * the soft blue wave with its contour lines, and the wordmark in deep ink.
 * The white check has 3.3:1 on the green. The mark is a logo, so WCAG sets
 * no contrast for it, but the check stays clear. A thin edge sets the card
 * off a light background, and the launch screen adds a hologram shimmer in
 * three soft colours, as on a real licence card. The wordmark has 13.6:1
 * on the background.
 */
export const brandColours = {
  card: '#ffffff',
  cardShade: '#eaf1fb',
  cardEdge: '#e3e9f2',
  photo: '#d6e5f8',
  person: '#7faeeb',
  line: '#d9e3f0',
  badge: '#16a34a',
  badgeRing: '#ffffff',
  check: '#ffffff',
  shadow: '#1e2430',
  hologram: { cyan: '#67e8f9', pink: '#e9a8fb', gold: '#fde68a' },
  ripple: '#4ade80',
  wave: '#8db3de',
  contour: '#a9c7e8',
  wordmark: '#1e2a3b',
  /**
   * The few pieces of confetti round the learner's card when the app welcomes
   * a new learner (S31): the blues of the wave and the mark's person, and
   * the hologram's soft pink, gold and cyan, deeper so that they read on milk
   * white. They are decoration, so WCAG sets no contrast for them.
   */
  confetti: { blue: '#a9c7e8', sky: '#7faeeb', pink: '#e9a8fb', gold: '#f2c46b', cyan: '#7fd3e0' },
} as const;

export const spacing = {
  xs: 4,
  s: 8,
  m: 16,
  l: 24,
  xl: 32,
} as const;

/**
 * The typeface of every text (ADR-012): Readex Pro, one design of Latin and
 * Arabic letters, so that the four interface languages look alike. It builds
 * on Lexend, which was made for easy reading, and the wordmark is drawn from
 * it (D-130). fonts.ts loads its two weights under this name: 400 to read,
 * and 600 for titles, labels and buttons.
 */
export const fontFamily = 'ReadexPro';

/** The font sizes of the type scale in dp, which grow with the system text size. */
export const fontSizes = {
  small: 14,
  body: 16,
  question: 20,
  title: 24,
  display: 32,
} as const;

/**
 * The sizes that the sheets of Home and its parts draw beside the type scale
 * (docs/06-ux/mockups/04-home), in dp: the tag of a source, the name of a
 * moment, the text and the title of a lesson, and the title of a part's page.
 */
export const partSizes = {
  source: 13,
  moment: 15,
  lesson: 17,
  lessonTitle: 26,
  page: 28,
  /** The likely score in the head of Home (C36, D-163). */
  score: 44,
} as const;

/** The line height of each font size of the type scale, and of the sizes of the parts as the sheets draw them. */
const lineHeights: Readonly<Record<number, number>> = {
  [fontSizes.small]: 20,
  [fontSizes.body]: 24,
  [fontSizes.question]: 28,
  [fontSizes.title]: 32,
  [fontSizes.display]: 40,
  [partSizes.source]: 18,
  [partSizes.moment]: 21,
  [partSizes.lesson]: 26,
  [partSizes.lessonTitle]: 32,
  [partSizes.page]: 36,
  [partSizes.score]: 50,
};

/**
 * The line height of a font size. Arabic, the only language that reads from
 * right to left, gets lines 4 dp taller, and the display size 8, so that the
 * dots and marks above and below its letters are never clipped. A size
 * outside the type scale gets 1.4 times its size.
 */
export function lineHeightFor(fontSize: number, direction: Direction = 'ltr'): number {
  const lineHeight = lineHeights[fontSize] ?? Math.ceil(fontSize * 1.4);
  if (direction === 'ltr') return lineHeight;
  return lineHeight + (fontSize >= fontSizes.display ? 8 : 4);
}

/**
 * The width of the widest digit, 0, of Readex Pro SemiBold, in em. The digits
 * of Readex Pro differ in width, and the font has no tabular figures, so a
 * number that changes in place, such as the exam clock, gives each digit a
 * box this wide and stands still (ADR-012).
 */
export const widestDigit = 0.65;

/**
 * The shadow of a card that stands out from the background, such as the
 * coach's answer in the welcome tour: soft and low, in the text colour.
 */
export const raisedShadow = '0 10px 26px rgba(30, 42, 59, 0.1)';

/** The margin between the content and the sides of a screen, in dp. */
export const pageMargin = 20;

/** The corner radius of cards, options and buttons. */
export const radius = 12;

/** The smallest height and width of anything the learner can tap, in dp. */
export const minTouchSize = 48;

export const iconSize = 24;
