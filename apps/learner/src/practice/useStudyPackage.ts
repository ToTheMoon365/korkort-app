import { installedPackages, installedRelease, type InstalledRelease } from '@kortklar/local-store';

import { useStore } from '../store/StoreProvider';

/**
 * The release of the package that the learner studies, or undefined when the
 * device holds none. The pilot has only the car B package (SWR-CMS-037), and
 * the development build only the test package, so the first package on the
 * device is the one. Access to a package through an entitlement comes with
 * the sign-in (WP-011), and a choice between packages with the launch.
 */
export function useStudyPackage(): InstalledRelease | undefined {
  const db = useStore();
  const [packageId] = installedPackages(db);
  return packageId === undefined ? undefined : installedRelease(db, packageId);
}
