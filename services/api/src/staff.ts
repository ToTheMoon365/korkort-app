import { eq, lt, sql } from 'drizzle-orm';

import type { Database } from './db/database.ts';
import {
  entitlements,
  sessions,
  staff,
  staffAccessLog,
  staffSessions,
  users,
} from './db/schema.ts';
import { matchingStep, newAuthenticatorSecret, seal, unseal } from './totp.ts';

/**
 * A code from the authenticator app confirms a staff session for this many
 * hours. The admin scripts then ask for a new code (ADR-012).
 */
const confirmationHours = 12;

/** After this many wrong codes in a row, the staff session ends (ADR-012). */
export const maxWrongCodes = 5;

/**
 * After this many wrong codes in a row in any of its sessions, the staff
 * account is locked until the operator gives it a new key (ADR-012), so
 * that nobody can guess the codes over many sessions (NIST SP 800-63B-4,
 * section 3.2.2).
 */
export const maxWrongCodesOfAccount = 20;

/** The staff access log keeps an entry for this many months (SWR-API-089). */
const accessLogMonths = 12;

/**
 * Makes the account with the address a staff account, and creates the
 * account first when the address has none. Only someone with access to the
 * service's database can add staff, so the first staff account comes from
 * the operator (`pnpm --filter @kortklar/api staff:add`).
 *
 * The staff member's authenticator app gets a new secret when the account
 * has none, or with `newAuthenticator` when a phone was lost or the account
 * was locked (ADR-012). The result holds the secret, so that the operator
 * can set up the app.
 */
export async function addStaff(
  db: Database,
  email: string,
  now: Date,
  options: { serviceSecret: string; newAuthenticator?: boolean },
): Promise<{
  userId: string;
  newAccount: boolean;
  authenticator: Buffer;
  newSecret: boolean;
  locked: boolean;
}> {
  const address = email.trim().toLowerCase();
  return db.transaction(async (tx) => {
    const [existing] = await tx
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, address));
    let userId = existing?.id;
    if (userId === undefined) {
      const [created] = await tx
        .insert(users)
        .values({ name: '', email: address, emailVerified: false, createdAt: now, updatedAt: now })
        .returning({ id: users.id });
      if (created === undefined) throw new Error(`No account was created for ${address}.`);
      userId = created.id;
    }
    await tx.insert(staff).values({ userId, addedAt: now }).onConflictDoNothing();
    const [member] = await tx
      .select({ authenticator: staff.authenticator, wrongCodes: staff.wrongCodes })
      .from(staff)
      .where(eq(staff.userId, userId))
      .for('update');
    const sealed = member?.authenticator ?? null;
    const current = sealed === null ? undefined : unseal(sealed, options.serviceSecret);
    if (sealed !== null && current === undefined && options.newAuthenticator !== true) {
      // A wrong secret must not replace a key that works.
      throw new Error(
        'Another secret sealed the key of the authenticator app. Check AUTH_SECRET, or give --new-authenticator for a new key.',
      );
    }
    if (current !== undefined && options.newAuthenticator !== true) {
      return {
        userId,
        newAccount: existing === undefined,
        authenticator: current,
        newSecret: false,
        locked: (member?.wrongCodes ?? 0) >= maxWrongCodesOfAccount,
      };
    }
    const secret = newAuthenticatorSecret();
    await tx
      .update(staff)
      .set({
        authenticator: seal(secret, options.serviceSecret),
        lastCodeStep: null,
        wrongCodes: 0,
      })
      .where(eq(staff.userId, userId));
    // A new secret ends the confirmations that the old one gave.
    await tx
      .delete(staffSessions)
      .where(
        sql`${staffSessions.sessionId} in (select ${sessions.id} from ${sessions} where ${sessions.userId} = ${userId})`,
      );
    return {
      userId,
      newAccount: existing === undefined,
      authenticator: secret,
      newSecret: true,
      locked: false,
    };
  });
}

/** Where a staff session stands with its second factor. */
export type StaffState = 'not staff' | 'no authenticator' | 'unconfirmed' | 'confirmed';

/**
 * Whether the account is a staff account, and whether a code from its
 * authenticator app confirmed the session in the last 12 hours (SWR-API-088).
 */
export async function staffState(
  db: Database,
  userId: string,
  sessionId: string,
  now: Date,
): Promise<StaffState> {
  const [member] = await db
    .select({ authenticator: staff.authenticator, confirmedAt: staffSessions.confirmedAt })
    .from(staff)
    .leftJoin(staffSessions, eq(staffSessions.sessionId, sessionId))
    .where(eq(staff.userId, userId));
  if (member === undefined) return 'not staff';
  if (member.authenticator === null) return 'no authenticator';
  const since = now.getTime() - confirmationHours * 60 * 60 * 1000;
  return member.confirmedAt !== null && member.confirmedAt.getTime() > since
    ? 'confirmed'
    : 'unconfirmed';
}

