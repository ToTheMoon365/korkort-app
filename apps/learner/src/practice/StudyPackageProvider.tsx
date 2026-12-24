// Holds the package that the learner studies for the whole app.
import { installedPackages } from '@teoriproffs/local-store';
import Storage from 'expo-sqlite/kv-store';
import { createContext, use, useState, type ReactNode } from 'react';

import { useStore } from '../store/StoreProvider';

/** The key of the development build's choice of package in the key-value store. */
const key = 'studyPackage';

interface StudyPackageState {
  /** The IDs of the packages on the device, in the order of their IDs. */
  packages: readonly string[];
  /** The package that the learner studies, or undefined when the device holds none. */
  packageId: string | undefined;
  /** Chooses the package to study. Only the development build offers the choice. */
  choose: (packageId: string) => void;
}

const StudyPackageContext = createContext<StudyPackageState | null>(null);

/**
 * The pilot has only the car B package (SWR-CMS-037), so the app studies the
 * first package on the device, in the order of the package IDs. Access to a
 * package through an entitlement comes with the sign-in (WP-011), and a
 * choice between packages with the launch.
 *
 * The development build carries two packages: the preview of the car B
 * drafts, `se-b-preview`, which comes first, and the test package, `test`.
 * Its settings let the PO choose between them, because the drafts are still
 * too few for an exam simulation, while the test package has one (WP-008).
 * The choice stays between starts of the app. A production build ignores it.
 */
export function StudyPackageProvider({ children }: { children: ReactNode }) {
  const db = useStore();
  const [packages] = useState(() => installedPackages(db));
  const [chosen, setChosen] = useState(() => (__DEV__ ? Storage.getItemSync(key) : null));
  const packageId = chosen !== null && packages.includes(chosen) ? chosen : packages[0];

  function choose(next: string) {
    Storage.setItemSync(key, next);
    setChosen(next);
  }

  return (
    <StudyPackageContext value={{ packages, packageId, choose }}>{children}</StudyPackageContext>
  );
}

/** The packages on the device, the one that the learner studies, and the way to choose. */
export function useStudyPackages(): StudyPackageState {
  const state = use(StudyPackageContext);
  if (state === null) {
    throw new Error('useStudyPackages() needs a StudyPackageProvider above it.');
  }
  return state;
}
