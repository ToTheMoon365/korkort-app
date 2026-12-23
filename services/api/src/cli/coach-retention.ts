// Deletes the coach conversations whose last message is more than 90 days
// old (SWR-AI-024), and the counts of coach questions of earlier days. The
// hosting runs it once a day where the service's database can be reached:
//
//   DATABASE_URL=postgres://... pnpm --filter @teoriproffs/api coach:retention
import { deleteOldConversations, deleteOldQuestionCounts } from '../coach.ts';
import { connect } from '../db/connect.ts';
import { jsonLogger } from '../log.ts';

async function main(): Promise<number> {
  const url = process.env.DATABASE_URL;
  if (url === undefined || process.argv.length > 2) {
    console.error('Usage: DATABASE_URL=<url> pnpm --filter @teoriproffs/api coach:retention');
    return 2;
  }
  const { db, close } = connect(url);
  try {
    const now = new Date();
    const conversations = await deleteOldConversations(db, now);
    const counts = await deleteOldQuestionCounts(db, now);
    jsonLogger('info', { event: 'coach.retention', conversations, counts });
    return 0;
  } finally {
    await close();
  }
}

process.exitCode = await main();
