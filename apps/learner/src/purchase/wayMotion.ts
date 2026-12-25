// The two seconds in which a purchase opens the learner's road (S49, D-204),
// as opening() in docs/06-ux/mockups/src/home/way.js draws them: the barrier
// opens, the night turns to day, and the car drives on. Meanwhile the access
// periods fade, and the list of what opens goes up to their place, where each
// part gets its check. The words of the offer are gone before the new ones
// come, so that no two stand in the same place.
//
// Everything follows one value that goes evenly from 0 to 1, so that it all
// keeps step. What React changes meanwhile, such as the word of the button,
// changes while it is out of sight.
import { useEffect, useEffectEvent, useState } from 'react';
import {
  Easing,
  ReduceMotion,
  useReducedMotion,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { sheetLeaving } from '../design/Sheet';

/** A value that a drawing follows and never sets. */
export type Followed = Readonly<Pick<SharedValue<number>, 'get'>>;

/** How long the road takes to open, in ms. */
const openingTime = 2000;
/** How long it waits before it opens, until the sheet of the purchase has gone and the page is at its top, in ms. */
const lead = sheetLeaving + 80;

/** From where to where of the two seconds each part of the motion goes. */
export const openingSteps = {
  barrier: [0, 0.3],
  day: [0.06, 0.58],
  car: [0.2, 1],
  /** The access periods go out, and the list goes up to their place. */
  periods: [0.02, 0.19],
  list: [0.08, 0.44],
  /** The words of the head: those of the offer, and those of the opened road. */
  offerWords: [0.08, 0.29],
  openWords: [0.32, 0.49],
  /** The title of the list and the word of the button go out, change, and come in. */
  wordOut: [0.05, 0.16],
  wordIn: [0.24, 0.36],
  /** The check of the first part, and how much later each of the others comes. */
  check: [0.5, 0.66],
  checkAfter: 0.06,
} as const;

/** When the words change, while they are out of sight, and when the status bar gets the ink of the day. */
const wordChange = 0.18;
const dayBreaks = 0.32;

/** How far the page has come: before the opening, with the new words, by day, and with only what the learner has now. */
export type OpeningStage = 'before' | 'words' | 'day' | 'done';

/**
 * Opens the road once `opens` is true. With reduced motion the opened road
 * shows at once.
 *
 * @param onStart Runs as the barrier starts to open, such as for the haptic.
 */
export function useOpening(
  opens: boolean,
  onStart: () => void,
): { change: SharedValue<number>; stage: OpeningStage } {
  const reduceMotion = useReducedMotion();
  const change = useSharedValue(0);
  const [stage, setStage] = useState<OpeningStage>('before');
  const started = useEffectEvent(onStart);
  useEffect(() => {
    if (!opens) return undefined;
    const time = reduceMotion ? 0 : openingTime;
    const timers = [
      setTimeout(() => {
        const even = { duration: time, easing: Easing.linear, reduceMotion: ReduceMotion.Never };
        change.set(withTiming(1, even));
        started();
      }, lead),
      ...(
        [
          [wordChange, 'words'],
          [dayBreaks, 'day'],
          [1, 'done'],
        ] as const
      ).map(([at, next]) =>
        setTimeout(
          () => {
            setStage(next);
          },
          lead + at * time,
        ),
      ),
    ];
    return () => {
      timers.forEach(clearTimeout);
    };
  }, [opens, change, reduceMotion]);
  return { change, stage };
}

/** How far a part of the motion has gone, from 0 to 1. */
export function stepOf(value: number, [from, to]: readonly [number, number], after = 0): number {
  'worklet';
  return Math.min(1, Math.max(0, (value - after - from) / (to - from)));
}

/** Starts and ends slowly, for what moves or changes in place. */
export function smooth(share: number): number {
  'worklet';
  return share * share * (3 - 2 * share);
}

/** Starts fast and settles, for what opens or comes. */
export function settle(share: number): number {
  'worklet';
  return 1 - (1 - share) ** 4;
}

/** How light it is, from 0 at night to 1 by day, when the opening began in the light `from`. */
export function lightAt(value: number, from: number): number {
  'worklet';
  return from + (1 - from) * smooth(stepOf(value, openingSteps.day));
}

/** How much the words that change in place are covered, from 0 to 1. */
export function wordCover(value: number): number {
  'worklet';
  return stepOf(value, openingSteps.wordOut) * (1 - stepOf(value, openingSteps.wordIn));
}
