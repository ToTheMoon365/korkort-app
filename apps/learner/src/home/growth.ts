// The motion between the head of Home and a page that grows out of it (C57):
// Framsteg (D-200) and the settings (D-207). The page begins as Home without
// its own words and drawings (homeFrame.ts), and grows out of it: the two white
// cards of Home become the first two of the page, while the ring stands still.
// In Framsteg the blue goes down and takes the cards with its edge, and the
// likely score makes room for the title first. The words of the head come in
// behind the edge as it gives each line room, and then the cards get their
// words, so that nothing overlaps and no frame is empty. On the way back the
// words go out first.
//
// Everything follows one value, the shape, so that all of it keeps step.
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Easing,
  useSharedValue,
  withDelay,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { between } from './headField';
import {
  enterHome,
  giveWay,
  hideHome,
  homeFrame,
  pageStaysUnder,
  refreshHome,
  standReady,
  type CardFrame,
  type GrownPage,
  type HomeFrame,
} from './homeFrame';

/** The shape starts from rest, since the learner looks at it, and settles slowly. */
const shapeIn = { duration: 480, easing: Easing.bezier(0.3, 0, 0.1, 1) } as const;
const shapeOut = { duration: 320, easing: Easing.bezier(0.4, 0, 0.35, 1) } as const;
/** In ms: the page's words go out, the shape starts back as they do, and an iPhone gets Home as it stands nearly still. */
const back = { words: 110, wait: 50, home: 50 + 270 } as const;
/**
 * From where to where on the way of the shape the score moves, and the words of
 * the head and of the cards come in. The cards have nearly their own heights
 * by then, so that none reaches into the next.
 */
const steps = { score: [0, 0.45], head: [0.3, 0.75], cards: [0.87, 0.98] } as const;

/** How far a page has grown out of Home. */
export interface Growth {
  /** How Home stands under the page, or undefined for a page that came in another way. */
  home: SharedValue<HomeFrame | undefined>;
  /** The shape of the page, from 0, as Home, to 1, as itself. */
  shape: SharedValue<number>;
  /** How much of its own words the page lets in, from 0 to 1. They go out before the way back. */
  own: SharedValue<number>;
}

function shareOf(value: number, [from, to]: readonly [number, number]): number {
  'worklet';
  return Math.min(1, Math.max(0, (value - from) / (to - from)));
}

/** How far the likely score has gone from its place on Home to its place on the page, from 0 to 1. */
export function scoreMoved({ shape }: Growth): number {
  'worklet';
  return shareOf(shape.get(), steps.score);
}

/** How much of the head's words may show, from 0 to 1. */
export function headIn({ shape, own }: Growth): number {
  'worklet';
  return Math.min(own.get(), shareOf(shape.get(), steps.head));
}

/** How much shows of the cards' words, of the bar and of the button's word, from 0 to 1. */
export function cardsIn({ shape, own }: Growth): number {
  'worklet';
  return Math.min(own.get(), shareOf(shape.get(), steps.cards));
}

/** Whether the page lets Home through, which stands under it in the very same shape until the page grows and once it is back. */
export function letsThrough({ shape }: Growth): boolean {
  'worklet';
  return pageStaysUnder && shape.get() === 0;
}

/** The frame of one of Home's cards on its way to a card of the page, or in its place when the page has no such card. */
export function cardOnTheWay(
  home: CardFrame,
  page: CardFrame | undefined,
  scroll: number,
  shape: number,
): CardFrame {
  'worklet';
  return page === undefined
    ? home
    : {
        top: between(home.top, page.top - scroll, shape),
        height: between(home.height, page.height, shape),
      };
}

/**
 * How much of a line of the head shows as the edge of the blue goes down over
 * its end, from `home` to `page`: nothing until the edge has passed under the
 * line, and all of it `fade` dp later, or once the edge is where it ends.
 */
export function roomFor(
  bottom: number,
  { home, page }: { home: number; page: number },
  shape: number,
  fade: number,
): number {
  'worklet';
  const from = Math.min(bottom, page - fade);
  return Math.min(1, Math.max(0, (between(home, page, shape) - from) / fade));
}

