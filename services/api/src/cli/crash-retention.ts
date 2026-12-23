// Deletes the crash reports that are more than 90 days old (PD-014). The
// hosting runs it once a day where the service's database can be reached:
//
//   DATABASE_URL=postgres://... pnpm --filter @teoriproffs/api crash:retention
import { connect } from '../db/connect.ts';
import { jsonLogger } from '../log.ts';
import { deleteOldCrashReports } from '../telemetry.ts';

async function main(): Promise<number> {
  const url = process.env.DATABASE_URL;
  if (url === undefined || process.argv.length > 2) {
    console.error('Usage: DATABASE_URL=<url> pnpm --filter @teoriproffs/api crash:retention');
    return 2;
  }
  const { db, close } = connect(url);
  try {
    const reports = await deleteOldCrashReports(db, new Date());
    jsonLogger('info', { event: 'crash.retention', reports });
    return 0;
  } finally {
    await close();
  }
}

process.exitCode = await main();
