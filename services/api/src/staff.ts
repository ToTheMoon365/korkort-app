import { eq } from 'drizzle-orm';

import type { Database } from './db/database.ts';
import { staff, users } from './db/schema.ts';

/** Whether the account is a staff account, which may use the admin functions (SYS-149). */
export async function isStaff(db: Database, userId: string): Promise<boolean> {
  const rows = await db
    .select({ userId: staff.userId })
    .from(staff)
    .where(eq(staff.userId, userId))
    .limit(1);
  return rows.length > 0;
}

/**
 * Makes the account with the address a staff account, and creates the
 * account first when the address has none. The staff member then signs in
 * with a code by email, as a tester does. Only someone with access to the
 * service's database can add staff, so the first staff account comes from
 * the operator (`pnpm --filter @teoriproffs/api staff:add`).
 */
export async function addStaff(
  db: Database,
  email: string,
  now: Date,
): Promise<{ userId: string; newAccount: boolean }> {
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
    return { userId, newAccount: existing === undefined };
  });
}
