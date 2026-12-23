// Starts the API's service (ADR-003). The container runs it with the
// settings in its environment, which the README lists, after the deployment
// has run the migrations (`db:migrate`):
//
//   pnpm --filter @teoriproffs/api start
//
// The coach stays off until it has passed the quality gate (ADR-005,
// section 3), so the service gives the app no `coach` option.
import { createApp } from '../app.ts';
import { createAuth } from '../auth.ts';
import { contentReleases, readReleases } from '../content.ts';
import { connect } from '../db/connect.ts';
import { jsonLogger } from '../log.ts';
import { scalewayMailer } from '../scaleway.ts';
import { startServer } from '../server.ts';
import { settingsFrom } from '../settings.ts';

async function main(): Promise<number> {
  const result = settingsFrom(process.env);
  if ('problems' in result) {
    console.error(
      [
        'The API cannot start, because of its settings:',
        ...result.problems.map((p) => `- ${p}`),
      ].join('\n'),
    );
    return 2;
  }
  const { settings } = result;
  let releases;
  try {
    releases = settings.releasesFolder === undefined ? [] : readReleases(settings.releasesFolder);
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    console.error(`The API cannot start, because of its content releases: ${reason}`);
    return 2;
  }
  const { db, close } = connect(settings.databaseUrl);
  const mailer = scalewayMailer(settings.mail);
  const auth = createAuth({
    db,
    mailer,
    secret: settings.authSecret,
    baseURL: settings.publicUrl,
  });
  const server = await startServer(
    createApp({ db, auth, mailer, appUrl: settings.appUrl, releases: contentReleases(releases) }),
    settings.port,
  );
  jsonLogger('info', { event: 'server.started', port: server.port, releases: releases.length });
  // The platform stops a container with SIGTERM, and a person in a terminal
  // with Ctrl+C. The open requests end before the database connections close.
  for (const signal of ['SIGTERM', 'SIGINT'] as const) {
    process.once(signal, () => {
      void server
        .close()
        .then(close)
        .then(() => {
          jsonLogger('info', { event: 'server.stopped', signal });
        });
    });
  }
  return 0;
}

process.exitCode = await main();
