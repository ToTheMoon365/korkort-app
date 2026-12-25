// The two lights of Hela vägen (C60, D-204): the navy of the app's locks at
// night, before the learner has access, and the blue of Home's head by day.
// White has at least 6.9 to 1 on the night's blue, and the ink of the lines
// under the title 5.4 to 1. A purchase that waits for approval has the light
// of dawn, between the two, where both have at least 4.5 to 1 behind the
// words, in the upper part of the head.
import { colours } from '../design/tokens';
import { headColours } from '../home/headField';
import { roadColours } from '../home/road';

export interface WayLook {
  /** The field, from its top to its foot. */
  top: string;
  bottom: string;
  /** Its contour lines. */
  line: string;
  /** The title, and the lines under it. */
  title: string;
  ink: string;
  /** The tag beside the back button. */
  pill: string;
  pillInk: string;
  /** The pole of the flag. */
  pole: string;
}

export const night: WayLook = {
  top: '#173354',
  bottom: '#2c5b92',
  line: '#4674ab',
  title: '#ffffff',
  ink: '#d9e6f5',
  pill: '#33608f',
  pillInk: '#ffffff',
  pole: '#f1f4f8',
};

export const day: WayLook = {
  top: headColours.field,
  bottom: headColours.field,
  line: headColours.line,
  title: colours.text,
  ink: headColours.ink,
  pill: '#c9dcf2',
  pillInk: headColours.ink,
  pole: roadColours.flag,
};

/** How light it is while a purchase waits for approval, from 0 at night to 1 by day. */
export const dawn = 0.28;

/** The arm of the barrier: its white, and the yellow of its stripes. */
export const barrierColours = { arm: '#fffdf6', stripe: '#eaa81c' } as const;
