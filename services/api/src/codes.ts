import { count, eq, lt, sql } from 'drizzle-orm';

import type { Database } from './db/database.ts';
import { signInCodeRequests } from './db/schema.ts';

/** The most sign-in codes that one address can get in an hour (SWR-API-011). */
export const codesPerHour = 5;
const hour = 60 * 60 * 1000;

/**
 * Records a request for a sign-in code to the address, unless the address
 * already had `codesPerHour` requests in the last hour. Returns whether the
 * request may go on. A lock per address makes requests that arrive at the
 * same time wait for each other, so they cannot pass the limit together.
 * Requests older than an hour are deleted, so the table keeps no address
 * for longer than the limit needs it.
 */
export async function recordCodeRequest(db: Database, email: string, now: Date): Promise<boolean> {
  return db.transaction(async (tx) => {
    await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${email}))`);
    await tx
      .delete(signInCodeRequests)
      .where(lt(signInCodeRequests.requestedAt, new Date(now.getTime() - hour)));
    const [row] = await tx
      .select({ requests: count() })
      .from(signInCodeRequests)
      .where(eq(signInCodeRequests.email, email));
    if ((row?.requests ?? 0) >= codesPerHour) return false;
    await tx.insert(signInCodeRequests).values({ email, requestedAt: now });
    return true;
  });
}