export interface GrowingPage extends Growth {
  /** Whether the page stands still as itself, and takes touches. */
  settled: boolean;
  /**
   * Goes back into Home, and calls `done` as it stands there, or gives false
   * when the page did not grow out of Home as it is now. With `changed`, Home
   * reads its figures again first.
   */
  leave: (now: { width: number; changed: boolean }, done: () => void) => boolean;
}

/**
 * The motion of a page that the learner opened from the head of Home, or a
 * page at rest when Home does not stand under it.
 */
export function useGrowth(page: GrownPage, fromHome: boolean): GrowingPage {
  const [start] = useState(() => (fromHome ? homeFrame() : undefined));
  const home = useSharedValue(start);
  const shape = useSharedValue(start === undefined ? 1 : 0);
  const own = useSharedValue(1);
  const [settled, setSettled] = useState(start === undefined);
  const phase = useRef<'waiting' | 'growing' | 'still' | 'leaving'>(
    start === undefined ? 'still' : 'waiting',
  );

  // Home waits for the page to stand ready, since building it would hold up the motion.
  useEffect(() => (start === undefined ? undefined : afterDrawing(standReady)), [start]);

  // The page grows as it comes into view, once it has been drawn, so that the
  // first frames of the motion are not lost. So does a page that another one
  // covered on its way back.
  useFocusEffect(
    useCallback(() => {
      if (phase.current === 'still') return undefined;
      phase.current = 'waiting';
      return afterDrawing(() => {
        phase.current = 'growing';
        // Home may have scrolled since the page was built.
        const now = homeFrame();
        if (now !== undefined) home.set(now);
        own.set(1);
        growFrom(page, shape, () => {
          phase.current = 'still';
          setSettled(true);
        });
      });
    }, [home, own, page, shape]),
  );

  function leave({ width, changed }: { width: number; changed: boolean }, done: () => void) {
    if (start === undefined || homeFrame()?.width !== width) return false;
    if (phase.current === 'waiting') return false;
    if (phase.current === 'leaving') return true;
    phase.current = 'leaving';
    setSettled(false);
    const shrink = () => {
      hideHome(page);
      home.set(homeFrame() ?? start);
      own.set(withTiming(0, { duration: back.words }));
      shrinkInto(shape, done);
    };
    if (changed) {
      // Home says how it stands once it is laid out again. The page waits for that, so that nothing stops on the way.
      refreshHome();
      afterDrawing(shrink);
    } else shrink();
    return true;
  }

  return { home, shape, own, settled, leave };
}

/** Lets the page grow, as soon as Home has given way under it, or at once where the page has taken its place. */
function growFrom(page: GrownPage, shape: SharedValue<number>, done: () => void) {
  const grown = (finished?: boolean) => {
    'worklet';
    if (finished === true) scheduleOnRN(done);
  };
  const grow = () => {
    'worklet';
    shape.set(withTiming(1, shapeIn, grown));
  };
  if (pageStaysUnder) giveWay(page, grow);
  else grow();
}

/**
 * Takes the shape back to Home, and calls `done` to close the page. Where Home
 * stays under the page, its words come in as the shape stands still, and
 * nothing waits for `done`. An iPhone gets Home with `done`, so there it comes
 * a little before that.
 */
function shrinkInto(shape: SharedValue<number>, done: () => void) {
  if (!pageStaysUnder) {
    shape.set(withDelay(back.wait, withTiming(0, shapeOut)));
    setTimeout(done, back.home);
    return;
  }
  const arrived = (finished?: boolean) => {
    'worklet';
    // Home never stays without its words, even when the page went away in the middle.
    enterHome();
    if (finished === true) scheduleOnRN(done);
  };
  shape.set(withDelay(back.wait, withTiming(0, shapeOut, arrived)));
}

/**
 * Calls `then` once what React has just changed is on the screen. The next
 * frame takes it in and draws it, except that Android puts a new page up after
 * that frame and draws it in the one after.
 */
function afterDrawing(then: () => void): () => void {
  let frame = 0;
  const wait = (frames: number) => {
    frame = requestAnimationFrame(() => {
      if (frames === 1) then();
      else wait(frames - 1);
    });
  };
  wait(pageStaysUnder ? 3 : 2);
  return () => {
    cancelAnimationFrame(frame);
  };
}
