import { drizzle } from 'drizzle-orm/node-postgres';
import pg from 'pg';

import type { Database } from './database.ts';
import * as schema from './schema.ts';

/** Opens the service's PostgreSQL database through node-postgres. */
export function connect(url: string): { db: Database; close: () => Promise<void> } {
  const pool = new pg.Pool({ connectionString: url });
  return { db: drizzle({ client: pool, schema }), close: () => pool.end() };
}
