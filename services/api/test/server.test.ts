// The API as a service: its HTTP server, its health check (SWR-API-097),
// its log of unexpected errors (SWR-API-091), and the scripts that start it
// and migrate its database (ADR-003).
import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import type { Hono } from 'hono';
import { describe, expect, it, vi } from 'vitest';

import {
  createApp,
  createAuth,
  schema,
  type LogEntry,
  type LogLevel,
  type Mailer,
} from '../src/index.ts';
import { startServer } from '../src/server.ts';
import { invite, lastCode, requestCode, testApi, testAppUrl } from './harness.ts';

const apiDirectory = path.join(import.meta.dirname, '..');

async function health(app: Hono): Promise<{ status: number; body: unknown }> {
  const response = await app.request('/health');
  return { status: response.status, body: await response.json() };
}

describe('the health check (SWR-API-097)', () => {
  it('TC-API-053: reports a database that has stopped, and reports healthy when it is back', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'teoriproffs-health-'));
    let database = new PGlite(directory);
    // Drizzle uses the database that runs at the moment, so the test can
    // stop it and start it again on the same files.
    const client = new Proxy(database, {
      get(_target, property) {
        const value: unknown = Reflect.get(database, property);
        return typeof value === 'function' ? (value as () => unknown).bind(database) : value;
      },
    });
    const db = drizzle({ client, schema });
    const mailer: Mailer = { send: () => Promise.resolve() };
    const entries: [LogLevel, LogEntry][] = [];
    const log = (level: LogLevel, entry: LogEntry) => {
      entries.push([level, entry]);
    };
    const secret = randomBytes(32).toString('hex');
    const auth = createAuth({ db, mailer, secret, baseURL: 'http://localhost', log });
    const app = createApp({ db, auth, mailer, appUrl: testAppUrl, log });
    try {
      expect(await health(app)).toEqual({ status: 200, body: { ok: true } });

      await database.close();
      expect(await health(app)).toEqual({ status: 503, body: { ok: false } });
      expect(entries).toEqual([
        ['error', { event: 'health.database-failed', error: expect.any(String) as unknown }],
      ]);

      database = new PGlite(directory);
      expect(await health(app)).toEqual({ status: 200, body: { ok: true } });
    } finally {
      await database.close();
      await rm(directory, { recursive: true, force: true });
    }
  });
});

describe('the server (ADR-003)', () => {
  it('serves the API over HTTP on a free port until it stops', async () => {
    const api = await testApi();
    try {
      const server = await startServer(api.app, 0);
      const base = `http://127.0.0.1:${String(server.port)}`;
      expect(await (await fetch(`${base}/health`)).json()).toEqual({ ok: true });

      await invite(api, 'tester@example.org');
      const response = await fetch(`${base}/api/auth/email-otp/send-verification-otp`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email: 'tester@example.org', type: 'sign-in' }),
      });
      expect(response.status).toBe(200);
      expect(lastCode(api, 'tester@example.org')).toMatch(/^\d{6}$/);

      await server.close();
      await expect(fetch(`${base}/health`)).rejects.toThrow();
    } finally {
      await api.close();
    }
  });
});

describe('the log of failures (SWR-API-091)', () => {
  /** A test API whose log entries the test reads, and spies on the console. */
  async function watchedApi(undeliverable: readonly string[] = []) {
    const entries: [LogLevel, LogEntry][] = [];
    const api = await testApi({
      undeliverable,
      log: (level, entry) => {
        entries.push([level, entry]);
      },
    });
    const console = [
      vi.spyOn(globalThis.console, 'error'),
      vi.spyOn(globalThis.console, 'warn'),
      vi.spyOn(globalThis.console, 'log'),
    ];
    return {
      api,
      entries,
      console,
      restoreConsole() {
        for (const spy of console) spy.mockRestore();
      },
    };
  }

  it('logs an unexpected error by its name, never on the console, and answers 500', async () => {
    const watched = await watchedApi();
    // The database stops, so the API's queries fail.
    await watched.api.close();
    try {
      const response = await requestCode(watched.api, 'tester@example.org');

      expect(response.status).toBe(500);
      expect(watched.entries).toEqual([['error', { event: 'request.failed', error: 'Error' }]]);
      for (const spy of watched.console) expect(spy).not.toHaveBeenCalled();
    } finally {
      watched.restoreConsole();
    }
  });

  it('logs a sign-in code that the email service refused by the name of the error, and answers as for any address', async () => {
    const watched = await watchedApi(['gone@example.org']);
    try {
      await invite(watched.api, 'gone@example.org');

      const response = await requestCode(watched.api, 'gone@example.org');

      expect(response.status).toBe(200);
      await vi.waitFor(() => {
        expect(watched.entries).toEqual([
          [
            'error',
            { event: 'auth.message', message: 'Failed to run background task:', error: 'Error' },
          ],
        ]);
      });
      expect(JSON.stringify(watched.entries)).not.toContain('gone@example.org');
      for (const spy of watched.console) expect(spy).not.toHaveBeenCalled();
    } finally {
      watched.restoreConsole();
      await watched.api.close();
    }
  });
});

