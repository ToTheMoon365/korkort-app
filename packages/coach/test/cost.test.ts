import { describe, expect, it } from 'vitest';

import {
  callCost,
  capReached,
  pilotMonthlyCap,
  pilotPrices,
  type PriceTable,
  type TokenUsage,
} from '../src/index.ts';

const none: TokenUsage = { input: 0, cacheWrite5m: 0, cacheWrite1h: 0, cacheRead: 0, output: 0 };

/** Prices with one dollar per million tokens of each kind, apart from the given ones. */
function prices(changes: Partial<PriceTable['standard']> = {}): PriceTable {
  return {
    standard: { input: 1, output: 1, cacheWrite5m: 1, cacheWrite1h: 1, cacheRead: 1, ...changes },
  };
}

describe('the cost of a model call (SWR-AI-011)', () => {
  it('prices each kind of token by the price table', () => {
    const table = prices({
      input: 2,
      output: 10,
      cacheWrite5m: 3,
      cacheWrite1h: 4,
      cacheRead: 0.5,
    });
    expect(callCost({ ...none, input: 1_000_000 }, table)).toBe(2);
    expect(callCost({ ...none, output: 1_000_000 }, table)).toBe(10);
    expect(callCost({ ...none, cacheWrite5m: 1_000_000 }, table)).toBe(3);
    expect(callCost({ ...none, cacheWrite1h: 1_000_000 }, table)).toBe(4);
    expect(callCost({ ...none, cacheRead: 1_000_000 }, table)).toBe(0.5);
    expect(
      callCost(
        { input: 500_000, cacheWrite5m: 0, cacheWrite1h: 0, cacheRead: 0, output: 100_000 },
        table,
      ),
    ).toBe(2);
  });

  it('prices every token of a long prompt at the long-prompt prices', () => {
    const table: PriceTable = {
      ...prices(),
      longPrompt: { above: 1000, prices: prices({ input: 5, output: 5, cacheRead: 5 }).standard },
    };
    expect(callCost({ ...none, input: 400, cacheRead: 600, output: 1_000 }, table)).toBeCloseTo(
      2000 / 1e6,
      12,
    );
    expect(callCost({ ...none, input: 401, cacheRead: 600, output: 1_000 }, table)).toBeCloseTo(
      10_005 / 1e6,
      12,
    );
  });

  it('gives the pilot about the cost per question that ADR-005 estimates', () => {
    // ADR-005, section 4: about 3,500 input and 500 output tokens, without caching.
    const question = { ...none, input: 3500, output: 500 };
    expect(callCost(question, pilotPrices)).toBeCloseTo(0.00066, 8);
    // With the instructions and sources read from the cache on a follow-up question.
    const followUp = { ...none, input: 500, cacheRead: 3000, output: 500 };
    expect(callCost(followUp, pilotPrices)).toBeLessThan(callCost(question, pilotPrices));
  });
});

describe('the monthly cap (SWR-AI-012)', () => {
  it('is reached when the total equals or passes the cap', () => {
    expect(pilotMonthlyCap).toBe(36);
    expect(capReached(35.999_999, 36)).toBe(false);
    expect(capReached(36, 36)).toBe(true);
    expect(capReached(36.01, 36)).toBe(true);
    // A raised cap lets the calls start again.
    expect(capReached(36.01, 40)).toBe(false);
  });
});
