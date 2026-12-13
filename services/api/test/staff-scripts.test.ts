import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

import { describe, expect, it } from 'vitest';

const run = promisify(execFile);
const cli = (name: string) => fileURLToPath(new URL(`../src/cli/${name}`, import.meta.url));

/** Runs a script of the operator and returns its exit code and error output. */
async function script(name: string, args: string[], env: Record<string, string>) {
  try {
    await run(process.execPath, [cli(name), ...args], { env: { PATH: process.env.PATH, ...env } });
    return { code: 0, stderr: '' };
  } catch (error) {
    const { code, stderr } = error as { code: number; stderr: string };
    return { code, stderr };
  }
}

describe("the operator's staff scripts", () => {
  it('refuses to add staff without the database or with a short service secret', async () => {
    const database = { DATABASE_URL: 'postgres://localhost:1/kortklar' };
    for (const [args, env] of [
      [['owner@example.org'], { AUTH_SECRET: 'x'.repeat(32) }],
      [['owner@example.org'], { ...database, AUTH_SECRET: 'x'.repeat(31) }],
      [['owner@example.org'], database],
      [[], { ...database, AUTH_SECRET: 'x'.repeat(32) }],
      [['owner@example.org', '--new-phone'], { ...database, AUTH_SECRET: 'x'.repeat(32) }],
    ] as const) {
      const { code, stderr } = await script('add-staff.ts', [...args], env);
      expect(code).toBe(2);
      expect(stderr).toContain('Usage: DATABASE_URL=<url> AUTH_SECRET=<the service secret>');
    }
  });

  it('refuses to delete old log entries without the database', async () => {
    const { code, stderr } = await script('staff-retention.ts', [], {});
    expect(code).toBe(2);
    expect(stderr).toContain(
      'Usage: DATABASE_URL=<url> pnpm --filter @kortklar/api staff:retention',
    );
  });
});
