import ArrowLeft from 'lucide-react-native/icons/arrow-left';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, TextInput } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';

import { useAccount } from '../account/AccountProvider';
import { requestCode, signInWithCode } from '../account/client';
import { isEmail } from '../account/email';
import { AppText } from '../design/AppText';
import { Button } from '../design/Button';
import { Icon } from '../design/Icon';
import { MessageScreen } from '../design/MessageScreen';
import { Screen } from '../design/Screen';
import { colours, fontFamily, fontSizes, minTouchSize, radius, spacing } from '../design/tokens';
import { useStudyPackage } from '../practice/useStudyPackage';

import { EmailStep, type CodeRefusal } from './EmailStep';

type CodeProblem = 'wrongCode' | 'tooManyAttempts' | 'offline';

/**
 * Sign-in with the email address and the one-time code that the API sends
 * to it (SWR-APP-081). The session goes to secure storage (SWR-APP-084).
 * The API creates the account when it first takes a code, so the person
 * reads the privacy notice and the terms of use and accepts the terms
 * before the app asks for a code (S04, SWR-APP-082).
 *
 * The first step, S02, has its design (EmailStep). The second keeps its
 * plain look until WP-058 designs it; its Back returns to the first step,
 * which keeps the address.
 *
 * A build without the API's address shows the first step too, so that the
 * welcome tour leads to the same screen in every build, and the button then
 * says that the sign-in opens when the pilot's server runs (D-116).
 */
export function SignIn({
  onBack,
  onTryFree,
  onSignedIn,
  handOver,
  fromLastPage,
}: {
  /** Leaves the sign-in from its first step. */
  onBack: () => void;
  /**
   * Leads to the app without an account. It shows when the learner may study
   * without one: the free tier, or everything in a build without the API.
   */
  onTryFree: () => void;
  /** Called once the session is kept. */
  onSignedIn?: () => void;
  /** How far the sign-in has come in over the welcome tour, from 0 to 1. */
  handOver?: SharedValue<number>;
  /** Whether the sign-in came from the tour's last page. */
  fromLastPage?: boolean;
}) {
  const { t } = useTranslation();
  const account = useAccount();
  const [email, setEmail] = useState('');
  const [accepted, setAccepted] = useState(false);
  const [wrongEmail, setWrongEmail] = useState(false);
  const [missingAcceptance, setMissingAcceptance] = useState(false);
  const [refusal, setRefusal] = useState<CodeRefusal>();
  const [code, setCode] = useState('');
  const [codeProblem, setCodeProblem] = useState<CodeProblem>();
  const [step, setStep] = useState<'email' | 'code' | 'done'>('email');
  const [busy, setBusy] = useState(false);
  // One request at a time: a second tap while the first waits sends nothing.
  const sending = useRef(false);
  const { apiUrl, fetch } = account;
  const freeTier = useStudyPackage()?.definition.freeTier !== undefined;

  if (step === 'done') {
    return <MessageScreen message={t('signIn.done')} outcome />;
  }

  const address = email.trim().toLowerCase();

  // The button always works: it says what is missing, and sends nothing then.
  async function sendCode(url: string | undefined) {
    if (sending.current) return;
    const wrong = !isEmail(address);
    setWrongEmail(wrong);
    setMissingAcceptance(!accepted);
    if (wrong || !accepted) return;
    if (url === undefined) {
      setRefusal('unavailable');
      return;
    }
    setRefusal(undefined);
    sending.current = true;
    setBusy(true);
    const result = await requestCode(fetch, url, address);
    sending.current = false;
    setBusy(false);
    if (result === 'sent') {
      setCode('');
      setCodeProblem(undefined);
      setStep('code');
    } else {
      setRefusal(result === 'too many' ? 'tooManyCodes' : 'offline');
    }
  }

  async function submit(url: string) {
    setBusy(true);
    const result = await signInWithCode(fetch, url, address, code.trim());
    setBusy(false);
    if ('token' in result) {
      await account.keep({ token: result.token, email: address });
      setStep('done');
      onSignedIn?.();
      return;
    }
    setCodeProblem(
      result.refused === 'wrong code'
        ? 'wrongCode'
        : result.refused === 'too many attempts'
          ? 'tooManyAttempts'
          : 'offline',
    );
  }

  function toEmail() {
    setCodeProblem(undefined);
    setStep('email');
  }

  if (step === 'email') {
    return (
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
        busy={busy}
        onSend={() => {
          void sendCode(apiUrl);
        }}
        onBack={onBack}
        onTryFree={freeTier || apiUrl === undefined ? onTryFree : undefined}
        handOver={handOver}
        fromLastPage={fromLastPage}
      />
    );
  }

  return (
    <Screen>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('common.back')}
        onPress={toEmail}
        style={({ pressed }) => [styles.back, pressed && styles.pressed]}
        testID="back-button"
      >
        <Icon icon={ArrowLeft} directional />
        <AppText>{t('common.back')}</AppText>
      </Pressable>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <AppText variant="title" accessibilityRole="header">
          {t('signIn.title')}
        </AppText>
        <AppText>{t('signIn.codeSent', { email: address })}</AppText>
        <AppText style={styles.label}>{t('signIn.code')}</AppText>
        <TextInput
          accessibilityLabel={t('signIn.code')}
          value={code}
          onChangeText={setCode}
          autoComplete="one-time-code"
          inputMode="numeric"
          maxLength={6}
          style={styles.input}
          testID="sign-in-code"
        />
        {codeProblem !== undefined && (
          <AppText accessibilityLiveRegion="polite" style={styles.problem}>
            {t(`signIn.${codeProblem}`)}
          </AppText>
        )}
        <Button
          label={t('signIn.submit')}
          disabled={busy || code.trim().length !== 6}
          onPress={() => {
            // The code step comes only after the API sent a code.
            if (apiUrl !== undefined) void submit(apiUrl);
          }}
        />
        <Button variant="secondary" label={t('signIn.otherEmail')} onPress={toEmail} />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  back: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: spacing.s,
    minHeight: minTouchSize,
    minWidth: minTouchSize,
    marginTop: spacing.s,
    paddingEnd: spacing.m,
  },
  pressed: {
    backgroundColor: colours.pressed,
  },
  content: {
    gap: spacing.m,
    paddingBottom: spacing.xl,
  },
  label: {
    fontWeight: '600',
  },
  input: {
    minHeight: minTouchSize,
    paddingHorizontal: spacing.m,
    borderRadius: radius,
    borderWidth: 1,
    borderColor: colours.border,
    fontFamily,
    fontSize: fontSizes.body,
    color: colours.text,
  },
  problem: {
    color: colours.incorrect,
  },
});
