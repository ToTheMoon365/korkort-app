// The colours of an exam's clock (C16, D-187). The clock is black on white,
// and warms up more and more as the time runs out: through orange, the colour
// of what needs care, to red at the end (SWR-APP-250). The shares follow the
// exam's own time, so that a short exam and one with extended time warm up at
// the same pace: in 50 minutes, from 15 minutes left to orange at 5.
import { colours, meaningColours } from '../design/tokens';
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

/** The share of the time left at which the clock starts to warm up, and the one at which it is orange. */
const warmFrom = 0.3;
const orangeAt = 0.1;

const black: TimeLook = {
  ink: colours.text,
  mark: colours.text,
  ground: colours.surface,
  track: examLook.tint,
};

const { gap, wrong } = meaningColours;
const orange: TimeLook = {
  // Between the ink and the mark of a gap: clearly orange, and still easy to read.
  ink: mixColours(gap.ink, gap.mark, 0.4),
  mark: gap.mark,
  ground: gap.ground,
  track: mixColours(gap.ground, gap.mark, 0.2),
};
const red: TimeLook = {
  ink: wrong.ink,
  mark: wrong.mark,
  ground: wrong.ground,
  track: mixColours(wrong.ground, wrong.mark, 0.2),
};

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
  if (share >= warmFrom) return black;
  return share >= orangeAt
    ? between(black, orange, (warmFrom - share) / (warmFrom - orangeAt))
    : between(orange, red, (orangeAt - share) / orangeAt);
}
