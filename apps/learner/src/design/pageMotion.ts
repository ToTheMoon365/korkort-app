// The motion of a page, which the welcome tour and the sign-in that continues
// it share (D-135). A page moves with the pager beside the next page and never
// over it. It fades out and shrinks a little as it leaves the middle, while
// the next one fades in and grows. Halfway, both show a third, so that the
// screen is never empty. What stands still, such as the button at the bottom,
// changes in two halves: the old fades out, then the new fades in.

/** The spring of a page after a tap: it settles without overshoot (expo-animation skill). */
export const pageSpring = { duration: 400, dampingRatio: 1 } as const;

/** How far from the middle, in pages, a page has faded out. */
const fadeBy = 0.85;
/** The scale of a page one page from the middle. */
const leaving = 0.94;

/** The opacity of a page that is `far` pages from the middle. */
export function pageOpacity(far: number): number {
  'worklet';
  const share = Math.min(1, Math.abs(far) / fadeBy);
  return 1 - share * share * (3 - 2 * share);
}

/** The scale of a page that is `far` pages from the middle. */
export function pageScale(far: number): number {
  'worklet';
  return 1 - (1 - leaving) * Math.min(1, Math.abs(far));
}

/** The opacity of what leaves in the first half of a move, from 0 to 1. */
export function firstHalf(progress: number): number {
  'worklet';
  return Math.min(1, Math.max(0, 1 - progress / 0.5));
}

/** The opacity of what comes in the second half of a move, from 0 to 1. */
export function secondHalf(progress: number): number {
  'worklet';
  return Math.min(1, Math.max(0, (progress - 0.5) / 0.5));
}
