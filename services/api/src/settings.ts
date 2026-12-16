import { z } from 'zod';

import type { ScalewayMailOptions } from './scaleway.ts';

/**
 * The settings of the API's service. The container gets them from its
 * environment, and the secrets from Scaleway's secret environment
 * variables, never from the repository (ADR-003).
 */
export interface Settings {
  /** The port that the API listens on. */
  port: number;
  /** The address of the PostgreSQL database. */
  databaseUrl: string;
  /** The secret that Better Auth signs with, at least 32 characters. */
  authSecret: string;
  /** The public address of the API. */
  publicUrl: string;
  /** The web page where testers download the app, which the invitations link to. */
  appUrl: string;
  /** Scaleway's Transactional Email. */
  mail: Omit<ScalewayMailOptions, 'fetch'>;
  /**
   * The folder with the archives of the content releases, or undefined when
   * the API holds none (WP-086).
   */
  releasesFolder: string | undefined;
}

/** The port when the environment names none. Scaleway's containers set PORT. */
export const defaultPort = 8080;

/** The names of this computer, where a local run may use http. */
const localHosts = new Set(['localhost', '127.0.0.1', '[::1]']);

/**
 * Text from the environment, which is missing when it is not set or empty.
 * An empty value gets no other problem.
 */
function setting(problem: string) {
  return z
    .string({ error: (issue) => (issue.input === undefined ? 'is missing' : problem) })
    .min(1, { error: 'is missing', abort: true });
}

/** A public address: https, or http on this computer for a local run (SWR-API-086). */
function address(example: string) {
  return setting(`must be an address such as ${example}`).refine(
    (value) => {
      if (!URL.canParse(value)) return false;
      const url = new URL(value);
      return (
        url.protocol === 'https:' || (url.protocol === 'http:' && localHosts.has(url.hostname))
      );
    },
    { error: `must be an https address such as ${example}` },
  );
}

const environment = z.object({
  PORT: z
    .string()
    .regex(/^\d{1,5}$/, { error: 'must be a port number' })
    .transform(Number)
    .pipe(z.number().max(65_535, { error: 'must be a port number' }))
    .optional(),
  DATABASE_URL: setting('must be a PostgreSQL address').regex(/^postgres(ql)?:\/\/\S+$/, {
    error: 'must be a PostgreSQL address such as postgres://user@host:5432/database',
  }),
  AUTH_SECRET: setting('must be a secret').min(32, {
    error: 'must have at least 32 characters',
  }),
  PUBLIC_URL: address('https://api.example.org'),
  APP_URL: address('https://example.org/app'),
  SCW_SECRET_KEY: setting('must be a key').pipe(
    z.guid({ error: 'must be the secret key of a Scaleway API key' }),
  ),
  SCW_DEFAULT_PROJECT_ID: setting('must be an ID').pipe(
    z.guid({ error: 'must be the ID of the Scaleway project' }),
  ),
  MAIL_FROM: setting('must be an address').pipe(
    z.email({ error: 'must be the email address that sends, on the checked domain' }),
  ),
  CONTENT_RELEASES: z.string().optional(),
});

/**
 * The settings from the environment, or the problems with them. A problem
 * names the variable and never repeats its value, which may be a secret.
 */
export function settingsFrom(
  env: Readonly<Record<string, string | undefined>>,
): { settings: Settings } | { problems: string[] } {
  const parsed = environment.safeParse(env);
  if (!parsed.success) {
    return {
      problems: parsed.error.issues.map(
        (issue) => `${issue.path.map(String).join('.')} ${issue.message}`,
      ),
    };
  }
  const values = parsed.data;
  return {
    settings: {
      port: values.PORT ?? defaultPort,
      databaseUrl: values.DATABASE_URL,
      authSecret: values.AUTH_SECRET,
      publicUrl: values.PUBLIC_URL,
      appUrl: values.APP_URL,
      mail: {
        secretKey: values.SCW_SECRET_KEY,
        projectId: values.SCW_DEFAULT_PROJECT_ID,
        from: values.MAIL_FROM,
      },
      releasesFolder: values.CONTENT_RELEASES === '' ? undefined : values.CONTENT_RELEASES,
    },
  };
}
