import type { TokenUsage } from './answer.ts';

/** Prices in US dollars per million tokens, before VAT. */
export interface TokenPrices {
  input: number;
  output: number;
  cacheWrite5m: number;
  cacheWrite1h: number;
  cacheRead: number;
}

/** The price table in the gateway's configuration (SWR-AI-011). */
export interface PriceTable {
  /** The prices of a call whose prompt is not longer than `longPrompt.above` tokens. */
  standard: TokenPrices;
  /** The prices of every token of a call with a longer prompt. */
  longPrompt?: { above: number; prices: TokenPrices };
}

/**
 * The prices of the pilot: Claude Haiku 5.5 through Bedrock's EU inference
 * profile, at the list price plus the profile's 10% (ADR-005, section 4).
 * A five-minute cache write costs 1.25 times the input price, an hour-long
 * write twice the input price and a cache read a tenth of it. A prompt above
 * 100,000 tokens costs five times as much. They are checked against AWS's
 * price list with the other checks before go-live (ADR-005, section 6).
 */
export const pilotPrices: PriceTable = {
  standard: {
    input: 0.11,
    output: 0.55,
    cacheWrite5m: 0.1375,
    cacheWrite1h: 0.22,
    cacheRead: 0.011,
  },
  longPrompt: {
    above: 100_000,
    prices: {
      input: 0.55,
      output: 2.75,
      cacheWrite5m: 0.6875,
      cacheWrite1h: 1.1,
      cacheRead: 0.055,
    },
  },
};

/**
 * The monthly cap of the pilot in US dollars before VAT, which is about SEK
 * 500 with VAT (ADR-005, section 5, D-042). The business owner changes it
 * in the admin (SWR-ADM-002).
 */
export const pilotMonthlyCap = 36;

/** The cost of a model call in US dollars before VAT, from its tokens and the price table (SWR-AI-011). */
export function callCost(usage: TokenUsage, table: PriceTable): number {
  const prompt = usage.input + usage.cacheWrite5m + usage.cacheWrite1h + usage.cacheRead;
  const prices =
    table.longPrompt !== undefined && prompt > table.longPrompt.above
      ? table.longPrompt.prices
      : table.standard;
  const dollarsPerMillion =
    usage.input * prices.input +
    usage.cacheWrite5m * prices.cacheWrite5m +
    usage.cacheWrite1h * prices.cacheWrite1h +
    usage.cacheRead * prices.cacheRead +
    usage.output * prices.output;
  return dollarsPerMillion / 1_000_000;
}

/** Whether the month's total has reached the cap, so that the gateway makes no more model calls (SWR-AI-012). */
export function capReached(monthTotal: number, monthlyCap: number): boolean {
  return monthTotal >= monthlyCap;
}
