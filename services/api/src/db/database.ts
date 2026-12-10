import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core';

import type * as schema from './schema.ts';

/**
 * The API's database through Drizzle. PostgreSQL through node-postgres in
 * the service, and PGlite, PostgreSQL built for WebAssembly, in the tests.
 */
export type Database = PgDatabase<PgQueryResultHKT, typeof schema>;
