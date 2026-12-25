import type { AccessPeriod } from '@teoriproffs/core';
import { takePurchases, type DeviceEntitlement } from '@teoriproffs/local-store';
import { useSyncExternalStore } from 'react';

import { useStudyPackages } from '../practice/StudyPackageProvider';
import { lastDays } from '../purchase/accessPeriods';
import { lastDaysTold } from '../purchase/lastDaysTold';
import { forgetWaiting, noteWaiting } from '../purchase/waitingPurchase';
import { useStore } from '../store/StoreProvider';
import { noteBehindPages } from '../sync/changes';
import { useSyncNow } from '../sync/SyncProvider';
import { dayFromNow } from '../today';

import {
  boughtBy,
  chooseLastDay,
  entitlementsOf,
  lastDayAt,
  makeBought,
  makeFree,
  onTestAccounts,
  purchasesOf,
  sellTo,
  testerAccount,
  type MadeUpEnd,
  type TimeLeft,
} from './testAccounts';

/**
 * The account of the tester on the test server, and the ways to change it. A
 * change holds in the whole app at once, without waiting for a sync, also
 * when the tester has put the app without a connection.
 */
export function useTestAccount() {
  const db = useStore();
  const syncNow = useSyncNow();
  const { packageId = '' } = useStudyPackages();
  // The time goes on, so what holds now is read anew each time.
  const bought = JSON.parse(
    useSyncExternalStore(onTestAccounts, () =>
      JSON.stringify(boughtBy(testerAccount, Date.now()) ?? null),
    ),
  ) as NonNullable<ReturnType<typeof boughtBy>> | null;

  /** Gives the device what the account has, as a sync does. */
  function give(entitlements: readonly DeviceEntitlement[]) {
    const purchases = purchasesOf(testerAccount, Date.now());
    db.withTransactionSync(() => {
      db.runSync('DELETE FROM entitlements', []);
      db.runSync('DELETE FROM ended_access', []);
      for (const { package: id, endsOn } of entitlements) {
        db.runSync('INSERT INTO entitlements (package, ends_on) VALUES (?, ?)', [id, endsOn]);
      }
      takePurchases(db, purchases);
    });
    noteBehindPages();
  }

  /** Lets the device have access until the day, and hear with the sync that it is gone. */
  function giveUntil(endsOn: string) {
    give([{ package: packageId, endsOn }]);
    void syncNow();
  }

  const giveAll = () => {
    give(entitlementsOf(testerAccount, Date.now()));
  };

  return {
    /** What it has bought, or null in the free version. */
    bought,
    /** Moves the account between the free version and what it has bought (SWR-APP-336). */
    chooseVersion: (version: 'free' | 'bought') => {
      if ((version === 'bought') === (bought !== null)) return;
      if (version === 'free') makeFree(testerAccount);
      else makeBought(testerAccount, Date.now());
      forgetWaiting();
      giveAll();
    },
    /** Lets the bought time last until its last day, end in a week or have ended yesterday (SWR-APP-337). */
    chooseTimeLeft: (left: TimeLeft) => {
      const day = { whole: undefined, 'last days': dayFromNow(lastDays), ended: dayFromNow(-1) }[
        left
      ];
      chooseLastDay(testerAccount, day, Date.now());
      // The popup of the last days comes each time that the tester chooses them.
      lastDaysTold.note('');
      if (left === 'ended') giveUntil(dayFromNow(-1));
      else giveAll();
    },
    /** Makes up a purchase, whose receipt the device has at once (SWR-APP-338). */
    buy: (months: AccessPeriod, ends: MadeUpEnd) => {
      const before = lastDayAt(testerAccount, Date.now());
      sellTo(testerAccount, months, { now: Date.now(), ends });
      if (ends === 'waits') noteWaiting({ packageId, months }, before);
      const [latest] = purchasesOf(testerAccount, Date.now());
      const endsOn = latest?.endsOn;
      // The money came back after the access had come.
      if (ends === 'refunded' && typeof endsOn === 'string') giveUntil(endsOn);
      else giveAll();
    },
  };
}
