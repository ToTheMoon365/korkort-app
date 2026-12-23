import { describe, expect, it } from '@jest/globals';

import { colours, meaningColours } from '../design/tokens';
import { contrast } from '../test/contrast';

import { timeLook } from './timeLook';

/** The shares of an exam's time left, from all of it down to nothing, in steps of a hundredth. */
const shares = Array.from({ length: 101 }, (_, step) => 1 - step / 100);

describe('the colours of the clock of an exam (SWR-APP-250, D-187)', () => {
  it('TC-APP-206 stands in black on white until three tenths of the time are left', () => {
    for (const share of shares.filter((left) => left >= 0.3)) {
      expect(timeLook(share)).toMatchObject({
        ink: colours.text,
        mark: colours.text,
        ground: colours.surface,
      });
    }
  });

  it('TC-APP-206 changes with every step after that, through orange at a tenth to red at the end', () => {
    const late = shares.filter((left) => left < 0.3).map((share) => timeLook(share));
    expect(new Set(late.map(({ ink }) => ink)).size).toBe(late.length);
    expect(timeLook(0.1)).toMatchObject({
      mark: meaningColours.gap.mark,
      ground: meaningColours.gap.ground,
    });
    expect(timeLook(0)).toMatchObject({
      ink: meaningColours.wrong.ink,
      mark: meaningColours.wrong.mark,
      ground: meaningColours.wrong.ground,
    });
  });

  it('keeps the time easy to read at every share, at 4.5 to 1 or more (SWR-APP-075)', () => {
    for (const share of shares) {
      const { ink, ground } = timeLook(share);
      expect(contrast(ink, ground)).toBeGreaterThanOrEqual(4.5);
    }
  });
});
