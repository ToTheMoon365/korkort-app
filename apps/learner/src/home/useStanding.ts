import type { InstalledRelease } from '@teoriproffs/local-store';
import { useState } from 'react';

import { useOffer } from '../access/useAccess';
import { useStore } from '../store/StoreProvider';
import { useSyncRevision } from '../sync/SyncProvider';

import type { Standing } from './home';
import { readStudied, standingFrom } from './standing';

/**
 * Where the learner stands now, for a page that shows Home's ring and is not
 * Home, such as the settings: read again as the account, its access, the
 * package or a sync changes it.
 */
export function useStanding(release: InstalledRelease | undefined): Standing {
  const db = useStore();
  const free = useOffer() === 'free tier';
  const revision = useSyncRevision();
  const content = release === undefined ? undefined : `${release.package} ${release.installedAt}`;
  const read = () => ({
    db,
    free,
    revision,
    content,
    standing:
      release === undefined
        ? ({ kind: 'unknown' } as const)
        : standingFrom(readStudied(db, release), free),
  });
  const [held, setHeld] = useState(read);
  if (
    held.db === db &&
    held.free === free &&
    held.revision === revision &&
    held.content === content
  ) {
    return held.standing;
  }
  const now = read();
  setHeld(now);
  return now.standing;
}
