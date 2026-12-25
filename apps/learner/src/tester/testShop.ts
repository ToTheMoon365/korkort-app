// The shop of a development build (SWR-APP-315): the test server sells the
// access periods without money, and the learner chooses how a purchase ends.
import type { Fetch } from '../account/client';
import type { Outcome, Purchase } from '../purchase/shop';

import { testPurchaseRoute } from './testServer';

/** What the test server answers, by the status of its answer. */
const answers: Readonly<Record<number, Outcome>> = { 201: 'paid', 202: 'waits', 402: 'declined' };

/** Buys the access period on the test server, and says how it ended. */
export async function buyOnTestServer(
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