/** What a code from the authenticator app did to a staff session. */
export type Confirmation =
  'confirmed' | 'wrong code' | 'session ended' | 'locked' | 'no authenticator';

/**
 * Confirms a staff session with a code from the authenticator app. A code
 * works once. After 5 wrong codes in a row the session ends, so that the
 * codes cannot be guessed: a new session needs a new code by email, and an
 * address gets at most 5 of those an hour (SWR-API-011). After 20 wrong
 * codes in a row in any sessions, the account is locked, and no code works
 * until the operator gives it a new key.
 */
export async function confirmSession(
  db: Database,
  session: { userId: string; sessionId: string },
  code: string,
  now: Date,
  serviceSecret: string,
): Promise<Confirmation> {
  return db.transaction(async (tx) => {
    // The lock makes parallel codes wait, so that a code cannot work twice.
    const [member] = await tx
      .select({
        authenticator: staff.authenticator,
        lastCodeStep: staff.lastCodeStep,
        wrongCodes: staff.wrongCodes,
      })
      .from(staff)
      .where(eq(staff.userId, session.userId))
      .for('update');
    const secret =
      member?.authenticator === null || member?.authenticator === undefined
        ? undefined
        : unseal(member.authenticator, serviceSecret);
    if (member === undefined || secret === undefined) return 'no authenticator';
    if (member.wrongCodes >= maxWrongCodesOfAccount) {
      await tx.delete(sessions).where(eq(sessions.id, session.sessionId));
      return 'locked';
    }
    const step = /^\d{6}$/.test(code.trim())
      ? matchingStep(secret, code.trim(), now, member.lastCodeStep)
      : undefined;
    if (step !== undefined) {
      await tx
        .update(staff)
        .set({ lastCodeStep: step, wrongCodes: 0 })
        .where(eq(staff.userId, session.userId));
      await tx
        .insert(staffSessions)
        .values({ sessionId: session.sessionId, confirmedAt: now, wrongCodes: 0 })
        .onConflictDoUpdate({
          target: staffSessions.sessionId,
          set: { confirmedAt: now, wrongCodes: 0 },
        });
      return 'confirmed';
    }
    const [account] = await tx
      .update(staff)
      .set({ wrongCodes: sql`${staff.wrongCodes} + 1` })
      .where(eq(staff.userId, session.userId))
      .returning({ wrongCodes: staff.wrongCodes });
    const [counted] = await tx
      .insert(staffSessions)
      .values({ sessionId: session.sessionId, wrongCodes: 1 })
      .onConflictDoUpdate({
        target: staffSessions.sessionId,
        set: { wrongCodes: sql`${staffSessions.wrongCodes} + 1` },
      })
      .returning({ wrongCodes: staffSessions.wrongCodes });
    const locked = (account?.wrongCodes ?? 0) >= maxWrongCodesOfAccount;
    if (locked || (counted?.wrongCodes ?? 0) >= maxWrongCodes) {
      await tx.delete(sessions).where(eq(sessions.id, session.sessionId));
      return locked ? 'locked' : 'session ended';
    }
    return 'wrong code';
  });
}

/** One request of a staff account to the admin functions. */
export interface StaffAccess {
  staffUserId: string;
  at: Date;
  action: string;
  status: number;
  affectedUserId: string | null;
}

/** Logs a staff access (SWR-API-089). */
export async function logStaffAccess(db: Database, access: StaffAccess): Promise<void> {
  await db.insert(staffAccessLog).values(access);
}

/**
 * Deletes the entries of the staff access log that are more than 12 months
 * old (SWR-API-089, PD-018), and returns how many.
 */
export async function deleteOldStaffAccess(db: Database, now: Date): Promise<number> {
  const oldest = new Date(now);
  oldest.setUTCMonth(oldest.getUTCMonth() - accessLogMonths);
  const deleted = await db
    .delete(staffAccessLog)
    .where(lt(staffAccessLog.at, oldest))
    .returning({ id: staffAccessLog.id });
  return deleted.length;
}

/** The ID of the account with the address, for the access log. */
export async function accountWithAddress(db: Database, email: string): Promise<string | null> {
  const [account] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, email.trim().toLowerCase()));
  return account?.id ?? null;
}

/** The ID of the account that holds the entitlement, for the access log. */
export async function holderOfEntitlement(db: Database, id: string): Promise<string | null> {
  const [held] = await db
    .select({ userId: entitlements.userId })
    .from(entitlements)
    .where(eq(entitlements.id, id));
  return held?.userId ?? null;
}
