// Access to a package comes only from the entitlements that the API returned
// at the last sync (SWR-APP-100). The API returns the package and the last
// day of each entitlement that holds, never how the access was given, so an
// invitation, a purchase on the web and a purchase in a store give the same
// access. The device keeps them, so that access holds without a connection.
import type { DeviceEntitlement, EndedAccess } from '@teoriproffs/local-store';

import { dateOf } from '../dates';

/**
 * The learner's access to the package that they study. Only an entitlement
 * opens the whole package, in every build: one that knows no server has
 * nobody signed in, so it opens the free tier only (D-191).
 *
 * - `checking`: the app still reads the session;
 * - `signed out`: nobody is signed in;
 * - `none`: no entitlement of the account holds today;
 * - `granted`: an entitlement holds today.
 */
export type Access = 'checking' | 'signed out' | 'none' | 'granted';

export interface AccessFacts {
  account: 'loading' | 'signed out' | 'signed in';
  /** The entitlements of the last sync. */
  entitlements: readonly DeviceEntitlement[];
  /** The package that the learner studies, or undefined when the device holds none. */
  packageId: string | undefined;
  /** Today on the device, such as 2027-06-30. */
  today: string;
}

/** Whether an entitlement to the package holds on the day: until the end of its last day. */
export function holdsOn(
  entitlements: readonly DeviceEntitlement[],
  packageId: string,
  day: string,
): boolean {
  return entitlements.some(
    (entitlement) => entitlement.package === packageId && day <= entitlement.endsOn,
  );
}

/** The learner's access to the package, from the facts that the device has. */
export function accessTo(facts: AccessFacts): Access {
  if (facts.account === 'loading') return 'checking';
  if (facts.account === 'signed out') return 'signed out';
  if (facts.packageId === undefined) return 'none';
  return holdsOn(facts.entitlements, facts.packageId, facts.today) ? 'granted' : 'none';
}

/** The last day of the account's access to the package, or undefined without an entitlement to it. */
export function lastDayOf(
  entitlements: readonly DeviceEntitlement[],
  packageId: string,
): string | undefined {
  return entitlements
    .filter((entitlement) => entitlement.package === packageId)
    .map((entitlement) => entitlement.endsOn)
    .sort()
    .at(-1);
}

/**
 * The last day of an access that no longer holds (SWR-APP-348), or undefined
 * while it holds and for a learner who never had any. Access that was
 * refunded, or that the business owner ended, went before its last day, so
 * the day when the device heard of it counts.
 */
export function endedOn(
  entitlements: readonly DeviceEntitlement[],
  ended: readonly EndedAccess[],
  packageId: string,
  today: string,
): string | undefined {
  const lastDay = lastDayOf(entitlements, packageId);
  // Without a connection, the entitlement stays on the device after its last day.
  if (lastDay !== undefined) return lastDay < today ? lastDay : undefined;
  const gone = ended.find((access) => access.package === packageId);
  if (gone === undefined) return undefined;
  const heard = dateOf(new Date(gone.goneAt));
  return gone.endsOn < heard ? gone.endsOn : heard;
}

/** Whether the learner may study the whole package: its questions, exams and road signs. */
export function mayStudy(access: Access): boolean {
  return access === 'granted';
}
