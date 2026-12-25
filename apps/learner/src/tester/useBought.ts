import { useSyncExternalStore } from 'react';

import { boughtBy, onTestAccounts, testerAccount } from './testAccounts';

type Bought = NonNullable<ReturnType<typeof boughtBy>>;

/** What the account of the tester has bought, or null in the free version. The time goes on, so it is read anew each time. */
export function useBought(): Bought | null {
  return JSON.parse(
    useSyncExternalStore(onTestAccounts, () =>
      JSON.stringify(boughtBy(testerAccount, Date.now()) ?? null),
    ),
  ) as Bought | null;
}
