// The design tokens of the learner app (tools landscape, section 4.2). The
// background is milk white (D-131). The colours meet WCAG 2.2 AA on it: text
// 16.6:1, muted text 7.1:1 and the accent 6.3:1. The feedback colours meet it on their own
// backgrounds: correct 6.8:1 and incorrect 5.9:1. White on the accent has
// 6.7:1, and a disabled button's muted text on the divider colour 6.1:1.
// Colour is never the only sign of a state: an icon and a text go with it
// (WCAG 1.4.1). A dark theme follows with the accessibility work.

export const colours = {
  background: '#faf7f2',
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
