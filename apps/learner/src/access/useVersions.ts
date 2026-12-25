import type { InstalledRelease } from '@teoriproffs/local-store';
import { useState } from 'react';

import { useStore } from '../store/StoreProvider';

import { versionsOf, type Versions } from './versions';

/** What the free version and Hela vägen hold of the package, read once for each release on the device. */
export function useVersions(release: InstalledRelease): Versions {
  const db = useStore();
  const [read, setRead] = useState(() => ({ release, versions: versionsOf(db, release) }));
  if (read.release === release) return read.versions;
  const versions = versionsOf(db, release);
  setRead({ release, versions });
  return versions;
}
