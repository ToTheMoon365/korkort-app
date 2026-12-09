// The design tokens of the learner app (tools landscape, section 4.2). The
// colours meet WCAG 2.2 AA on the background: text 17.7:1, muted text 7.6:1
// and the accent 6.7:1. A dark theme follows with the accessibility work.

export const colours = {
  background: '#ffffff',
  text: '#111827',
  mutedText: '#4b5563',
  accent: '#1d4ed8',
  divider: '#e5e7eb',
  pressed: '#f3f4f6',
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
  title: 24,
  display: 32,
} as const;

/** The smallest height and width of anything the learner can tap, in dp. */
export const minTouchSize = 48;

export const iconSize = 24;
