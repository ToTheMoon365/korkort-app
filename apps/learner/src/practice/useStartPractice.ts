// The one way into a practice session, from Övning, Din plan, Home and the
// end of a session. The free version has a few questions, so once the learner
// has answered them all, a popup says so first, with the way to the others
// and to the same ones again (SWR-APP-264).
import { answerEvents, savedQuestionIds } from '@teoriproffs/local-store';
import { useRouter } from 'expo-router';

import { useExplainLock } from '../access/LockProvider';
import { useOffer } from '../access/useAccess';
import { useStore } from '../store/StoreProvider';

import { countAnswered, openQuestionsOf, practiceQuestionsOf } from './offeredQuestions';
import { bringsNew, scopeParams, sessionQuestions, type PracticeScope } from './session';

/**
 * @param options.replace Whether the session comes in place of the page, as after another session.
 * @returns A function that starts a session of the scope, or says why it cannot. A popup that comes
 *   by itself, not on a press, says so with `byItself`.
 */
export function useStartPractice(
  packageId: string,
  { replace = false }: { replace?: boolean } = {},
): (scope: PracticeScope, byItself?: boolean) => void {
  const router = useRouter();
  const db = useStore();
  const offer = useOffer();
  const explainLock = useExplainLock();

  return (scope, byItself = false) => {
    const target = { pathname: '/practice' } as const;
    const start = () => {
      const session = { pathname: '/practice/session', params: scopeParams(scope) } as const;
      if (replace) router.replace(session);
      else router.push(session);
    };
    if (offer === 'free tier') {
      const events = answerEvents(db, packageId);
      const free = practiceQuestionsOf(db, packageId, offer);
      if (bringsNew(scope) && countAnswered(free, events) === free.length) {
        explainLock({ what: 'practiceUsedUp', target, again: start, byItself });
        return;
      }
      // Such as the mistakes of an exam that the learner took with premium.
      const open = bringsNew(scope) ? free : openQuestionsOf(db, packageId, offer);
      if (sessionQuestions(scope, open, events, savedQuestionIds(db, packageId)).length === 0) {
        explainLock({ what: 'practice', target });
        return;
      }
    }
    start();
  };
}
