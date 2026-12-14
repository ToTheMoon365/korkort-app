// The design tokens of the learner app (tools landscape, section 4.2). The
// colours meet WCAG 2.2 AA on the background: text 17.7:1, muted text 7.6:1
// and the accent 6.7:1. The feedback colours meet it on their own
// backgrounds: correct 6.8:1 and incorrect 5.9:1. White on the accent has
// 6.7:1, and a disabled button's muted text on the divider colour 6.1:1.
// Colour is never the only sign of a state: an icon and a text go with it
// (WCAG 1.4.1). A dark theme follows with the accessibility work.

export const colours = {
  background: '#ffffff',
  text: '#111827',
  mutedText: '#4b5563',
  accent: '#1d4ed8',
  onAccent: '#ffffff',
  divider: '#e5e7eb',
  pressed: '#f3f4f6',
  /** The background and the border of a selected option. */
  selected: '#eff6ff',
  correct: '#166534',
  correctBackground: '#f0fdf4',
  incorrect: '#b91c1c',
  incorrectBackground: '#fef2f2',
  /** Dims the screen behind a notice. */
  overlay: 'rgba(17, 24, 39, 0.5)',
} as const;

/**
 * The brand mark (D-130): a white driving licence card with a green check.
 * The white check has 3.3:1 on the green. The mark is a logo, so WCAG sets
 * no contrast for it, but the check stays clear.
 */
export const brandColours = {
  card: '#ffffff',
  cardShade: '#eaf1fb',
  photo: '#d6e5f8',
  person: '#7faeeb',
  line: '#d9e3f0',
  badge: '#16a34a',
  check: '#ffffff',
} as const;

/**
 * The launch screen (S29): the brand mark on brand blue, and on a darker
 * blue when the device is dark. White has 6.1:1 on the blue and 10.4:1 on
 * the dark blue. app.json gives the native splash screen the same colours,
 * which LaunchCover.test.tsx checks.
 */
export const launchColours = {
  light: { background: '#1760ba' },
  dark: { background: '#0b3f7e' },
} as const;

export const spacing = {
  xs: 4,
  s: 8,
  m: 16,
  l: 24,
  xl: 32,
} as const;

export const fontSizes = {
  small: 14,
  body: 16,
  question: 18,
  title: 24,
  display: 32,
} as const;

/** The corner radius of cards, options and buttons. */
export const radius = 12;

/** The smallest height and width of anything the learner can tap, in dp. */
export const minTouchSize = 48;

export const iconSize = 24;
