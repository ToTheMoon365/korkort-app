// `pnpm --filter @teoriproffs/api db:generate` writes a new migration to
// drizzle/ after a change to the schema. Released migrations never change.
import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  dialect: 'postgresql',
  schema: './src/db/schema.ts',
  out: './drizzle',
});
