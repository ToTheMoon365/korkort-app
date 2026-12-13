// Deletes the entries of the staff access log that are more than 12 months
// old (PD-018). The hosting runs it once a day where the service's database
// can be reached:
//
//   DATABASE_URL=postgres://... pnpm --filter @kortklar/api staff:retention
import { connect } from '../db/connect.ts';
import { jsonLogger } from '../log.ts';
import { deleteOldStaffAccess } from '../staff.ts';

async function main(): Promise<number> {
  const url = process.env.DATABASE_URL;
  if (url === undefined || process.argv.length > 2) {
    console.error('Usage: DATABASE_URL=<url> pnpm --filter @kortklar/api staff:retention');
    return 2;
  }
  const { db, close } = connect(url);
  try {
    const entries = await deleteOldStaffAccess(db, new Date());
    jsonLogger('info', { event: 'staff.retention', entries });
    return 0;
  } finally {
    await close();
  }
}

process.exitCode = await main();
