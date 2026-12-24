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
  /** A control with a shape of its own while the learner presses it. */
  pressed: '#efe9df',
  /** The ground of a press on a row or a link (PressGround): on white it is `pressed`. */
  pressGround: 'rgba(141, 98, 26, 0.14)',
  /** The same on a ground with a colour of its own, such as the green of a right answer, which it deepens. */
  pressGroundOnTint: 'rgba(30, 42, 59, 0.07)',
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
  /** The range of the likely score on its track (C44), a soft orange beside the words of the range. */
  scoreRange: '#f2d4a6',
  /** The stretch from a share up to the pass mark (SWR-APP-255): the orange of a gap, pale, beside the share in words. */
  passGap: '#f2d2b6',
} as const;

/** What a colour of meaning says (D-166): good, a gap, wrong, or quiet. */
export type Meaning = 'good' | 'gap' | 'wrong' | 'quiet';

/** The colours of one meaning. */
interface MeaningColours {
  /** Draws a dot, the symbol of a state or a bar, at 3 to 1 or more on white and on its head. */
  mark: string;
  /** Writes its words, at 4.5 to 1 or more on white, on the milk white, on its ground and on its head. */
  ink: string;
  /** The light tint behind a flag (C42). */
  ground: string;
  /** The soft tint behind the head of the dialog of a moment's state (C34, D-159). */
  head: string;
}

/**
 * The colours of meaning (D-166, SWR-APP-203), which the flags (C42), the
 * states of a moment (C33) and the bars of the test areas against the pass
 * mark (SWR-APP-212) share: green for what is right, understood, done or at
 * the pass mark; orange for a gap, what to read again or what is under the
 * pass mark; red only for what is wrong; and grey for what is not done or
 * paused. A dot, a symbol, a mark or words always go with the colour.
 */
export const meaningColours: Readonly<Record<Meaning, MeaningColours>> = {
  good: {
    mark: '#16a34a',
    ink: colours.correct,
    ground: colours.correctBackground,
    head: '#eef8f1',
  },
  gap: {
    mark: '#d26a0c',
    ink: colours.warning,
    ground: colours.warningBackground,
    head: '#fcebd8',
  },
  wrong: {
    mark: '#c9372c',
    ink: colours.incorrect,
    ground: colours.incorrectBackground,
    head: '#fbe3e0',
  },
  quiet: { mark: colours.border, ink: colours.mutedText, ground: '#eeebe5', head: '#eeebe5' },
};

/**
 * The logo of Teoriproffs (D-198): navy and the green of the road, with white lines on the road.
 * On the launch screen a brush paints the name, and its wet tip is lighter than its ink. A logo
 * has no contrast to meet in WCAG, but the name reads at once on the milk white background.
 */
export const logoColours = {
  navy: '#0f2340',
  green: '#10b07c',
  lines: '#ffffff',
  teori: { ink: '#0f2340', wet: '#10b07c' },
  proffs: { ink: '#10b07c', wet: '#8fe0c3' },
} as const;

/**
 * The art of the first screens (D-130, D-131, D-140): the learner's white
 * licence card with its green check, and the soft blue wave with its contour
 * lines. The white check has 3.3:1 on the green. A thin edge sets the card
 * off a light background, and the name on it has the deep ink.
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
  wave: '#8db3de',
  contour: '#a9c7e8',
  name: '#1e2a3b',
  /**
   * The few pieces of confetti round the learner's card when the app welcomes
   * a new learner (S31): the blues of the wave and the card's person, and
   * a soft pink, gold and cyan that read on milk white. They are decoration,
   * so WCAG sets no contrast for them.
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
