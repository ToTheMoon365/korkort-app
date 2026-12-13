// Makes an address a staff account, which may use the admin functions
// (SYS-149), and sets up the staff member's authenticator app (SWR-API-088,
// ADR-012). The operator runs it where the service's database can be
// reached, with the service's secret, which seals the app's key:
//
//   DATABASE_URL=postgres://... AUTH_SECRET=... pnpm --filter @kortklar/api staff:add owner@example.org
//
// With --new-authenticator the account gets a new key, for a lost phone or
// an account that 20 wrong codes in a row locked.
// The staff member then signs in with a code by email and a code from the
// app (`pnpm admin sign-in`).
import { parseArgs } from 'node:util';

import { connect } from '../db/connect.ts';
import { addStaff } from '../staff.ts';
import { base32Of, setupUri } from '../totp.ts';

const usage =
  'Usage: DATABASE_URL=<url> AUTH_SECRET=<the service secret> pnpm --filter @kortklar/api staff:add <email> [--new-authenticator]';

function parsed() {
  try {
    return parseArgs({
      options: { 'new-authenticator': { type: 'boolean' } },
      allowPositionals: true,
    });
  } catch {
    return undefined;
  }
}

async function main(): Promise<number> {
  const args = parsed();
  const [email, ...rest] = args?.positionals ?? [];
  const url = process.env.DATABASE_URL;
  const serviceSecret = process.env.AUTH_SECRET;
  if (
    args === undefined ||
    email === undefined ||
    rest.length > 0 ||
    url === undefined ||
    serviceSecret === undefined ||
    serviceSecret.length < 32
  ) {
    console.error(usage);
    return 2;
  }
  const { db, close } = connect(url);
  try {
    const result = await addStaff(db, email, new Date(), {
      serviceSecret,
      newAuthenticator: args.values['new-authenticator'] === true,
    }).catch((error: unknown) => {
      console.error(error instanceof Error ? error.message : String(error));
      return undefined;
    });
    if (result === undefined) return 1;
    console.log(
      `${email} is a staff account${result.newAccount ? ' with a new account' : ''}. It signs in with a code by email and a code from its authenticator app.`,
    );
    if (!result.newSecret) {
      console.log(
        result.locked
          ? 'Wrong codes in a row have locked the account. Give --new-authenticator for a new key, which unlocks it.'
          : 'Its authenticator app stays as it was. Give --new-authenticator for a new key.',
      );
      return 0;
    }
    const key =
      base32Of(result.authenticator)
        .match(/.{1,4}/g)
        ?.join(' ') ?? '';
    console.log(
      [
        '',
        'Add Kortklar to the authenticator app with this key:',
        '',
        `  ${key}`,
        '',
        'or with this address, which a QR code can show:',
        '',
        `  ${setupUri(result.authenticator, email)}`,
        '',
        'Keep the key only in the app. This command shows it only now.',
      ].join('\n'),
    );
    return 0;
  } finally {
    await close();
  }
}

process.exitCode = await main();
