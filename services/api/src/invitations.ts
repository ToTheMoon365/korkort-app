import { and, eq, gt, isNull } from 'drizzle-orm';

import type { Database } from './db/database.ts';
import { entitlements, invitations, users } from './db/schema.ts';

/** The package that the pilot's testers get: car B in Sweden (D-036). */
export const pilotPackage = 'se-b';
/** How many days an invitation can create an account (SWR-API-012). */
export const invitationValidDays = 30;
const day = 24 * 60 * 60 * 1000;

/** The unused invitations of the address that were sent less than 30 days ago. */
function validInvitationsOf(email: string, now: Date) {
  return and(
    eq(invitations.email, email),
    isNull(invitations.usedAt),
    gt(invitations.sentAt, new Date(now.getTime() - invitationValidDays * day)),
  );
}

/** Whether the address may get an account in the pilot (SWR-API-012). */
export async function hasValidInvitation(db: Database, email: string, now: Date): Promise<boolean> {
  const rows = await db
    .select({ id: invitations.id })
    .from(invitations)
    .where(validInvitationsOf(email, now))
    .limit(1);
  return rows.length > 0;
}

/** Whether a sign-in code to the address can lead anywhere: it has an account or a valid invitation. */
export async function maySignIn(db: Database, email: string, now: Date): Promise<boolean> {
  const rows = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
  return rows.length > 0 || hasValidInvitation(db, email, now);
}

/**
 * Uses the valid invitations of the user's address, and gives the user an
 * entitlement to the pilot package for each one, until the invitation's end
 * date (SWR-API-013). It runs at every sign-in and does nothing when the
 * address has no valid invitation. So a sign-in that failed between the new
 * account and its entitlement gets the entitlement at the next sign-in.
 */
export async function claimInvitations(db: Database, userId: string, now: Date): Promise<void> {
  await db.transaction(async (tx) => {
    const [user] = await tx.select({ email: users.email }).from(users).where(eq(users.id, userId));
    if (user === undefined) return;
    const claimed = await tx
      .update(invitations)
      .set({ usedAt: now, userId })
      .where(validInvitationsOf(user.email, now))
      .returning();
    if (claimed.length === 0) return;
    await tx.insert(entitlements).values(
      claimed.map((invitation) => ({
        userId,
        package: pilotPackage,
        source: 'invitation' as const,
        invitationId: invitation.id,
        endsOn: invitation.accessEndsOn,
        createdAt: now,
      })),
    );
  });
}
