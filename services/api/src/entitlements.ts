import { eq } from 'drizzle-orm';

import type { Database } from './db/database.ts';
import { entitlements, users } from './db/schema.ts';
import { swedishDate } from './invitations.ts';

type Entitlement = typeof entitlements.$inferSelect;

/** An entitlement as the admin shows it. */
export interface EntitlementView {
  id: string;
  package: string;
  source: Entitlement['source'];
  /** The last day of the access, in Swedish time. */
  endsOn: string;
  /** When the business owner ended the access before its end date. */
  endedAt: string | null;
  /** Whether the access holds now. */
  current: boolean;
}

/**
 * The sources of access that the business owner gave, and may therefore end
 * (SWR-ADM-026). Purchased access ends only through a refund (SWR-ADM-017).
 */
const givenSources: ReadonlySet<Entitlement['source']> = new Set(['invitation']);

/**
 * Whether the access holds at the time: started, not ended, and its last
 * day not passed in Sweden.
 */
function holds(entitlement: Entitlement, now: Date): boolean {
  return (
    entitlement.endedAt === null &&
    entitlement.startsAt <= now &&
    entitlement.endsOn >= swedishDate(now)
  );
}

function entitlementView(entitlement: Entitlement, now: Date): EntitlementView {
  return {
    id: entitlement.id,
    package: entitlement.package,
    source: entitlement.source,
    endsOn: entitlement.endsOn,
    endedAt: entitlement.endedAt?.toISOString() ?? null,
    current: holds(entitlement, now),
  };
}

/** The entitlements of the account with the address, oldest first, or undefined without an account. */
export async function entitlementsOf(
  db: Database,
  email: string,
  now: Date,
): Promise<EntitlementView[] | undefined> {
  const [user] = await db.select({ id: users.id }).from(users).where(eq(users.email, email));
  if (user === undefined) return undefined;
  const rows = await db
    .select()
    .from(entitlements)
    .where(eq(entitlements.userId, user.id))
    .orderBy(entitlements.createdAt, entitlements.id);
  return rows.map((row) => entitlementView(row, now));
}

/** An entitlement as a sync gives it to the app (SWR-API-007). */
export interface ValidEntitlement {
  package: string;
  /** The last day of the access, in Swedish time. */
  endsOn: string;
}

/** The entitlements of the account that hold now, oldest first (SWR-API-007). */
export async function validEntitlements(
  db: Database,
  userId: string,
  now: Date,
): Promise<ValidEntitlement[]> {
  const rows = await db
    .select()
    .from(entitlements)
    .where(eq(entitlements.userId, userId))
    .orderBy(entitlements.createdAt, entitlements.id);
  return rows
    .filter((row) => holds(row, now))
    .map((row) => ({ package: row.package, endsOn: row.endsOn }));
}

export type EndingResult =
  { ended: EntitlementView } | { refused: 'not found' | 'not given' | 'not current' };

/**
 * Ends access that the business owner gave, before its end date
 * (SWR-ADM-026). The entitlement ends at the time of ending, and the account,
 * its sessions and its answers stay, so that the learner keeps their history
 * if the access is given again (SWR-API-103).
 */
export async function endEntitlement(db: Database, id: string, now: Date): Promise<EndingResult> {
  return db.transaction(async (tx) => {
    const [entitlement] = await tx
      .select()
      .from(entitlements)
      .where(eq(entitlements.id, id))
      .for('update');
    if (entitlement === undefined) return { refused: 'not found' };
    if (!givenSources.has(entitlement.source)) return { refused: 'not given' };
    if (!holds(entitlement, now)) return { refused: 'not current' };
    const [ended] = await tx
      .update(entitlements)
      .set({ endedAt: now })
      .where(eq(entitlements.id, id))
      .returning();
    if (ended === undefined) return { refused: 'not found' };
    return { ended: entitlementView(ended, now) };
  });
}
