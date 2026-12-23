/** How far, in pages, a swipe carries the page before it changes to the next one. */
const farEnough = 0.3;
/** How fast, in pages a second, a short swipe changes the page. */
const fastEnough = 1;

/**
 * Where a swipe through the signs ends (S47): at the sign after or before
 * the one it began on, when the learner has carried the page far enough or
 * let it go fast enough in that direction, and otherwise back where it was.
 * A swipe never goes past the first or the last sign.
 */
export function swipeTo(from: number, place: number, velocity: number, count: number): number {
  'worklet';
  const moved = place - from;
  const on = moved > farEnough || (moved > 0 && velocity > fastEnough);
  const back = moved < -farEnough || (moved < 0 && velocity < -fastEnough);
  const to = on ? from + 1 : back ? from - 1 : from;
  return Math.min(count - 1, Math.max(0, to));
}
