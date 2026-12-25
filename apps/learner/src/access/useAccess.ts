import { useAccount } from '../account/AccountProvider';
import { useStudyPackages } from '../practice/StudyPackageProvider';
import { useStudyPackage } from '../practice/useStudyPackage';
import { useEntitlements } from '../sync/SyncProvider';
import { useToday } from '../today';

import { accessTo, type Access } from './access';
import { offerOf, type Offer } from './offer';

/**
 * The learner's access to the package that they study, today (SWR-APP-001,
 * SWR-APP-100). It ends at midnight after its last day, also while the app is
 * open.
 */
export function useAccess(): Access {
  const today = useToday();
  const { state } = useAccount();
  const entitlements = useEntitlements();
  const { packageId } = useStudyPackages();
  return accessTo({
    account: state.status,
    entitlements,
    packageId,
    today,
  });
}

/** What the learner may study in the package that they study: everything, its free tier or nothing (SWR-APP-096). */
export function useOffer(): Offer {
  const access = useAccess();
  const release = useStudyPackage();
  return offerOf(access, release?.definition.freeTier);
}

/**
 * Whether the learner studies without an account now, so that their answers
 * are marked for the sync at the sign-in (SWR-APP-097).
 */
export function useWithoutAccount(): boolean {
  return useAccount().state.status !== 'signed in';
}
