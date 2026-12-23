// What the end of a round of road signs shows (S44, SWR-APP-283): the first
// answer to each of its signs, the signs with their new states, and how the
// round changed what the learner knows.
import { signCounts, signRecords, type SignState } from '@teoriproffs/core';
import type { StoredRoadSign } from '@teoriproffs/local-store';

import type { SignFacts } from './signFacts';

export interface RoundEnd {
  /** The signs of the round, the missed ones first, then those on the way, and then those that the learner knows. */
  signs: readonly { sign: StoredRoadSign; state: SignState }[];
  /** How many of them the learner had right at the first try. */
  right: number;
  /** How many of them are in each state now. */
  counts: Readonly<Record<SignState, number>>;
  /** How many of all the signs that the learner may study they know now. */
  known: number;
  total: number;
  /** How many more signs the learner knows than before the round. */
  gained: number;
  /** How many signs the round has set on the way. */
  started: number;
}

/** The states in the order of the end: what to practise again comes first. */
export const endStates: readonly SignState[] = ['missed', 'started', 'known'];

export function roundEndOf(
  { open, answers, records }: Pick<SignFacts, 'open' | 'answers' | 'records'>,
  roundId: string,
): RoundEnd {
  const before = signRecords(answers.filter((answer) => answer.roundId !== roundId));
  const first = new Map<string, boolean>();
  const inRound = answers.filter((answer) => answer.roundId === roundId);
  for (const { signId, chosenId } of [...inRound].sort((a, b) => a.answeredAt - b.answeredAt)) {
    if (!first.has(signId)) first.set(signId, chosenId === signId);
  }
  const asked = open.filter(({ id }) => first.has(id));
  const stateOf = (id: string) => records.get(id)?.state ?? 'new';
  return {
    signs: endStates.flatMap((state) =>
      asked.filter(({ id }) => stateOf(id) === state).map((sign) => ({ sign, state })),
    ),
    right: [...first.values()].filter(Boolean).length,
    counts: signCounts(asked, records),
    known: signCounts(open, records).known,
    total: open.length,
    gained: signCounts(open, records).known - signCounts(open, before).known,
    started: asked.filter(
      ({ id }) => stateOf(id) === 'started' && before.get(id)?.state !== 'started',
    ).length,
  };
}
