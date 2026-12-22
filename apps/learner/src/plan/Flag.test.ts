// The colours of the flags of Din plan (C42, SWR-APP-203): each word in the
// colour of its meaning on its ground, and its dot or symbol on the ground.
import { describe, expect, it } from '@jest/globals';

import { contrast } from '../test/contrast';

import { meaningLooks } from './Flag';

describe('the colours of meaning (SWR-APP-203)', () => {
  it('TC-APP-159 writes each flag at 4.5 to 1 on its ground, and draws its dot at 2 to 1 or more', () => {
    for (const look of Object.values(meaningLooks)) {
      expect(contrast(look.ink, look.ground)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(look.mark, look.ground)).toBeGreaterThanOrEqual(2);
    }
  });
});