/** Runs a script of the API with only the given environment, and collects its output. */
function run(script: string, env: Record<string, string>) {
  const child = spawn(process.execPath, [script], {
    cwd: apiDirectory,
    env: { PATH: process.env.PATH ?? '', ...env },
  });
  let stdout = '';
  let stderr = '';
  child.stdout.setEncoding('utf8').on('data', (chunk: string) => (stdout += chunk));
  child.stderr.setEncoding('utf8').on('data', (chunk: string) => (stderr += chunk));
  const exited = new Promise<number | null>((resolve) => child.on('exit', resolve));
  return {
    child,
    exited,
    stdout: () => stdout,
    stderr: () => stderr,
  };
}

/** The log entries in a script's output, one JSON object per line. */
function entriesOf(output: string): LogEntry[] {
  return output
    .split('\n')
    .filter((line) => line !== '')
    .map((line) => JSON.parse(line) as LogEntry);
}

const settings = {
  PORT: '0',
  // Nothing listens on port 1, so the database cannot be reached.
  DATABASE_URL: 'postgres://teoriproffs@127.0.0.1:1/teoriproffs',
  AUTH_SECRET: randomBytes(32).toString('hex'),
  PUBLIC_URL: 'http://localhost:8080',
  APP_URL: 'https://example.org/app',
  SCW_SECRET_KEY: '11111111-2222-3333-4444-555555555555',
  SCW_DEFAULT_PROJECT_ID: '66666666-7777-8888-9999-000000000000',
  MAIL_FROM: 'noreply@example.org',
};

describe('the scripts of the service (ADR-003)', () => {
  it('refuses to start without its settings, and names them without their values', async () => {
    const tooShort = 'x'.repeat(20);
    const serve = run('src/cli/serve.ts', { AUTH_SECRET: tooShort });

    expect(await serve.exited).toBe(2);
    expect(serve.stderr()).toContain('- DATABASE_URL is missing');
    expect(serve.stderr()).toContain('- AUTH_SECRET must have at least 32 characters');
    expect(serve.stderr()).not.toContain(tooShort);
  });

  // Windows ends a process without a signal that it can handle.
  it.skipIf(process.platform === 'win32')(
    'starts, reports that the database cannot be reached, and stops on SIGTERM',
    async () => {
      const serve = run('src/cli/serve.ts', settings);
      const port = await vi.waitFor(
        () => {
          const started = entriesOf(serve.stdout()).find((e) => e.event === 'server.started');
          if (typeof started?.port !== 'number') throw new Error('The server has not started.');
          return started.port;
        },
        { timeout: 20_000, interval: 100 },
      );

      const response = await fetch(`http://127.0.0.1:${String(port)}/health`);
      expect(response.status).toBe(503);
      expect(await response.json()).toEqual({ ok: false });

      serve.child.kill('SIGTERM');
      expect(await serve.exited).toBe(0);
      expect(entriesOf(serve.stdout()).map((e) => e.event)).toEqual([
        'server.started',
        'server.stopped',
      ]);
      expect(entriesOf(serve.stderr()).map((e) => e.event)).toEqual(['health.database-failed']);
      expect(serve.stdout() + serve.stderr()).not.toContain(settings.AUTH_SECRET);
    },
  );

  it('migrates only with the address of a database', async () => {
    const migrate = run('src/cli/migrate.ts', {});

    expect(await migrate.exited).toBe(2);
    expect(migrate.stderr()).toContain(
      'Usage: DATABASE_URL=<url> pnpm --filter @teoriproffs/api db:migrate',
    );
  });
});
