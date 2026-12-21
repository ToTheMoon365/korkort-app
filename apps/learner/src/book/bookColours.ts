// The colours of Boken (S39 to S41). Each part of the app has a colour of its
// own, which every page of the part follows, and Boken's is pistachio, which
// the PO chose on 2026-12-21 (D-157, docs/06-ux/mockups/04-home). Colour is
// never the only sign: the state of a moment has a symbol whose shape tells
// it, and a word for screen readers (SWR-APP-164).
import type { MomentState } from '@kortklar/core';

import { colours } from '../design/tokens';

export const bookColours = {
  /** Boken's cards and the tags of its sources. */
  tint: '#eef5db',
  /** The tag of Boken, the number of a chapter and the Nu pill. */
  pill: '#dfecbc',
  /** How far the learner has read, and the answered questions of a check. */
  line: '#a3c35c',
  /** Texts in Boken's colour, on its tint and its pill. */
  ink: '#46591a',
  /** The track of a chapter's ring. */
  ringTrack: '#e3e9d9',
  /** The green of progress, which fills a chapter's ring. */
  ring: '#16a34a',
  /** The line between the moments of a chapter. */
  rowLine: '#eee8de',
  /** The round behind the lock of a locked moment. */
  lockRound: '#f1eee8',
  /** The track of the line of how far the learner has read. */
  readTrack: '#ece6dc',
  /** The edge of an answer option of a check. */
  optionEdge: '#d6cfc3',
} as const;

/** How a state of a moment looks: its symbol's colour, its word's colour, and how much of the symbol is filled. */
interface StateLook {
  /** Draws the symbol, at 3 to 1 or more on white. */
  mark: string;
  /** Writes the word, at 4.5 to 1 or more on white and on the milk white. */
  ink: string;
  /** The share of the symbol that is filled, as a ring fills. */
  fill: number;
}

/**
 * The look of each state of a moment (C33): full in green when every answer
 * of the latest check was right, half in orange when at least half were, a
 * quarter in red when fewer were, and empty in grey before the first check.
 */
export const stateLooks: Readonly<Record<MomentState, StateLook>> = {
  understood: { mark: '#16a34a', ink: colours.correct, fill: 1 },
  'partly understood': { mark: '#d26a0c', ink: colours.warning, fill: 0.5 },
  'not understood': { mark: '#c9372c', ink: colours.incorrect, fill: 0.25 },
  'not done': { mark: colours.border, ink: colours.mutedText, fill: 0 },
};

/** The states in the order in which the end of Boken explains them (SWR-APP-184). */
export const stateOrder: readonly MomentState[] = [
  'understood',
  'partly understood',
  'not understood',
  'not done',
];
