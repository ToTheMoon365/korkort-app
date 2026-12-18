// The layout that the steps of the sign-in share, S02 and S03, so that what
// the two have in common stands at the same place: the wave, the round back
// button on it, the title, the picture beside the title and the button at the
// bottom (sign-in-flow.png). Sizes are dp on a screen as large as the
// drawings', 393 × 852, and grow with the screen (D-136).
import { raisedWaveEdge } from '../design/RaisedWave';
import { minTouchSize, pageMargin, spacing } from '../design/tokens';

/** The space between the lowest point of the wave and the title. */
export const belowWave = spacing.xl + spacing.xs;

/** A share from 0 to 1 of the way from `short` to `tall`. */
function shareOf(height: number, short: number, tall: number): number {
  return Math.min(1, Math.max(0, (height - short) / (tall - short)));
}

/**
 * How much lower the title and the form stand on a tall screen, by the
 * screen's height: nothing on a short screen, where the form needs the room,
 * and up to 24 dp on a tall one. The picture beside the title stays where it
 * stands.
 */
const titleDrops = { short: 760, tall: 900, most: spacing.l } as const;

/** How much lower the title and the form stand on a screen of a height. */
export function titleDropFor(height: number): number {
  return titleDrops.most * shareOf(height, titleDrops.short, titleDrops.tall);
}

/**
 * The space above each group under the title, by the screen's height: 20 dp
 * on a short screen, so that the step fits above the button without
 * scrolling, and 28 dp from a screen as tall as the drawings.
 */
const groupGaps = {
  short: 720,
  tall: 852,
  least: spacing.m + spacing.xs,
  most: spacing.l + spacing.xs,
} as const;

/** The space above each group of a step on a screen of a height. */
export function groupGapFor(height: number): number {
  return (
    groupGaps.least +
    (groupGaps.most - groupGaps.least) * shareOf(height, groupGaps.short, groupGaps.tall)
  );
}

/** The round back button on the wave: 40 dp, in a target of 48, 10 dp below the status bar. */
export const roundSize = 40;
export const roundTop = 6;

/**
 * Where the target of the back button ends, from the top of the step. The
 * back button stands still when the keyboard moves the content up, so the
 * content stops under it, and what rises toward it fades.
 */
export function backBottom(insetsTop: number, fit: number): number {
  'worklet';
  return insetsTop + (roundTop + minTouchSize) * fit;
}
/** The keyboard height over which what the keyboard covers fades out. */
export const quietFade = 120;
/** How far the row under the button rises as it comes. */
export const quietRise = spacing.s;
/** From this far on the way in, a step hides what it comes in over, which has faded out by then. */
export const solidFrom = 0.85;

/**
 * The width of the picture beside the title, by the screen's height: small
 * on a short screen and larger on a tall one.
 */
const pictureSizes = { short: 720, tall: 1000, least: 84, most: 124 } as const;
/** The least width of the picture, where the wave leaves it less room: below it, the picture does not show. */
const leastPicture = 64;
/** The space between the title and the picture, and between the picture and the wave above it. */
const besideTitle = spacing.m;
const belowWaveEdge = spacing.s;

/** The line breaks of a title and an explanation: lines of even length, without a word alone on the last. */
export const evenLines = {
  textBreakStrategy: 'balanced',
  lineBreakStrategyIOS: 'push-out',
} as const;

/** The keyboard's options in an app that draws under the system bars on Android. */
export const edgeToEdge = {
  isStatusBarTranslucentAndroid: true,
  isNavigationBarTranslucentAndroid: true,
};

/** Where the picture beside the title stands, in the content, and whether it shows. */
export interface PictureBesideTitle {
  show: boolean;
  /** Its top in the content. */
  top: number;
  width: number;
}

/**
 * The picture beside the title: at the end edge, with its foot level with the
 * title's foot before the drop, lower than the wave and clear of the title.
 * Where the wave dips or a long title leaves less room, the picture is
 * smaller, and it shows only where it keeps its least size.
 */
export function pictureBesideTitle({
  width,
  height,
  fit,
  rtl,
  top,
  drop,
  title,
  pageWidth,
  ratio,
}: {
  /** The screen's size. */
  width: number;
  height: number;
  fit: number;
  rtl: boolean;
  /** Where the content starts on the screen, and how much lower a tall screen sets it. */
  top: number;
  drop: number;
  /** The title's place in the content, as wide as its longest line. */
  title: { y: number; width: number; height: number };
  /** The width of the content. */
  pageWidth: number;
  /** The picture's width divided by its height. */
  ratio: number;
}): PictureBesideTitle {
  const wanted =
    pictureSizes.least +
    (pictureSizes.most - pictureSizes.least) *
      shareOf(height, pictureSizes.short, pictureSizes.tall);
  const from = rtl ? pageMargin * fit : width - pageMargin * fit - wanted;
  const waveAbove = raisedWaveEdge(width, height, from, from + wanted) - top;
  const foot = title.y + title.height - drop;
  const room = pageWidth - title.width - besideTitle * fit;
  const pictureHeight = Math.min(
    wanted / ratio,
    foot - waveAbove - belowWaveEdge * fit,
    room / ratio,
  );
  const pictureWidth = pictureHeight * ratio;
  return {
    show: title.width > 0 && pictureWidth >= leastPicture,
    top: foot - pictureHeight,
    width: pictureWidth,
  };
}
