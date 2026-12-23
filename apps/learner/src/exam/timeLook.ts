// The colours of an exam's clock (C16, D-187, D-194). The clock is black on
// white until three tenths of the time are left, and then goes straight to
// red, with no orange or brown on the way, which gets redder and redder until
// the time is out (SWR-APP-250). The shares follow the exam's own time, so
// that a short exam and one with extended time redden at the same pace: in 50
// minutes, from 15 minutes left to a deep red at 10 and the clearest at 0.
import { colours } from '../design/tokens';
import { mixColours } from '../home/parts';

import { examLook } from './examLook';

interface TimeLook {
  /** The digits, at 4.5 to 1 or more on the ground. */
  ink: string;
  /** The lines beside the digits, which shorten with the time left. */
  mark: string;
  ground: string;
  /** The track of the lines. */
  track: string;
}

/** The share of the time left at which the clock starts to redden, and the one at which it is a deep red. */
const redFrom = 0.3;
const deepAt = 0.2;

const black: TimeLook = {
  ink: colours.text,
  mark: colours.text,
  ground: colours.surface,
  track: examLook.tint,
};
/** A deep red, whose hue leans to crimson, because a dark red that leans to orange looks brown. */
const deepRed: TimeLook = { ink: '#8c1526', mark: '#a91c2e', ground: '#fdf4f3', track: '#f3d3d3' };
/** The clearest red that is still easy to read. */
const red: TimeLook = { ink: '#d3161f', mark: '#e5242e', ground: '#fde8e6', track: '#f8c6c3' };

/** The look at `at`, from 0 to 1, on the way from one look to another. */
function between(from: TimeLook, to: TimeLook, at: number): TimeLook {
  return {
    ink: mixColours(from.ink, to.ink, at),
    mark: mixColours(from.mark, to.mark, at),
    ground: mixColours(from.ground, to.ground, at),
    track: mixColours(from.track, to.track, at),
  };
}

/** The colours of the clock with a share of the exam's time left, from 1 to 0. */
export function timeLook(share: number): TimeLook {
  if (share >= redFrom) return black;
  return share >= deepAt
    ? between(black, deepRed, (redFrom - share) / (redFrom - deepAt))
    : between(deepRed, red, (deepAt - share) / deepAt);
}
