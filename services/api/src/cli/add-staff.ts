// Makes an address a staff account, which may use the admin functions
// (SYS-149). The operator runs it where the service's database can be
// reached:
//
//   DATABASE_URL=postgres://... pnpm --filter @teoriproffs/api staff:add owner@example.org
//
// The staff member then signs in with a code by email (`pnpm admin sign-in`).
import { connect } from '../db/connect.ts';
import { addStaff } from '../staff.ts';

async function main(): Promise<number> {
  const [email, ...rest] = process.argv.slice(2);
  const url = process.env.DATABASE_URL;
  if (email === undefined || rest.length > 0 || url === undefined) {
    console.error('Usage: DATABASE_URL=<url> pnpm --filter @teoriproffs/api staff:add <email>');
    return 2;
  }
  const { db, close } = connect(url);
  try {
    const { newAccount } = await addStaff(db, email, new Date());
    console.log(
      `${email} is a staff account${newAccount ? ' with a new account' : ''}. It signs in with a code by email.`,
    );
    return 0;
  } finally {
    await close();
  }
}

process.exitCode = await main();
