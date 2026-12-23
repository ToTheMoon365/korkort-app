import { describe, expect, it } from '@jest/globals';

import { colours } from '../design/tokens';
import { contrast } from '../test/contrast';

import { timeLook } from './timeLook';

/** The shares of an exam's time left, from all of it down to nothing, in steps of a hundredth. */
const shares = Array.from({ length: 101 }, (_, step) => 1 - step / 100);

/** The hue of a colour in degrees round red, where orange and brown lie above 10, and its red over the others. */
function redness(hex: string): { hue: number; red: number } {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));
  return { hue: (60 * (g - b)) / (r - Math.min(g, b)), red: r - Math.max(g, b) };
}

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

  it('TC-APP-206 gets redder with every step after that until the time is out, and never orange or brown (D-194)', () => {
    const late = shares.filter((left) => left < 0.29).map((share) => redness(timeLook(share).ink));
    for (const [step, { red }] of late.entries()) {
      expect(red).toBeGreaterThan(late[step - 1]?.red ?? -Infinity);
    }
    for (const { ink, mark } of shares.filter((left) => left < 0.25).map(timeLook)) {
      for (const { hue } of [redness(ink), redness(mark)]) {
        expect(hue).toBeLessThan(5);
        expect(hue).toBeGreaterThan(-60);
      }
    }
    // Under a fifth of the time, it is red to everyone, and the clearest at the end.
    expect(redness(timeLook(0.2).ink).red).toBeGreaterThan(100);
    expect(redness(timeLook(0).ink).red).toBeGreaterThan(170);
  });

  it('keeps the time easy to read at every share, at 4.5 to 1 or more (SWR-APP-075)', () => {
    for (const share of shares) {
      const { ink, ground } = timeLook(share);
      expect(contrast(ink, ground)).toBeGreaterThanOrEqual(4.5);
    }
  });
});
