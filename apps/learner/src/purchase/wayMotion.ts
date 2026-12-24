// The two seconds in which a purchase opens the learner's road (S49, D-204),
// as opening() in docs/06-ux/mockups/src/home/way.js draws them: the barrier
// opens, the night turns to day, and the car drives on. Meanwhile the access
// periods fade, and the list of what opens goes up to their place, where each
// part gets its check. The words of the offer are gone before the new ones
// come, so that no two stand in the same place.
//
// Everything follows one value that goes evenly from 0 to 1, so that it all
// keeps step.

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
  wordOut: [0.06, 0.17],
  wordIn: [0.21, 0.34],
  /** The check of the first part, and how much later each of the others comes. */
  check: [0.5, 0.66],
  checkAfter: 0.06,
} as const;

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

/** How much the words that change in place are covered, from 0 to 1. */
export function wordCover(value: number): number {
  'worklet';
  return stepOf(value, openingSteps.wordOut) * (1 - stepOf(value, openingSteps.wordIn));
}
