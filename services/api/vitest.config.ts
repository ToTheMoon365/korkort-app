import { defineProject } from 'vitest/config';

// The tests run the API against PGlite, PostgreSQL built for WebAssembly,
// which starts a new database for each test. On a busy machine that can take
// several seconds, so the tests and their hooks get more time than the default.
export default defineProject({
  test: { name: '@teoriproffs/api', testTimeout: 30_000, hookTimeout: 30_000 },
});
