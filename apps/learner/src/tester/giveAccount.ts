import { takePurchases, type Database, type DeviceEntitlement } from '@teoriproffs/local-store';

import { purchasesOf } from './testAccounts';

/** Gives a store the access and the purchases of the account on the test server, as a sync does. */
export function giveAccount(
  db: Database,
  email: string,
  entitlements: readonly DeviceEntitlement[],
): void {
  const purchases = purchasesOf(email, Date.now());
  db.withTransactionSync(() => {
    db.runSync('DELETE FROM entitlements', []);
    db.runSync('DELETE FROM ended_access', []);
    for (const { package: id, endsOn } of entitlements) {
      db.runSync('INSERT INTO entitlements (package, ends_on) VALUES (?, ?)', [id, endsOn]);
    }
    takePurchases(db, purchases);
  });
}
