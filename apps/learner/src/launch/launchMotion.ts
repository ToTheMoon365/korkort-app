// The motion of the launch screen (S29, SWR-APP-150), as pure functions of one clock, so that
// every part keeps time with the others and any moment can be drawn and checked on its own. The
// check is drawn with one sweep: the wing down to the turn, and from there the road and its two
// edges up towards the horizon. The road's lines stream towards the viewer and slow down into
// their places, as when a car rolls to a stop. Meanwhile a brush paints the name, letter by
// letter. The finished logo stands still for 2 s, and then the screen fades (D-198).

/** When each part moves, in ms after the launch screen appears. */
export const launchTimes = {
  /** Before this, only the colour shows, while the native splash screen fades out. */
  wing: { from: 250, to: 540 },
  road: { from: 500, to: 1450 },
  /** The right edge follows the road a moment later, so the road seems to unroll. */
  rightEdge: { from: 560, to: 1520 },
  lane: { from: 500, to: 2300 },
  /** The letters are painted one after the other, each this long, this much after the last. */
  name: { from: 700, letterMs: 440, staggerMs: 118 },
  tagline: { from: 1950, to: 2350 },
  /** The logo is a little larger while it is drawn, and settles into its size. */
  settle: { from: 250, to: 2300 },
  /** The finished logo stands still from here until the fade. */
  still: 2350,
  fade: { from: 4350, to: 4750 },
} as const;

/** How many lines pass the viewer while the road's lines stream. */
const passingLines = 7;
/** How far the wet tip of the brush runs ahead of the ink at most, in the logo's units. */
const wetTip = 26;

/** How far a part that moves between two times has come, from 0 to 1. */
function share(time: number, { from, to }: { from: number; to: number }): number {
  'worklet';
  return Math.min(1, Math.max(0, (time - from) / (to - from)));
}

function easeOut(x: number): number {
  'worklet';
  return 1 - (1 - x) ** 3;
}

function easeInOut(x: number): number {
  'worklet';
  return x < 0.5 ? 2 * x * x : 1 - 2 * (1 - x) * (1 - x);
}

/** How much of the wing is drawn, from 0 to 1. */
export function wingAt(time: number): number {
  'worklet';
  return easeInOut(share(time, launchTimes.wing));
}

/** How much of the road and its left edge is drawn, from 0 to 1. */
export function roadAt(time: number): number {
  'worklet';
  return easeOut(share(time, launchTimes.road));
}

/** How much of the road's right edge is drawn, from 0 to 1. */
export function rightEdgeAt(time: number): number {
  'worklet';
  return easeOut(share(time, launchTimes.rightEdge));
}

/** How many lines still have to pass before the road's lines lie in their places. */
export function linesAheadAt(time: number): number {
  'worklet';
  return passingLines * (1 - easeOut(share(time, launchTimes.lane)));
}

/** When a letter of the name is painted. */
export function letterTime(index: number): { from: number; to: number } {
  'worklet';
  const from = launchTimes.name.from + index * launchTimes.name.staggerMs;
  return { from, to: from + launchTimes.name.letterMs };
}

/** How much of a letter's way the brush has painted, from 0 to 1. */
export function paintedAt(time: number, index: number): number {
  'worklet';
  return easeInOut(share(time, letterTime(index)));
}

/** One stroke of the brush in a letter, in the logo's units. */
export interface LetterStroke {
  /** The place of the letter in the name. */
  index: number;
  /** The length of the letter's strokes before this one, and of all its strokes. */
  before: number;
  all: number;
  length: number;
  width: number;
}

/**
 * How far the brush has come along a stroke. The strokes of a letter follow each other without
 * a pause. The wet tip runs a little ahead of the ink, and the ink has caught up with it when
 * the letter is done.
 */
export function brushAt(time: number, way: LetterStroke, wet: boolean): number {
  'worklet';
  const painted = paintedAt(time, way.index);
  const ahead = wet ? wetTip * Math.sin(Math.PI * painted) : 0;
  return Math.min(way.length, Math.max(0, painted * way.all + ahead - way.before));
}

/** The size of the logo, as a share of its final size. */
export function sizeAt(time: number): number {
  'worklet';
  const settled = easeOut(share(time, launchTimes.settle));
  const leaving = share(time, launchTimes.fade) ** 2;
  return 1 + 0.06 * (1 - settled) + 0.06 * leaving;
}

/** How far the line about the app has come in, from 0 to 1. */
export function taglineAt(time: number): number {
  'worklet';
  return easeOut(share(time, launchTimes.tagline));
}

/** How much of the launch screen still covers the first screen, from 1 to 0. */
export function coverAt(time: number): number {
  'worklet';
  return 1 - easeInOut(share(time, launchTimes.fade));
}
