import { useAccount } from '../account/AccountProvider';
import { dateOf } from '../dates';
import { useStudyPackages } from '../practice/StudyPackageProvider';
import { useStudyPackage } from '../practice/useStudyPackage';
import { useSyncedAccess } from '../sync/SyncProvider';

import { accessTo, type Access } from './access';
import { offerOf, type Offer } from './offer';

/** The learner's access to the package that they study, today (SWR-APP-001, SWR-APP-100). */
export function useAccess(): Access {
  const { state, apiUrl } = useAccount();
  const { entitlements, owner } = useSyncedAccess();
  const { packageId } = useStudyPackages();
  return accessTo({
    api: apiUrl !== undefined,
    account: state.status,
    owner,
    entitlements,
    packageId,
    today: dateOf(new Date()),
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
 * are marked for the sync at the sign-in (SWR-APP-097). A build without the
 * API has no accounts, so its answers count as given without one.
 */
export function useWithoutAccount(): boolean {
  return useAccount().state.status !== 'signed in';
}
