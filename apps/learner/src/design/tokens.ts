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
