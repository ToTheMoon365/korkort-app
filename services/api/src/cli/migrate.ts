// Brings the service's database up to date with the migrations in drizzle/.
// The deployment runs it once before it starts a new version of the API, so
// that two containers never migrate at the same time:
//
//   DATABASE_URL=postgres://... pnpm --filter @teoriproffs/api db:migrate
//
// The database records the migrations that it has, so a second run changes
// nothing.
import path from 'node:path';

import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import pg from 'pg';

import { jsonLogger } from '../log.ts';

async function main(): Promise<number> {
  const url = process.env.DATABASE_URL;
  if (url === undefined || url === '' || process.argv.length > 2) {
    console.error('Usage: DATABASE_URL=<url> pnpm --filter @teoriproffs/api db:migrate');
    return 2;
  }
  const pool = new pg.Pool({ connectionString: url });
  try {
    await migrate(drizzle({ client: pool }), {
      migrationsFolder: path.join(import.meta.dirname, '..', '..', 'drizzle'),
    });
    jsonLogger('info', { event: 'database.migrated' });
    return 0;
  } finally {
    await pool.end();
  }
}

process.exitCode = await main();
