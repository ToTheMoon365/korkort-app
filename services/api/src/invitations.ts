import { and, desc, eq, gt, isNull } from 'drizzle-orm';

import type { Database } from './db/database.ts';
import { entitlements, invitations, users } from './db/schema.ts';
import { invitationEmail, type Mailer } from './mail.ts';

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
        startsAt: now,
        endsOn: invitation.accessEndsOn,
        createdAt: now,
      })),
    );
  });
}

/** The date in Sweden at a time, such as 2027-02-10. */
export function swedishDate(time: Date): string {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Stockholm' }).format(time);
}

/** An invitation as the admin shows it (SWR-ADM-008). */
export interface InvitationView {
  id: string;
  email: string;
  sentAt: string;
  /** The last day of the access, in Swedish time. */
  accessEndsOn: string;
  /** Sent while it can still create an account, used by an account, or expired unused. */
  state: 'sent' | 'used' | 'expired';
  usedAt: string | null;
}

function invitationView(row: typeof invitations.$inferSelect, now: Date): InvitationView {
  const expired = row.sentAt.getTime() <= now.getTime() - invitationValidDays * day;
  return {
    id: row.id,
    email: row.email,
    sentAt: row.sentAt.toISOString(),
    accessEndsOn: row.accessEndsOn,
    state: row.usedAt !== null ? 'used' : expired ? 'expired' : 'sent',
    usedAt: row.usedAt?.toISOString() ?? null,
  };
}

/** What the business owner asks for when inviting testers (SWR-ADM-007). */
export interface NewInvitations {
  /** Addresses in lowercase, each once. */
  emails: readonly string[];
  /** The last day of the access, in Swedish time, such as 2027-03-31. */
  accessEndsOn: string;
  /** The web page where testers download the app. */
  appUrl: string;
}

/**
 * Stores an invitation for each address and sends it by email
 * (SWR-ADM-007). An invitation is stored only when its email was handed to
 * the email service, so that every invitation on the list was sent. The
 * other addresses come back with the error, and the business owner can try
 * them again.
 */
export async function sendInvitations(
  db: Database,
  mailer: Mailer,
  request: NewInvitations,
  now: Date,
): Promise<{ sent: InvitationView[]; failed: { email: string; error: string }[] }> {
  const sent: InvitationView[] = [];
  const failed: { email: string; error: string }[] = [];
  for (const email of request.emails) {
    try {
      const invitation = await db.transaction(async (tx) => {
        const [row] = await tx
          .insert(invitations)
          .values({ email, sentAt: now, accessEndsOn: request.accessEndsOn })
          .returning();
        if (row === undefined) throw new Error('The invitation was not stored.');
        await mailer.send(
          invitationEmail(email, {
            accessEndsOn: request.accessEndsOn,
            validDays: invitationValidDays,
            appUrl: request.appUrl,
          }),
        );
        return row;
      });
      sent.push(invitationView(invitation, now));
    } catch (error) {
      failed.push({ email, error: error instanceof Error ? error.message : String(error) });
    }
  }
  return { sent, failed };
}

/** Every invitation with its state, the newest first (SWR-ADM-008). */
export async function invitationList(db: Database, now: Date): Promise<InvitationView[]> {
  const rows = await db
    .select()
    .from(invitations)
    .orderBy(desc(invitations.sentAt), invitations.email);
  return rows.map((row) => invitationView(row, now));
}
