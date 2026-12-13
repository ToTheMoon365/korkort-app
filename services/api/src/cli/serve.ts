// Starts the API's service (ADR-003). The container runs it with the
// settings in its environment, which the README lists, after the deployment
// has run the migrations (`db:migrate`):
//
//   pnpm --filter @kortklar/api start
//
// The coach stays off until it has passed the quality gate (ADR-005,
// section 3), so the service gives the app no `coach` option.
import { createApp } from '../app.ts';
import { createAuth } from '../auth.ts';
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
  const { db, close } = connect(settings.databaseUrl);
  const mailer = scalewayMailer(settings.mail);
  const auth = createAuth({
    db,
    mailer,
    secret: settings.authSecret,
    baseURL: settings.publicUrl,
  });
  const server = await startServer(
    createApp({ db, auth, mailer, appUrl: settings.appUrl }),
    settings.port,
  );
  jsonLogger('info', { event: 'server.started', port: server.port });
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
