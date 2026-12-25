import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useReducedMotion, useSharedValue, type SharedValue } from 'react-native-reanimated';

import { useAccount } from '../account/AccountProvider';
import { requestCode, signInWithCode } from '../account/client';
import { moveLearner } from '../account/moveLearner';
import { toPage } from '../design/pageMotion';
import { learnerAnswers } from '../newLearner/answers';
import { introduction } from '../newLearner/introduction';
import { NewLearner } from '../newLearner/NewLearner';
import { useStudyPackage } from '../practice/useStudyPackage';
import { useOpenStudyOf } from '../store/StoreProvider';

import { CodeSteps, type CodeServer } from './CodeSteps';

/**
 * How long S31 may take to be laid out after the second, before it comes in
 * anyway. It is drawn during the second, so it is ready long before.
 */
const learnerWait = 300;

/**
 * Sign-in with the email address and the one-time code that the API sends
 * to it (SWR-APP-081). The session goes to secure storage (SWR-APP-084).
 * The API creates the account when it first takes a code, so the person
 * reads the privacy notice and the terms of use and accepts the terms
 * before the app asks for a code (S04, SWR-APP-082).
 *
 * The two steps, S02 (EmailStep) and S03 (CodeStep), follow their design
 * (CodeSteps.tsx). S03 says that the code was right for a second before the
 * session is kept and the app goes on. When the code created the account, S31
 * comes in over S03 as the next page, to get to know the new learner (D-140,
 * SWR-APP-154), and the app goes on when S31 ends.
 *
 * A build without the API's address shows the first step too, so that the
 * welcome tour leads to the same screen in every build, and the button then
 * says that the sign-in opens when the pilot's server runs (D-116). A
 * development build answers instead with the test server, so that the whole
 * sign-in can be tried on a phone (D-137).
 */
export function SignIn({
  onBack,
  onTryFree,
  onSignedIn,
  goesOn = false,
  handOver,
  fromLastPage,
}: {
  /** Leaves the sign-in from its first step. */
  onBack: () => void;
  /**
   * Leads to the app without an account. It shows when the learner may study
   * the free tier without one, and in a build without a server, where nobody
   * can sign in, so that the sign-in is never a dead end.
   */
  onTryFree: () => void;
  /** Called once the session is kept, and for a new account once S31 has ended. */
  onSignedIn?: () => void;
  /** Whether the sign-in leads on to what the learner came from, such as the offer (S28), and not to Home. */
  goesOn?: boolean;
  /** How far the sign-in has come in over the welcome tour, from 0 to 1. */
  handOver?: SharedValue<number>;
  /** Whether the sign-in came from the tour's last page. */
  fromLastPage?: boolean;
}) {
  const account = useAccount();
  const openStudyOf = useOpenStudyOf();
  const reduceMotion = useReducedMotion();
  // Whether S31 is drawn, whether it is on its way in or here, and whether it has come in, from when
  // screen readers read it.
  const [learnerShown, setLearnerShown] = useState(false);
  const [learnerComes, setLearnerComes] = useState(false);
  const [learnerHere, setLearnerHere] = useState(false);
  // The name that greets an account that exists, when it chose one on this phone.
  const [greeting, setGreeting] = useState<string>();
  // How far S31 has come in over S03, from 0 to 1.
  const toLearner = useSharedValue(0);
  // S31 is drawn, hidden, while S03 says that the code was right, so that it
  // is laid out when it comes in. It comes in when the second has passed and
  // it is ready, or after a short wait if it never says so (D-141).
  const learner = useRef({ ready: false, due: false, came: false });
  const learnerTimers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const { apiUrl, fetch } = account;
  const freeTier = useStudyPackage()?.definition.freeTier !== undefined;

  useEffect(
    () => () => {
      learnerTimers.current.forEach(clearTimeout);
    },
    [],
  );

  // S31 comes in over S03 as S03 came in over S02, when it is laid out, and
  // the steps below it close when it has.
  function bringLearner() {
    const state = learner.current;
    if (!state.ready || !state.due || state.came) return;
    state.came = true;
    setLearnerComes(true);
    toLearner.set(
      toPage(1, reduceMotion, () => {
        setLearnerHere(true);
      }),
    );
  }

  function meetLearner() {
    learner.current.due = true;
    bringLearner();
    learnerTimers.current.push(
      setTimeout(() => {
        learner.current.ready = true;
        bringLearner();
      }, learnerWait),
    );
  }

  /** The code signs in, and creates the account the first time. */
  const server: CodeServer | undefined =
    apiUrl === undefined
      ? undefined
      : {
          request: (address) => requestCode(fetch, apiUrl, address),
          check: async (address, code) => {
            const result = await signInWithCode(fetch, apiUrl, address, code);
            if ('refused' in result) return result;
            // The account's own study opens before the app shows or asks anything about the learner (D-192).
            await openStudyOf(address);
            const { newAccount, chosenName } = result;
            // An account that exists is greeted by the name that it chose, as the
            // API gives it, also on a new phone before the restore (SWR-APP-156).
            // Without it, such as from an older API, the name on this phone greets.
            const known = learnerAnswers.get();
            const local =
              known.account.toLowerCase() === address.toLowerCase() ? known.name.trim() : '';
            const name = chosenName?.trim() ?? local;
            setGreeting(!newAccount && name !== '' ? name : undefined);
            if (newAccount) {
              // S31 starts with no answers, so that no other account's answers show,
              // and is drawn after S03 has shown that the code was right.
              learnerAnswers.begin(address);
              learnerTimers.current.push(
                setTimeout(() => {
                  setLearnerShown(true);
                }, 0),
              );
            } else if (known.account === '') moveLearner('', address);
            return {
              goOn: () => {
                // S31 starts before the session is kept, so that the home screen waits for it.
                if (newAccount) introduction.start();
                void account.keep({ token: result.token, email: address }).then(() => {
                  if (newAccount) meetLearner();
                  else onSignedIn?.();
                });
              },
            };
          },
        };

  return (
    <View style={styles.steps}>
      {learnerHere ? null : (
        <View style={styles.step} pointerEvents={learnerComes ? 'none' : 'auto'}>
          <CodeSteps
            job="signIn"
            server={server}
            onBack={onBack}
            onTryFree={freeTier || apiUrl === undefined ? onTryFree : undefined}
            handOver={handOver}
            fromLastPage={fromLastPage}
            greeting={greeting}
            leave={toLearner}
          />
        </View>
      )}
      {learnerShown ? (
        <View
          style={styles.step}
          pointerEvents={learnerComes ? 'auto' : 'none'}
          accessibilityElementsHidden={!learnerHere}
          importantForAccessibility={learnerHere ? 'auto' : 'no-hide-descendants'}
        >
          <NewLearner
            arrive={toLearner}
            active={learnerComes}
            goesOn={goesOn}
            onReady={() => {
              learner.current.ready = true;
              bringLearner();
            }}
            onDone={() => {
              introduction.end();
              onSignedIn?.();
            }}
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  steps: {
    flex: 1,
  },
  step: {
    ...StyleSheet.absoluteFill,
  },
});
