// Deletes the coach conversations whose last message is more than 90 days
// old (SWR-AI-024). The hosting runs it once a day where the service's
// database can be reached:
//
//   DATABASE_URL=postgres://... pnpm --filter @kortklar/api coach:retention
import { deleteOldConversations } from '../coach.ts';
import { connect } from '../db/connect.ts';
import { jsonLogger } from '../log.ts';

async function main(): Promise<number> {
  const url = process.env.DATABASE_URL;
  if (url === undefined || process.argv.length > 2) {
    console.error('Usage: DATABASE_URL=<url> pnpm --filter @kortklar/api coach:retention');
    return 2;
  }
  const { db, close } = connect(url);
  try {
    const deleted = await deleteOldConversations(db, new Date());
    jsonLogger('info', { event: 'coach.conversations-deleted', deleted });
    return 0;
  } finally {
    await close();
  }
}

process.exitCode = await main();
