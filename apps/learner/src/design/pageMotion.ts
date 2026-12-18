// The motion of a page, which the welcome tour and the sign-in that continues
// it share (D-135). A page moves with the pager beside the next page and never
// over it. It fades out and shrinks a little as it leaves the middle, while
// the next one fades in and grows. Halfway, both show a third, so that the
// screen is never empty. What stands still, such as the button at the bottom,
// changes in two halves: the old fades out, then the new fades in.
import { ReduceMotion, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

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

/** How long a page fades in or out when the system reduces motion. */
const pageFade = 300;

/**
 * Moves a page's value to `to` as the tour's Next does: with the page's
 * spring, or with a fade of 300 ms when the system reduces motion, since the
 * fade stays and only the movement goes. `done` runs on the JS thread when
 * the value arrives.
 */
export function toPage(to: number, reduceMotion: boolean, done?: () => void): number {
  const finish = (finished?: boolean) => {
    'worklet';
    if (finished === true && done !== undefined) scheduleOnRN(done);
  };
  return reduceMotion
    ? withTiming(to, { duration: pageFade, reduceMotion: ReduceMotion.Never }, finish)
    : withSpring(to, { ...pageSpring, reduceMotion: ReduceMotion.Never }, finish);
}

/**
 * Starts an animation of something on a page when the page looks arrived,
 * after the time of the page's spring or fade, and runs `atStart` on the JS
 * thread in the same moment, such as the haptic of a check that comes on.
 * The spring itself reports its end later, when it has come fully to rest.
 */
export function whenArrived(reduceMotion: boolean, animation: number, atStart: () => void): number {
  const start = (finished?: boolean) => {
    'worklet';
    if (finished === true) scheduleOnRN(atStart);
  };
  return withSequence(
    withTiming(
      0,
      {
        duration: reduceMotion ? pageFade : pageSpring.duration,
        reduceMotion: ReduceMotion.Never,
      },
      start,
    ),
    animation,
  );
}
