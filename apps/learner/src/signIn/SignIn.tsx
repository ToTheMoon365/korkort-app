import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { BackHandler, Keyboard, StyleSheet, View } from 'react-native';
import { useReducedMotion, useSharedValue, type SharedValue } from 'react-native-reanimated';

import { useAccount } from '../account/AccountProvider';
import { requestCode, signInWithCode } from '../account/client';
import { isEmail } from '../account/email';
import { toPage } from '../design/pageMotion';
import { learnerAnswers } from '../newLearner/answers';
import { introduction } from '../newLearner/introduction';
import { NewLearner } from '../newLearner/NewLearner';
import { useStudyPackage } from '../practice/useStudyPackage';
import { useOpenStudyOf } from '../store/StoreProvider';

import { codeLength, CodeStep, type CodeProblem } from './CodeStep';
import { EmailStep, type CodeRefusal } from './EmailStep';

/**
 * How long S31 may take to be laid out after the second, before it comes in
 * anyway. It is drawn during the second, so it is ready long before.
 */
const learnerWait = 300;
/** How long S03 shows that the code was right before the app goes on (sign-in-flow.png). */
const goOnAfter = 1000;

/**
 * Sign-in with the email address and the one-time code that the API sends
 * to it (SWR-APP-081). The session goes to secure storage (SWR-APP-084).
 * The API creates the account when it first takes a code, so the person
 * reads the privacy notice and the terms of use and accepts the terms
 * before the app asks for a code (S04, SWR-APP-082).
 *
 * The two steps, S02 (EmailStep) and S03 (CodeStep), follow their design.
 * The sixth digit of the code signs in, as the button does.
 * When the code has gone out, S03 comes in over S02 as the tour's next page
 * does, and its back button, Change address and the phone's Back take it
 * out again to S02, which keeps the address and the acceptance. When the
 * code is right, S03 says so for a second before the session is kept and
 * the app goes on. When the code created the account, S31 comes in over S03
 * as the next page, to get to know the new learner (D-140, SWR-APP-154), and
 * the app goes on when S31 ends.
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
  const [email, setEmail] = useState('');
  const [accepted, setAccepted] = useState(false);
  const [wrongEmail, setWrongEmail] = useState(false);
  const [missingAcceptance, setMissingAcceptance] = useState(false);
  const [refusal, setRefusal] = useState<CodeRefusal>();
  const [code, setCode] = useState('');
  const [codeProblem, setCodeProblem] = useState<CodeProblem>();
  const [needsNewCode, setNeedsNewCode] = useState(false);
  const [freeResend, setFreeResend] = useState(false);
  // The step that the learner is on, and the steps that show: both while one hands over to the other.
  const [step, setStep] = useState<'email' | 'code' | 'learner'>('email');
  const [emailShown, setEmailShown] = useState(true);
  const [codeShown, setCodeShown] = useState(false);
  const [learnerShown, setLearnerShown] = useState(false);
  // Whether S31 has come in, from when screen readers read it.
  const [learnerHere, setLearnerHere] = useState(false);
  const [busy, setBusy] = useState<'sending' | 'checking'>();
  const [right, setRight] = useState(false);
  // The name that greets an account that exists, when it chose one on this phone.
  const [greeting, setGreeting] = useState<string>();
  const [sentAt, setSentAt] = useState(0);
  const [focusKey, setFocusKey] = useState(0);
  // How far S03 has come in over S02, and S31 over S03, from 0 to 1.
  const toCode = useSharedValue(0);
  const toLearner = useSharedValue(0);
  // One request at a time: a second tap while the first waits sends nothing.
  const waiting = useRef(false);
  const signedIn = useRef<ReturnType<typeof setTimeout>>(undefined);
  // S31 is drawn, hidden, while S03 says that the code was right, so that it
  // is laid out when it comes in. It comes in when the second has passed and
  // it is ready, or after a short wait if it never says so (D-141).
  const learner = useRef({ ready: false, due: false, came: false });
  const learnerTimers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const { apiUrl, fetch } = account;
  const server = apiUrl === undefined ? undefined : { url: apiUrl, fetch };
  const freeTier = useStudyPackage()?.definition.freeTier !== undefined;
  const address = email.trim().toLowerCase();

  // The session is kept a second after the right code, also if the sign-in has closed by then.
  useEffect(
    () => () => {
      if (signedIn.current !== undefined) clearTimeout(signedIn.current);
      learnerTimers.current.forEach(clearTimeout);
    },
    [],
  );

  // The button always works: it says what is missing, and sends nothing then.
  async function sendCode() {
    if (waiting.current) return;
    const wrong = !isEmail(address);
    setWrongEmail(wrong);
    setMissingAcceptance(!accepted);
    if (wrong || !accepted) return;
    if (server === undefined) {
      setRefusal('unavailable');
      return;
    }
    setRefusal(undefined);
    waiting.current = true;
    setBusy('sending');
    const result = await requestCode(server.fetch, server.url, address);
    waiting.current = false;
    setBusy(undefined);
    if (result !== 'sent') {
      setRefusal(result === 'too many' ? 'tooManyCodes' : 'offline');
      return;
    }
    setCode('');
    setCodeProblem(undefined);
    setNeedsNewCode(false);
    setFreeResend(false);
    setRight(false);
    setSentAt(Date.now());
    setCodeShown(true);
    setStep('code');
    toCode.set(
      toPage(1, reduceMotion, () => {
        setEmailShown(false);
        setFocusKey((key) => key + 1);
      }),
    );
  }

  async function submit(typed = code) {
    if (server === undefined || waiting.current || right) return;
    if (typed.length !== codeLength) {
      setCodeProblem('codeMissing');
      return;
    }
    waiting.current = true;
    setCodeProblem(undefined);
    setBusy('checking');
    const result = await signInWithCode(server.fetch, server.url, address, typed);
    // The account's own study opens before the app shows or asks anything about the learner (D-192).
    if ('token' in result) await openStudyOf(address);
    waiting.current = false;
    setBusy(undefined);
    if ('token' in result) {
      const session = { token: result.token, email: address };
      const { newAccount, chosenName } = result;
      // An account that exists is greeted by the name that it chose, as the
      // API gives it, also on a new phone before the restore (SWR-APP-156).
      // Without it, such as from an older API, the name on this phone greets.
      const known = learnerAnswers.get();
      const local = known.account.toLowerCase() === address.toLowerCase() ? known.name.trim() : '';
      const name = chosenName?.trim() ?? local;
      setGreeting(!newAccount && name !== '' ? name : undefined);
      setRight(true);
      if (newAccount) {
        // S31 starts with no answers, so that no other account's answers show,
        // and is drawn after S03 has shown that the code was right.
        learnerAnswers.begin(address);
        learnerTimers.current.push(
          setTimeout(() => {
            setLearnerShown(true);
          }, 0),
        );
      }
      signedIn.current = setTimeout(() => {
        signedIn.current = undefined;
        // S31 starts before the session is kept, so that the home screen waits for it.
        if (newAccount) introduction.start();
        void account.keep(session).then(() => {
          if (newAccount) meetLearner();
          else onSignedIn?.();
        });
      }, goOnAfter);
      return;
    }
    Keyboard.dismiss();
    if (result.refused === 'offline') {
      setCodeProblem('offline');
      return;
    }
    // After a wrong or blocked code, a new code may go out at once.
    setFreeResend(true);
    if (result.refused === 'too many attempts') setNeedsNewCode(true);
    setCodeProblem(result.refused === 'wrong code' ? 'wrongCode' : 'tooManyAttempts');
  }

  // S31 comes in over S03 as S03 came in over S02, when it is laid out, and
  // the steps below it close when it has.
  function bringLearner() {
    const state = learner.current;
    if (!state.ready || !state.due || state.came) return;
    state.came = true;
    setStep('learner');
    toLearner.set(
      toPage(1, reduceMotion, () => {
        setLearnerHere(true);
        setCodeShown(false);
        setEmailShown(false);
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

  async function resend() {
    if (server === undefined || waiting.current || right) return;
    waiting.current = true;
    setBusy('sending');
    const result = await requestCode(server.fetch, server.url, address);
    waiting.current = false;
    setBusy(undefined);
    if (result !== 'sent') {
      setCodeProblem(result === 'too many' ? 'tooManyCodes' : 'offline');
      return;
    }
    setCode('');
    setCodeProblem(undefined);
    setNeedsNewCode(false);
    setFreeResend(false);
    setSentAt(Date.now());
    setFocusKey((key) => key + 1);
  }

  // Ten minutes after it went out, the code signs in no more, and the button sends a new one.
  const expire = useCallback(() => {
    Keyboard.dismiss();
    setNeedsNewCode(true);
    setFreeResend(true);
    setCodeProblem('codeExpired');
  }, []);

  const toEmail = useCallback(() => {
    Keyboard.dismiss();
    setEmailShown(true);
    setStep('email');
    setCodeProblem(undefined);
    toCode.set(
      toPage(0, reduceMotion, () => {
        setCodeShown(false);
      }),
    );
  }, [reduceMotion, toCode]);

  // The phone's Back takes S03 back to S02, before the sign-in itself closes.
  const onCode = step === 'code' && !right;
  useFocusEffect(
    useCallback(() => {
      if (!onCode) return undefined;
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        toEmail();
        return true;
      });
      return () => {
        subscription.remove();
      };
    }, [onCode, toEmail]),
  );

  return (
    <View style={styles.steps}>
      {emailShown ? (
        <View style={styles.step} pointerEvents={step === 'email' ? 'auto' : 'none'}>
          <EmailStep
            email={email}
            onEmail={(value) => {
              setEmail(value);
              setWrongEmail(false);
            }}
            accepted={accepted}
            onAccept={() => {
              setAccepted(!accepted);
              setMissingAcceptance(false);
            }}
            wrongEmail={wrongEmail}
            missingAcceptance={missingAcceptance}
            refusal={refusal}
            busy={busy === 'sending' && step === 'email'}
            onSend={() => {
              void sendCode();
            }}
            onBack={onBack}
            onTryFree={freeTier || apiUrl === undefined ? onTryFree : undefined}
            handOver={handOver}
            fromLastPage={fromLastPage}
            leave={toCode}
          />
        </View>
      ) : null}
      {codeShown ? (
        <View style={styles.step} pointerEvents={step === 'code' ? 'auto' : 'none'}>
          <CodeStep
            email={address}
            code={code}
            onCode={(value) => {
              setCode(value);
              // Typing again clears what went wrong.
              setCodeProblem(undefined);
              // The sixth digit signs in, also from autofill or a pasted code.
              if (value.length === codeLength && code.length < codeLength) void submit(value);
            }}
            problem={codeProblem}
            needsNewCode={needsNewCode}
            freeResend={freeResend}
            busy={step === 'code' ? busy : undefined}
            right={right}
            sentAt={sentAt}
            focusKey={focusKey}
            onSubmit={() => {
              void submit();
            }}
            onResend={() => {
              void resend();
            }}
            onExpire={expire}
            onBack={toEmail}
            arrive={toCode}
            greeting={greeting}
            leave={toLearner}
          />
        </View>
      ) : null}
      {learnerShown ? (
        <View
          style={styles.step}
          pointerEvents={step === 'learner' ? 'auto' : 'none'}
          accessibilityElementsHidden={!learnerHere}
          importantForAccessibility={learnerHere ? 'auto' : 'no-hide-descendants'}
        >
          <NewLearner
            arrive={toLearner}
            active={step === 'learner'}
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
