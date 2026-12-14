// The design tokens of the learner app, in three layers (design language,
// docs/06-ux/design-language.md, section 4):
//
// 1. the primitive palette: raw values that only this file uses;
// 2. the semantic colours of the light and the dark appearance, which every
//    component uses by their role;
// 3. the type, spacing, shape and size values of the components.
//
// Every pair of a text and its background meets WCAG 2.2 AA in both
// appearances, and every control border 3:1 (SWR-APP-075). tokens.test.ts
// checks each pair. Colour is never the only sign of a state: an icon and a
// text go with it (WCAG 1.4.1). The app shows the light appearance until the
// dark one comes to every screen at once (WP-052).

/** The raw colours. Components never use them directly. */
const palette = {
  white: '#FFFFFF',
  // The ink: the text, and the grey of the dividers and the surfaces, all of one cool family.
  ink900: '#132033',
  ink700: '#4D5B70',
  ink500: '#7A889D',
  ink200: '#DCE2EA',
  ink150: '#E9EDF3',
  ink100: '#F3F5F9',
  // Road blue, after the blue of Swedish information signs: the brand and the actions.
  blue900: '#0A3F7A',
  blue700: '#094A90',
  blue600: '#0C5BB0',
  blue100: '#E5EEF9',
  // Warning yellow, after Swedish warning signs: only the brand mark and the road of the readiness.
  yellow400: '#FFC72C',
  green700: '#1A7A3E',
  green050: '#E6F4EA',
  red700: '#B42318',
  red050: '#FCEBE9',
  // The night: the dark appearance.
  night900: '#0E1622',
  night800: '#172232',
  night700: '#1E2A3C',
  night600: '#283447',
  night400: '#7D8CA2',
  night300: '#A9B5C6',
  night100: '#E9EEF5',
  sky300: '#8DB7F2',
  sky200: '#B0CEF7',
  sky100: '#CFE0F8',
  navy900: '#0A1D38',
  navy700: '#1B3050',
  sign900: '#0B3F7E',
  sign950: '#08305F',
  yellow300: '#FFD35C',
  green300: '#74D08F',
  green900: '#11301D',
  red300: '#FF9B90',
  red900: '#3A1614',
} as const;

/** The colours of the interface by their role. */
export interface Colours {
  /** The screen behind everything. */
  background: string;
  /** Panels and grouped lists that sit on the background. */
  surface: string;
  text: string;
  /** Secondary text, such as hints. It meets 4.5:1 like all text. */
  mutedText: string;
  /** The brand colour: the main action of a screen, links and selection. */
  accent: string;
  /** The main action while it is pressed. */
  accentPressed: string;
  /** Text and icons on the accent. */
  onAccent: string;
  /** Secondary text on the accent. */
  onAccentMuted: string;
  /** The background of a selected option. */
  selected: string;
  /** Text on the selected background where the accent would be too weak. */
  onSelected: string;
  /** The border of a control, such as a text field: at least 3:1 against the background. */
  border: string;
  /** Lines that only separate, such as between rows. */
  divider: string;
  /** The background of a row or a quiet button while it is pressed. */
  pressed: string;
  correct: string;
  correctBackground: string;
  incorrect: string;
  incorrectBackground: string;
  /** Dims the screen behind a notice. */
  overlay: string;
  /** The warning yellow of the brand mark and the readiness road. */
  signal: string;
  /** The welcome screen, which looks like an information sign. */
  sign: string;
  /** Text on the sign. */
  onSign: string;
  /** Secondary text on the sign. */
  onSignMuted: string;
  /** The background of a quiet control on the sign while it is pressed. */
  signPressed: string;
  /** The white button on the sign while it is pressed. */
  onSignPressed: string;
}

const lightColours: Colours = {
  background: palette.white,
  surface: palette.ink100,
  text: palette.ink900,
  mutedText: palette.ink700,
  accent: palette.blue600,
  accentPressed: palette.blue700,
  onAccent: palette.white,
  onAccentMuted: '#DBE6F3',
  selected: palette.blue100,
  onSelected: palette.blue900,
  border: palette.ink500,
  divider: palette.ink200,
  pressed: palette.ink150,
  correct: palette.green700,
  correctBackground: palette.green050,
  incorrect: palette.red700,
  incorrectBackground: palette.red050,
  overlay: 'rgba(19, 32, 51, 0.5)',
  signal: palette.yellow400,
  sign: palette.blue600,
  onSign: palette.white,
  onSignMuted: '#DBE6F3',
  signPressed: palette.blue700,
  onSignPressed: palette.blue100,
};

const darkColours: Colours = {
  background: palette.night900,
  surface: palette.night800,
  text: palette.night100,
  mutedText: palette.night300,
  accent: palette.sky300,
  accentPressed: palette.sky200,
  onAccent: palette.navy900,
  onAccentMuted: palette.navy700,
  selected: palette.navy700,
  onSelected: palette.sky100,
  border: palette.night400,
  divider: palette.night600,
  pressed: palette.night700,
  correct: palette.green300,
  correctBackground: palette.green900,
  incorrect: palette.red300,
  incorrectBackground: palette.red900,
  overlay: 'rgba(0, 0, 0, 0.6)',
  signal: palette.yellow300,
  sign: palette.sign900,
  onSign: palette.white,
  onSignMuted: '#CED9E5',
  signPressed: palette.sign950,
  onSignPressed: palette.sky100,
};

/**
 * The palettes of the light and the dark appearance. Every pair of text and
 * background, and every control border, meets the WCAG 2.2 AA contrast
 * ratios in both (SWR-APP-075), which tokens.test.ts checks.
 */
export const palettes: Readonly<Record<'light' | 'dark', Colours>> = {
  light: lightColours,
  dark: darkColours,
};

/**
 * The colours of the appearance that the app shows. The app stays light
 * until WP-052 converts every screen to the dark appearance at once.
 */
export const colours: Colours = lightColours;

/**
 * The app's typeface: Readex Pro, which has Latin and Arabic letters of one
 * design, so that every interface language looks the same (design language,
 * section 5). Its four weights load as one family (fonts.ts), so a style
 * picks the weight with fontWeight.
 */
export const fontFamily = 'ReadexPro';

export const spacing = {
  xs: 4,
  s: 8,
  /** Between a label and its control, and inside compact groups. */
  sm: 12,
  m: 16,
  l: 24,
  xl: 32,
  xxl: 48,
} as const;

export const fontSizes = {
  small: 14,
  body: 16,
  question: 18,
  heading: 18,
  title: 24,
  display: 32,
} as const;

/**
 * The line height of a font size: 1.5 for running text, so that Arabic marks
 * and Swedish and Somali accents have room, and 1.3 for titles of 24 and more.
 */
export function lineHeightFor(fontSize: number): number {
  return Math.round(fontSize * (fontSize >= 24 ? 1.3 : 1.5));
}

/** The corner radius of controls: buttons, fields and options. */
export const radius = 12;

/** The corner radii by role: controls, panels and the pill of a chip. */
export const radii = {
  control: radius,
  panel: 20,
  pill: 999,
} as const;

/** The smallest height and width of anything the learner can tap, in dp. */
export const minTouchSize = 48;

/** The height of a button and a text field. */
export const controlHeight = 52;

export const iconSize = 24;
