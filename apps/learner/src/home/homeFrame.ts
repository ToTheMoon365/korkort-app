// How Home gives way to Framsteg, which grows out of the head of Home and
// goes back into it (C57, D-200). As the learner taps the head, Framsteg is
// made ready out of sight. Then all of Home that is not in Framsteg goes out:
// its words and drawings, but not the blue, the ring, the likely score, the
// white of its cards and the blue of its button. Framsteg goes on from that
// picture, without a transition of its own, so that nothing jumps.
import { Platform } from 'react-native';
import { Easing, makeMutable, withDelay, withSequence, withTiming } from 'react-native-reanimated';

import type { Heights } from './headField';

/**
 * Whether Home stays drawn under Framsteg. Android takes a page off the screen
 * once another covers it, and shows an empty frame as it puts it back, so
 * there Framsteg opens as a page that lets Home through, and is ready over it
 * before Home gives way. On an iPhone only an ordinary page has the swipe
 * back, so there Framsteg is made ready beside Home, and takes its place.
 */
export const homeStaysUnder = Platform.OS === 'android';

/** A white card on the screen, in dp from the top of the screen. */
export interface CardFrame {
  top: number;
  height: number;
}

/** The head of Home as it stands on the screen, which scrolls into a bar. */
export interface HeadFrame {
  /** The edge of the blue. */
  edge: Heights;
  /** How far the ring has moved along the bar, its middle, and its size against its size at rest. */
  ring: { along: number; middle: number; scale: number };
  /** The likely score, when Home has one: its middle, its size against its size at rest, and how much of it shows. */
  score: { middle: number; scale: number; shown: number } | undefined;
}

export interface HomeFrame extends HeadFrame {
  /** The width of the window, since a turned phone has another Home. */
  width: number;
  /** Din plan's card and the card of the doors. */
  cards: readonly CardFrame[];
}

interface HomeOnScreen {
  /** How Home stands now, or undefined while it is not laid out. */
  frame: () => HomeFrame | undefined;
  /** Reads what Home shows again, after the learner has practised over it. */
  refresh: () => void;
}

/**
 * In ms: how long what Home does not share with Framsteg takes to go out and
 * to come back, and how long Home then stays without it, out of sight. On an
 * iPhone also the longest wait for Framsteg, and when it opens as Home goes
 * out, so that it takes the place of Home as the last of it has gone.
 */
const times = { out: 130, back: 190, hidden: 1500, patience: 700, open: 80 } as const;
/** The words and the drawings go first, and then the white sheet at the foot, whose doors never shine through its words. */
const wordsFirst = 0.55;
/** On the way in the sheet comes quickly, so that Home does not stand long without its words. */
const entrance = { duration: times.back, easing: Easing.out(Easing.quad) };

/**
 * How far what Home does not share with Framsteg has gone, from 0 to 1. A
 * style reads it itself and gives it to the functions below, because a style
 * does not follow a value that only a function inside it reads.
 */
export const homeGone = makeMutable(0);

/** How far the words and the drawings of Home have gone, from 0 to 1. */
export function wordsGone(gone: number): number {
  'worklet';
  return Math.min(1, gone / wordsFirst);
}

/** How far the white sheet at the foot of Home has gone, from 0 to 1. */
export function sheetGone(gone: number): number {
  'worklet';
  return Math.max(0, (gone - wordsFirst) / (1 - wordsFirst));
}

let home: HomeOnScreen | undefined;
let whenReady: (() => void) | undefined;

/** Home tells how it stands, until the returned function takes it back. */
export function showHome(shown: HomeOnScreen): () => void {
  home = shown;
  return () => {
    if (home === shown) home = undefined;
  };
}

export function homeFrame(): HomeFrame | undefined {
  return home?.frame();
}

export function refreshHome(): void {
  home?.refresh();
}

/**
 * Opens Framsteg in the place of Home, once it stands ready out of sight.
 *
 * @param prepare Makes Framsteg ready, which then calls `standReady`.
 */
export function openInPlace(prepare: () => void, open: () => void): void {
  const go = () => {
    if (whenReady !== go) return;
    whenReady = undefined;
    giveWay();
    setTimeout(open, times.open);
  };
  whenReady = go;
  setTimeout(go, times.patience);
  prepare();
}

/** Framsteg stands ready out of sight. */
export function standReady(): void {
  whenReady?.();
}

/**
 * All of Home that is not in Framsteg goes out, and then `grow` goes on, a
 * worklet. Home comes back by itself under Framsteg, so that a swipe from the
 * edge of an iPhone finds it whole, and so does a learner whose Framsteg never
 * came.
 */
export function giveWay(grow?: () => void): void {
  const gone = (finished?: boolean) => {
    'worklet';
    if (finished === true) grow?.();
  };
  homeGone.set(
    withSequence(
      withTiming(1, { duration: times.out }, gone),
      withDelay(times.hidden, withTiming(0, { duration: 0 })),
    ),
  );
}

/** Home without its own words and drawings, as Framsteg goes back into it. */
export function hideHome(): void {
  homeGone.set(1);
}

/** Home's own words and drawings come in, as Home comes into view. */
export function enterHome(): void {
  'worklet';
  homeGone.set(withTiming(0, entrance));
}
