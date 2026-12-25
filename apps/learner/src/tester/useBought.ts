import { useSyncExternalStore } from 'react';

import { boughtBy, onTestAccounts } from './testAccounts';
import { useTester } from './tester';

type Bought = NonNullable<ReturnType<typeof boughtBy>>;

/** What the account of the tester has bought, or null in the free version. The time goes on, so it is read anew each time. */
export function useBought(): Bought | null {
  const email = useTester();
  return JSON.parse(
    useSyncExternalStore(onTestAccounts, () =>
      JSON.stringify(email === undefined ? null : (boughtBy(email, Date.now()) ?? null)),
    ),
  ) as Bought | null;
}
