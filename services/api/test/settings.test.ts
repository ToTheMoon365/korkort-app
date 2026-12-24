// The settings of the API's service from the container's environment
// (ADR-003).
import { describe, expect, it } from 'vitest';

import { defaultPort, settingsFrom } from '../src/settings.ts';

const complete = {
  DATABASE_URL: 'postgres://api@db.example.org:5432/teoriproffs',
  AUTH_SECRET: 'x'.repeat(40),
  PUBLIC_URL: 'https://api.example.org',
  APP_URL: 'https://example.org/app',
  SCW_SECRET_KEY: '11111111-2222-3333-4444-555555555555',
  SCW_DEFAULT_PROJECT_ID: '66666666-7777-8888-9999-000000000000',
  MAIL_FROM: 'noreply@example.org',
};

describe('the settings of the API (ADR-003)', () => {
  it('takes every setting from the environment, with port 8080 by default', () => {
    expect(settingsFrom(complete)).toEqual({
      settings: {
        port: defaultPort,
        databaseUrl: complete.DATABASE_URL,
        authSecret: complete.AUTH_SECRET,
        publicUrl: complete.PUBLIC_URL,
        appUrl: complete.APP_URL,
        mail: {
          secretKey: complete.SCW_SECRET_KEY,
          projectId: complete.SCW_DEFAULT_PROJECT_ID,
          from: complete.MAIL_FROM,
        },
      },
    });
    expect(defaultPort).toBe(8080);
    expect(settingsFrom({ ...complete, PORT: '3000' })).toMatchObject({
      settings: { port: 3000 },
    });
    // The folder of the content releases is optional (WP-086).
    expect(settingsFrom({ ...complete, CONTENT_RELEASES: '/srv/releases' })).toMatchObject({
      settings: { releasesFolder: '/srv/releases' },
    });
  });

  it('names each missing setting, also one that is set but empty', () => {
    expect(settingsFrom({ AUTH_SECRET: '' })).toEqual({
      problems: [
        'DATABASE_URL is missing',
        'AUTH_SECRET is missing',
        'PUBLIC_URL is missing',
        'APP_URL is missing',
        'SCW_SECRET_KEY is missing',
        'SCW_DEFAULT_PROJECT_ID is missing',
        'MAIL_FROM is missing',
      ],
    });
  });

  it('names each wrong setting without repeating its value', () => {
    const wrong = {
      PORT: '70000',
      DATABASE_URL: 'mysql://api@db.example.org/teoriproffs',
      AUTH_SECRET: 'x'.repeat(20),
      PUBLIC_URL: 'http://api.example.org',
      APP_URL: 'download-page-of-the-app',
      SCW_SECRET_KEY: 'not-a-uuid',
      SCW_DEFAULT_PROJECT_ID: 'not-a-project-id-value',
      MAIL_FROM: 'noreply-at-example.org',
    };

    const result = settingsFrom(wrong);

    expect(result).toEqual({
      problems: [
        'PORT must be a port number',
        'DATABASE_URL must be a PostgreSQL address such as postgres://user@host:5432/database',
        'AUTH_SECRET must have at least 32 characters',
        'PUBLIC_URL must be an https address such as https://api.example.org',
        'APP_URL must be an https address such as https://example.org/app',
        'SCW_SECRET_KEY must be the secret key of a Scaleway API key',
        'SCW_DEFAULT_PROJECT_ID must be the ID of the Scaleway project',
        'MAIL_FROM must be the email address that sends, on the checked domain',
      ],
    });
    const text = JSON.stringify(result);
    for (const value of Object.values(wrong).filter((v) => v.length > 6)) {
      expect(text).not.toContain(value);
    }
  });

  it('allows http only on this computer, for a local run (SWR-API-086)', () => {
    for (const local of ['http://localhost:8080', 'http://127.0.0.1:8080', 'http://[::1]:8080']) {
      expect(settingsFrom({ ...complete, PUBLIC_URL: local })).toMatchObject({
        settings: { publicUrl: local },
      });
    }
    expect(settingsFrom({ ...complete, PUBLIC_URL: 'http://192.168.1.10:8080' })).toEqual({
      problems: ['PUBLIC_URL must be an https address such as https://api.example.org'],
    });
  });
});
