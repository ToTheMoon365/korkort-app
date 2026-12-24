// The colours of Boken (S39 to S41). Each part of the app has a colour of its
// own, which every page of the part follows, and Boken's is pistachio, which
// the PO chose on 2026-12-21 (D-157, docs/06-ux/mockups/04-home). Colour is
// never the only sign: the state of a moment has a symbol whose shape tells
// it, and a word for screen readers (SWR-APP-164).
import type { MomentState } from '@teoriproffs/core';

import { meaningColours, type Meaning } from '../design/tokens';

export const bookColours = {
  /** Boken's cards and the tags of its sources. */
  tint: '#eef5db',
  /** The tag of Boken, the number of a chapter and the Nu pill. */
  pill: '#dfecbc',
  /** The answered questions of a check. */
  line: '#a3c35c',
  /** Texts in Boken's colour, on its tint and its pill. */
  ink: '#46591a',
  /** The track of a chapter's ring, #e3e9d9 on white, which also shows on the ground of a press. */
  ringTrack: 'rgba(143, 167, 103, 0.25)',
  /** The green of progress, which fills a chapter's ring. */
  ring: meaningColours.good.mark,
  /** The line between the moments of a chapter. */
  rowLine: '#eee8de',
  /** The round behind the lock of a locked moment. */
  lockRound: '#f1eee8',
  /** The dots between the sources of a paragraph, which are decoration (D-160). */
  sourceDot: '#b9b2a6',
  /** The track of Gör kontrollen while the lesson has more to read, with Boken's ink at 6.7 to 1 (D-160). */
  readWait: '#f1eee8',
  /** How far the learner has read, which fills the track, with Boken's ink at 5.6 to 1 (D-160). */
  readFill: '#cfe39b',
  /** The edge of an answer option of a check. */
  optionEdge: '#d6cfc3',
} as const;

/**
 * How a state of a moment looks: its symbol's colour, its word's colour, how
 * much of the symbol is filled, and the head of the dialog that explains it.
 */
interface StateLook {
  /** Draws the symbol, at 3 to 1 or more on white and on the head. */
  mark: string;
  /** Writes the word, at 4.5 to 1 or more on white, on the milk white and on the head. */
  ink: string;
  /** The share of the symbol that is filled, as a ring fills. */
  fill: number;
  /** The soft tint of the state behind the head of the dialog (C34, D-159). */
  head: string;
}

/** The look of a state in the colours of its meaning, with the share of its symbol that is filled. */
function lookOf(meaning: Meaning, fill: number): StateLook {
  const { mark, ink, head } = meaningColours[meaning];
  return { mark, ink, fill, head };
}

/**
 * The look of each state of a moment (C33): full in green when every answer
 * of the latest check was right, half in orange when at least half were, a
 * quarter in red when fewer were, and empty in grey before the first check.
 */
export const stateLooks: Readonly<Record<MomentState, StateLook>> = {
  understood: lookOf('good', 1),
  'partly understood': lookOf('gap', 0.5),
  'not understood': lookOf('wrong', 0.25),
  'not done': lookOf('quiet', 0),
};

/** The states from understood to not done. */
export const stateOrder: readonly MomentState[] = [
  'understood',
  'partly understood',
  'not understood',
  'not done',
];
