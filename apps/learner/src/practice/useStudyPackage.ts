import { installedRelease, type InstalledRelease } from '@teoriproffs/local-store';

import { useStore } from '../store/StoreProvider';

import { useStudyPackages } from './StudyPackageProvider';

/**
 * The release of the package that the learner studies, or undefined when the
 * device holds none. StudyPackageProvider decides which package that is.
 */
export function useStudyPackage(): InstalledRelease | undefined {
  const db = useStore();
  const { packageId } = useStudyPackages();
  return packageId === undefined ? undefined : installedRelease(db, packageId);
}
