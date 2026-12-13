import { sql } from 'drizzle-orm';

import type { Database } from './db/database.ts';
import type { Logger } from './log.ts';

/**
 * Whether the database answers, for the health check that the container
 * platform and the uptime monitor call (SWR-API-097). A failure is logged
 * with the error's name only, because its message may hold the database's
 * address.
 */
export async function databaseAnswers(db: Database, log: Logger): Promise<boolean> {
  try {
    await db.execute(sql`select 1`);
    return true;
  } catch (error) {
    log('error', {
      event: 'health.database-failed',
      error: error instanceof Error ? error.name : 'unknown',
    });
    return false;
  }
}
