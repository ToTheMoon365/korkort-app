// The move of a pilot tester's account to a new email address by the
// business owner (SWR-API-016, SWR-ADM-009), for a tester who can no longer
// use the old address. A learner who can changes it in the app instead, with
// a code sent to the new address (SWR-API-015, src/auth.ts).
import { eq } from 'drizzle-orm';

import type { Database } from './db/database.ts';
import { sessions, users } from './db/schema.ts';

type MoveRefusal =
  /** No account has the old address. */
  | 'not found'
  /** Another account has the new address. */
  | 'in use';

export type MoveResult =
  { moved: { email: string; endedSessions: number } } | { refused: MoveRefusal };

/**
 * Gives the account at `from` the address `to`. The account keeps its ID, so
 * its entitlements and answer events stay with it, and every device session
 * ends, so that each device signs in again with the new address.
 */
export async function moveAccount(
  db: Database,
  move: { from: string; to: string },
  now: Date,
): Promise<MoveResult> {
  return db.transaction(async (tx) => {
    const [account] = await tx
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, move.from));
    if (account === undefined) return { refused: 'not found' };
    const [other] = await tx.select({ id: users.id }).from(users).where(eq(users.email, move.to));
    if (other !== undefined) return { refused: 'in use' };
    await tx
      .update(users)
      .set({ email: move.to, emailVerified: true, updatedAt: now })
      .where(eq(users.id, account.id));
    const ended = await tx
      .delete(sessions)
      .where(eq(sessions.userId, account.id))
      .returning({ id: sessions.id });
    return { moved: { email: move.to, endedSessions: ended.length } };
  });
}
