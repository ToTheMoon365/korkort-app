// The state of a moment of the book and the plan, and the moments that are
// free to try (D-152, D-155, D-156).

/** The state of a moment (SWR-APP-163). */
export type MomentState = 'not done' | 'not understood' | 'partly understood' | 'understood';

/**
 * The state that the learner's latest check of a moment gives it
 * (SWR-APP-163): understood when every answer was right, partly understood
 * when at least half were right, not understood when fewer than half were
 * right, and not done before the first check.
 */
export function momentState(latestCheck: readonly { correct: boolean }[] | undefined): MomentState {
  if (latestCheck === undefined || latestCheck.length === 0) return 'not done';
  const right = latestCheck.filter((answer) => answer.correct).length;
  if (right === latestCheck.length) return 'understood';
  if (right * 2 >= latestCheck.length) return 'partly understood';
  return 'not understood';
}

/** How many moments are free without an entitlement to the package (D-156). */
export const freeMomentCount = 3;

/**
 * The IDs of the moments whose lessons and checks are open without an
 * entitlement to the package: the first three of the plan (SWR-APP-183).
 */
export function freeMoments(moments: readonly { id: string; plan: number }[]): Set<string> {
  return new Set(
    [...moments]
      .sort((a, b) => a.plan - b.plan)
      .slice(0, freeMomentCount)
      .map((moment) => moment.id),
  );
}
