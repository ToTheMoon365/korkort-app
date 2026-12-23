// The review sample of SWR-CMS-031: the approver checks a random part of the
// new and changed items of each release before approving it.
import { seededRandom } from '@teoriproffs/core';

/** 10 % of the items, rounded up, but at least 20, or all of them when there are fewer. */
export function reviewSampleSize(count: number): number {
  return count <= 20 ? count : Math.max(20, Math.ceil(count / 10));
}

/**
 * Draws the review sample from the keys of the new and changed items. Each
 * key gets a random rank from the seed, and the lowest ranks form the sample.
 * The same keys and seed always give the same sample, in whatever order the
 * keys come, so that anyone can repeat the draw.
 */
export function drawReviewSample(keys: readonly string[], seed: number): string[] {
  const random = seededRandom(seed);
  const ranked = [...new Set(keys)].sort().map((key) => ({ key, rank: random() }));
  return ranked
    .sort((a, b) => a.rank - b.rank)
    .slice(0, reviewSampleSize(ranked.length))
    .map(({ key }) => key)
    .sort();
}
