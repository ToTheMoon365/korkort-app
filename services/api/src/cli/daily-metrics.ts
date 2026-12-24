// Counts the product metrics of the last day that has ended in Sweden
// (SWR-API-069), and of the days before it that the job missed. The hosting
// runs it once a day, after midnight in Sweden, where the service's
// database can be reached:
//
//   DATABASE_URL=postgres://... pnpm --filter @teoriproffs/api metrics:daily
//
// With a date, it counts that day again:
//
//   DATABASE_URL=postgres://... pnpm --filter @teoriproffs/api metrics:daily 2027-02-10
import { connect } from '../db/connect.ts';
import { swedishDate } from '../invitations.ts';
import { jsonLogger } from '../log.ts';
import { daysToCount, storeDailyMetrics } from '../metrics.ts';

async function main(): Promise<number> {
  const url = process.env.DATABASE_URL;
  const [date, ...rest] = process.argv.slice(2);
  if (url === undefined || rest.length > 0 || (date !== undefined && !isDate(date))) {
    console.error(
      'Usage: DATABASE_URL=<url> pnpm --filter @teoriproffs/api metrics:daily [<date>]',
    );
    return 2;
  }
  const now = new Date();
  if (date !== undefined && date >= swedishDate(now)) {
    console.error(`The day ${date} has not ended in Sweden.`);
    return 2;
  }
  const { db, close } = connect(url);
  try {
    for (const day of date === undefined ? await daysToCount(db, now) : [date]) {
      const metrics = await storeDailyMetrics(db, day, now);
      jsonLogger('info', { event: 'metrics.daily', ...metrics });
    }
    return 0;
  } finally {
    await close();
  }
}

/** Whether a text is a date that exists, such as 2027-02-10. */
function isDate(text: string): boolean {
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(text) && new Date(`${text}T00:00:00Z`).toISOString().startsWith(text)
  );
}

process.exitCode = await main();
