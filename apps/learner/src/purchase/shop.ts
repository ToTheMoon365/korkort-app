// What can take a purchase of an access period (SWR-APP-309, SWR-APP-315).
// Before the launch nothing can, except the test server of a development
// build, where no money is drawn and the learner chooses how the purchase
// ends, since no store shows its own sheet there. At the launch the phone's
// own store takes its place (ADR-009).
import type { AccessPeriod } from '@teoriproffs/core';

import { useAccount } from '../account/AccountProvider';
import type { Fetch } from '../account/client';
import { testPurchaseRoute } from '../account/testServer';
import { useSyncNow } from '../sync/SyncProvider';

/** How a purchase ends: with access, with a wait for someone's approval, or without either (SWR-APP-310, SWR-APP-311). */
export type Outcome = 'paid' | 'waits' | Stopped;

/** Why a purchase did not go through. Nothing has then been charged. */
export type Stopped = 'cancelled' | 'declined' | 'offline';

export interface Purchase {
  packageId: string;
  months: AccessPeriod;
}

export interface Shop {
  /** Buys the access period, and says how it ended. The access that it gives comes with the sync. */
  buy: (purchase: Purchase, ends: Outcome) => Promise<Outcome>;
}

/** What the test server answers, by the status of its answer. */
const answers: Readonly<Record<number, Outcome>> = { 201: 'paid', 202: 'waits', 402: 'declined' };

/** The shop, or undefined while the app can take no purchase. */
export function useShop(): Shop | undefined {
  const { testing, state, apiUrl, fetch } = useAccount();
  const syncNow = useSyncNow();
  if (!testing || apiUrl === undefined) return undefined;
  const token = state.status === 'signed in' ? state.token : undefined;
  return {
    buy: async (purchase, ends) => {
      // The learner left the store's sheet, so the purchase reaches no server.
      if (ends === 'cancelled' || token === undefined) return 'cancelled';
      const ended = await buyOnTestServer(fetch, apiUrl, token, purchase, ends);
      if (ended === 'paid') await syncNow();
      // The settings and the receipts say at once that it waits (SWR-APP-327).
      if (ended === 'waits') void syncNow();
      return ended;
    },
  };
}

async function buyOnTestServer(
  fetch: Fetch,
  apiUrl: string,
  token: string,
  { packageId, months }: Purchase,
  outcome: Outcome,
): Promise<Outcome> {
  try {
    const { status } = await fetch(`${apiUrl}${testPurchaseRoute}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
      // The buyer has agreed to immediate access, without which no purchase starts (SWR-APP-105).
      body: JSON.stringify({ package: packageId, months, outcome, immediateAccess: true }),
    });
    return answers[status] ?? 'offline';
  } catch {
    return 'offline';
  }
}
