// How Home gives way to a page that grows out of its head and goes back into
// it (C57): Framsteg, behind the head itself (D-200), and the settings, behind
// its gear (D-207). As the learner taps, the page is made ready out of sight.
// Then all of Home that the page does not have goes out: its words and
// drawings, but not the blue, the ring, the white of its cards and the blue of
// its button. The page goes on from that picture, without a transition of its
// own, so that nothing jumps.
import { Platform } from 'react-native';
import { Easing, makeMutable, withDelay, withSequence, withTiming } from 'react-native-reanimated';

import type { Heights } from './headField';

/**
 * Whether the page below stays drawn under one that grows out of it or fades
 * in over it. Android takes a page off the screen once another covers it, and
 * shows an empty frame as it puts it back, so there the page opens as one that
 * lets the one below through, and is ready over Home before Home gives way. On
 * an iPhone only an ordinary page has the swipe back, so there the page is
 * made ready beside Home, and takes its place.
 */
export const pageStaysUnder = Platform.OS === 'android';

/** A page that grows out of the head of Home. */
export type GrownPage = 'progress' | 'settings';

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
  /** How much shows of the contour lines in the blue, which a scrolled head has not. */
  lines: number;
}

export interface HomeFrame extends HeadFrame {
  /** The width of the window, since a turned phone has another Home. */
  width: number;
  /** Din plan's card and the card of the doors. */
  cards: readonly CardFrame[];
  /** The white sheet at the foot: how high it is, and where its button stands in it, when it has one. */
  foot: { height: number; button: CardFrame | undefined };
}

interface HomeOnScreen {
  /** How Home stands now, or undefined while it is not laid out. */
  frame: () => HomeFrame | undefined;
  /** Reads what Home shows again, after the learner has practised over it. */
  refresh: () => void;
}

/**
 * In ms: how long what Home does not share with the page takes to go out and
 * to come back, and how long Home then stays without it, out of sight. On an
 * iPhone also the longest wait for the page, and when it opens as Home goes
 * out, so that it takes the place of Home as the last of it has gone.
 */
const times = { out: 130, back: 190, hidden: 1500, patience: 700, open: 80 } as const;
/** The words and the drawings go first, and then the white sheet at the foot, whose doors never shine through its words. */
const wordsFirst = 0.55;
/** On the way in the sheet comes quickly, so that Home does not stand long without its words. */
const entrance = { duration: times.back, easing: Easing.out(Easing.quad) };

/**
 * How far what Home does not share with the page has gone, from 0 to 1. A
 * style reads it itself and gives it to the functions below, because a style
 * does not follow a value that only a function inside it reads.
 */
export const homeGone = makeMutable(0);

/**
 * The page that Home gives way to. Framsteg has Home's likely score too, and
 * its button at the same place, but no sheet under it. The settings have the
 * whole head of Home, whose lines stay, and take its foot down.
 */
export const homeOpens = makeMutable<GrownPage>('progress');

/** How far the words and the drawings of Home have gone, from 0 to 1. */
export function wordsGone(gone: number): number {
  'worklet';
  return Math.min(1, gone / wordsFirst);
}

/** How far the white sheet at the foot of Home has gone, from 0 to 1. */
export function sheetGone(gone: number, opens: GrownPage): number {
  'worklet';
  return opens === 'settings' ? 0 : Math.max(0, (gone - wordsFirst) / (1 - wordsFirst));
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
 * Opens a page in the place of Home, once it stands ready out of sight.
 *
 * @param prepare Makes the page ready, which then calls `standReady`.
 */
export function openInPlace(page: GrownPage, prepare: () => void, open: () => void): void {
  const go = () => {
    if (whenReady !== go) return;
    whenReady = undefined;
    giveWay(page);
    setTimeout(open, times.open);
  };
  whenReady = go;
  setTimeout(go, times.patience);
  prepare();
}

/** The page stands ready out of sight. */
export function standReady(): void {
  whenReady?.();
}

/**
 * All of Home that is not in the page goes out, and then `grow` goes on, a
 * worklet. Home comes back by itself under the page, so that a swipe from the
 * edge of an iPhone finds it whole, and so does a learner whose page never
 * came.
 */
export function giveWay(page: GrownPage, grow?: () => void): void {
  homeOpens.set(page);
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

/** Home without its own words and drawings, as the page goes back into it. */
export function hideHome(page: GrownPage): void {
  homeOpens.set(page);
  homeGone.set(1);
}

/** Home's own words and drawings come in, as Home comes into view. */
export function enterHome(): void {
  'worklet';
  homeGone.set(withTiming(0, entrance));
}
