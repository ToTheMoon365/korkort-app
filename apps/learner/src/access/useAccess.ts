import { useAccount } from '../account/AccountProvider';
import { dateOf } from '../dates';
import { useStudyPackages } from '../practice/StudyPackageProvider';
import { useSyncedAccess } from '../sync/SyncProvider';

import { accessTo, type Access } from './access';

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
