import { useRef, useState } from 'react';

import { useUpdates, type UpdateAnswer } from './UpdatesProvider';

/** The least time in ms that the app looks for another version, so that the learner sees that it does. */
const leastLook = 600;

/** What the version's sheet says: that the app looks, what the update server answered, or that it gets the other version. */
export type VersionSays = 'asking' | 'getting' | UpdateAnswer;

/**
 * The version in the settings (S24): it asks the update server each time the
 * learner looks (SWR-APP-321), and gets the other version (SWR-APP-322). A
 * version that could not be downloaded says the same as a server that does not
 * answer, and the learner looks again.
 */
export function useVersionCheck(): { says: VersionSays; look: () => void; get: () => void } {
  const { state, ask, update } = useUpdates();
  const [answer, setAnswer] = useState<'asking' | UpdateAnswer>('asking');
  const [tried, setTried] = useState(false);
  // The latest look, since an answer to an earlier one says nothing any more.
  const latest = useRef(0);
  return {
    says: state === 'downloading' ? 'getting' : tried && state === 'failed' ? 'offline' : answer,
    look: () => {
      latest.current += 1;
      const mine = latest.current;
      setTried(false);
      setAnswer('asking');
      void Promise.all([ask(), new Promise((done) => setTimeout(done, leastLook))]).then(
        ([said]) => {
          if (mine === latest.current) setAnswer(said);
        },
      );
    },
    get: () => {
      setTried(true);
      update();
    },
  };
}
