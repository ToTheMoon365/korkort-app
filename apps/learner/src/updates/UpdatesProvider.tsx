import {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import { readUpdateMode } from './mode';
import { expoUpdater, type Updater } from './updater';

/** Where the new version is: none, offered to the learner, downloading, or failed to download. */
export type UpdateState = 'none' | 'offered' | 'downloading' | 'failed';

/** What the update server says about the version that the app runs. */
export type UpdateAnswer = 'latest' | 'newer' | 'offline';

interface UpdatesValue {
  state: UpdateState;
  /** Whether the update server has another version, also after the learner has said later to it (SWR-APP-322). */
  newer: boolean;
  /** The day when the version that runs was made, or undefined in a build that loads no updates. */
  updatedAt: Date | undefined;
  /** Asks the update server now (SWR-APP-321). */
  ask: () => Promise<UpdateAnswer>;
  /** Downloads the other version and starts the app again with it. */
  update: () => void;
  /** Leaves the offer until the next start. */
  later: () => void;
}

/**
 * What updates the app. A development build loads no updates, so a tester
 * chooses there what the update server answers (SWR-APP-344), and no release
 * contains that (SWR-APP-335).
 */
function buildUpdater(): Updater {
  if (__DEV__) {
    /* eslint-disable @typescript-eslint/no-require-imports -- an import would put it into every build */
    const { testUpdater } =
      require('../tester/testUpdater') as typeof import('../tester/testUpdater');
    /* eslint-enable @typescript-eslint/no-require-imports */
    if (!expoUpdater.enabled) return testUpdater;
  }
  return expoUpdater;
}

const UpdatesContext = createContext<UpdatesValue>({
  state: 'none',
  newer: false,
  updatedAt: undefined,
  ask: () => Promise.resolve('latest'),
  update: () => undefined,
  later: () => undefined,
});

/**
 * Asks the update server once at each start whether there is another
 * version of the app, and when the learner opens the version in the settings.
 * With automatic updates, the app downloads it in the background and runs it
 * from the next start (SWR-APP-149). Otherwise it offers it to the learner,
 * who may update now or later (SWR-APP-147), and downloads it only when the
 * learner accepts (SWR-APP-148). Without a connection, or when the server
 * answers with an update that the app refuses, the app keeps its version, and
 * the next start asks again.
 */
export function UpdatesProvider({
  children,
  updater: given,
}: {
  children: ReactNode;
  updater?: Updater;
}) {
  const [updater] = useState(() => given ?? buildUpdater());
  const [state, setState] = useState<UpdateState>('none');
  const [newer, setNewer] = useState(false);

  const ask = useCallback(async (): Promise<UpdateAnswer> => {
    if (!updater.enabled) return 'latest';
    try {
      const found = await updater.check();
      setNewer(found);
      return found ? 'newer' : 'latest';
    } catch {
      return 'offline';
    }
  }, [updater]);

  useEffect(() => {
    void (async () => {
      if ((await ask()) !== 'newer') return;
      if (readUpdateMode() === 'ask') {
        setState('offered');
        return;
      }
      try {
        await updater.download();
      } catch {
        // The next start asks again.
      }
    })();
  }, [ask, updater]);

  const value = useMemo<UpdatesValue>(
    () => ({
      state,
      newer,
      updatedAt: updater.updatedAt,
      ask,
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
    [state, newer, ask, updater],
  );

  return <UpdatesContext value={value}>{children}</UpdatesContext>;
}

export function useUpdates(): UpdatesValue {
  return use(UpdatesContext);
}
