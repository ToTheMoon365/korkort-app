import { createContext, use, useEffect, useMemo, useState, type ReactNode } from 'react';

import { readUpdateMode } from './mode';
import { expoUpdater, type Updater } from './updater';

/** Where the new version is: none, offered to the learner, downloading, or failed to download. */
export type UpdateState = 'none' | 'offered' | 'downloading' | 'failed';

interface UpdatesValue {
  state: UpdateState;
  /** Downloads the offered version and starts the app again with it. */
  update: () => void;
  /** Leaves the offer until the next start. */
  later: () => void;
}

const UpdatesContext = createContext<UpdatesValue>({
  state: 'none',
  update: () => undefined,
  later: () => undefined,
});

/**
 * Asks the update server once at each start whether there is another
 * version of the app. With automatic updates, the app downloads it in the
 * background and runs it from the next start (SWR-APP-149). Otherwise it
 * offers it to the learner, who may update now or later (SWR-APP-147), and
 * downloads it only when the learner accepts (SWR-APP-148). Without a
 * connection, or when the server answers with an update that the app
 * refuses, the app keeps its version, and the next start asks again.
 */
export function UpdatesProvider({
  children,
  updater = expoUpdater,
}: {
  children: ReactNode;
  updater?: Updater;
}) {
  const [state, setState] = useState<UpdateState>('none');

  useEffect(() => {
    if (!updater.enabled) return;
    void (async () => {
      try {
        if (!(await updater.check())) return;
        if (readUpdateMode() === 'automatic') await updater.download();
        else setState('offered');
      } catch {
        // The next start asks again.
      }
    })();
  }, [updater]);

  const value = useMemo<UpdatesValue>(
    () => ({
      state,
      update: () => {
        setState('downloading');
        void (async () => {
          try {
            await updater.download();
            await updater.restart();
          } catch {
            setState('failed');
          }
        })();
      },
      later: () => {
        setState('none');
      },
    }),
    [state, updater],
  );

  return <UpdatesContext value={value}>{children}</UpdatesContext>;
}

export function useUpdates(): UpdatesValue {
  return use(UpdatesContext);
}
