// Access to a package comes only from the entitlements that the API returned
// at the last sync (SWR-APP-100). The API returns the package and the last
// day of each entitlement that holds, never how the access was given, so an
// invitation, a purchase on the web and a purchase in a store give the same
// access. The device keeps them, so that access holds without a connection.
import type { DeviceEntitlement } from '@kortklar/local-store';

/**
 * The learner's access to the package that they study:
 *
 * - `open`: the build has no address of the API, as before the pilot's
 *   server runs, and works without an account (D-116);
 * - `checking`: the app still reads the session or the owner of the store;
 * - `signed out`: nobody is signed in;
 * - `other account`: the store holds the study of another account, which
 *   never syncs with this one;
 * - `none`: no entitlement of the account holds today;
 * - `granted`: an entitlement holds today.
 */
export type Access = 'open' | 'checking' | 'signed out' | 'other account' | 'none' | 'granted';

export interface AccessFacts {
  /** Whether the app knows the address of the API. */
  api: boolean;
  account: 'loading' | 'signed out' | 'signed in';
  /** Whether the store may hold the signed-in account's study, or undefined while the app checks. */
  owner: boolean | undefined;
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
  if (!facts.api) return 'open';
  if (facts.account === 'loading') return 'checking';
  if (facts.account === 'signed out') return 'signed out';
  if (facts.owner === undefined) return 'checking';
  if (!facts.owner) return 'other account';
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

/** Whether the learner may study the package's questions, exams and road signs. */
export function mayStudy(access: Access): boolean {
  return access === 'open' || access === 'granted';
}
