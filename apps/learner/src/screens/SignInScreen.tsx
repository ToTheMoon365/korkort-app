import { useRouter } from 'expo-router';
import CircleCheck from 'lucide-react-native/icons/circle-check';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { KeyboardAvoidingView, ScrollView, StyleSheet, View } from 'react-native';

import { useAccount } from '../account/AccountProvider';
import { requestCode, signInWithCode, type Fetch } from '../account/client';
import { isEmail } from '../account/email';
import type { StoredSession } from '../account/session';
import { AppText } from '../design/AppText';
import { BackButton } from '../design/BackButton';
import { Button } from '../design/Button';
import { Choice } from '../design/Choice';
import { CodeField } from '../design/CodeField';
import { ErrorMessage } from '../design/ErrorMessage';
import { Icon } from '../design/Icon';
import { LinkRow } from '../design/LinkRow';
import { MessageScreen } from '../design/MessageScreen';
import { Screen } from '../design/Screen';
import { StepIndicator } from '../design/StepIndicator';
import { TextField } from '../design/TextField';
import { colours, spacing } from '../design/tokens';

type Problem = 'invalidEmail' | 'wrongCode' | 'tooManyAttempts' | 'tooManyCodes' | 'offline';

/** The number of digits of the code in the email (SWR-API-009). */
const codeLength = 6;

/**
 * Sign-in with the email address and the one-time code that the API sends
 * to it (SWR-APP-081), while the pilot's server runs (D-116).
 */
export function SignInScreen() {
  const { t } = useTranslation();
  const { apiUrl, fetch, keep } = useAccount();
  if (apiUrl === undefined) {
    return <MessageScreen message={t('account.unavailable')} />;
  }
  return <SignInFlow apiUrl={apiUrl} fetch={fetch} keep={keep} />;
}

interface SignInFlowProps {
  apiUrl: string;
  fetch: Fetch;
  /** Keeps the session in secure storage (SWR-APP-084). */
  keep: (session: StoredSession) => Promise<void>;
}

/**
 * The two steps of the sign-in (S02, S03): the email address, and then the
 * code from the email. The API creates the account when it first takes a
 * code, so the person reads the privacy notice and the terms of use and
 * accepts the terms before the app asks for a code (S04, SWR-APP-082). The
 * code field takes the code that the system offers from the email, and the
 * learner sends it with the button, because a form that sent itself while
 * the learner types would surprise (WCAG 3.2.2). The screen gallery of the
 * development build runs the flow against a fake API.
 */
export function SignInFlow({ apiUrl, fetch, keep }: SignInFlowProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [step, setStep] = useState<'email' | 'code' | 'done'>('email');
  const [problem, setProblem] = useState<Problem>();
  const [resent, setResent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [accepted, setAccepted] = useState(false);

  const address = email.trim().toLowerCase();

  async function sendCode(again: boolean) {
    if (!accepted) return;
    if (!isEmail(address)) {
      setProblem('invalidEmail');
      return;
    }
    setBusy(true);
    const result = await requestCode(fetch, apiUrl, address);
    setBusy(false);
    if (result === 'sent') {
      setProblem(undefined);
      setCode('');
      setResent(again);
      setStep('code');
    } else {
      setResent(false);
      setProblem(result === 'too many' ? 'tooManyCodes' : 'offline');
    }
  }

  async function submit() {
    setBusy(true);
    const result = await signInWithCode(fetch, apiUrl, address, code);
    setBusy(false);
    if ('token' in result) {
      await keep({ token: result.token, email: address });
      setStep('done');
      return;
    }
    setResent(false);
    setProblem(
      result.refused === 'wrong code'
        ? 'wrongCode'
        : result.refused === 'too many attempts'
          ? 'tooManyAttempts'
          : 'offline',
    );
  }

  function leave() {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }

  if (step === 'done') {
    return (
      <Screen>
        <BackButton label={t('common.back')} />
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.done}>
            <Icon icon={CircleCheck} colour={colours.correct} />
            <AppText
              variant="title"
              accessibilityRole="header"
              accessibilityLiveRegion="polite"
              style={styles.doneText}
            >
              {t('signIn.done')}
            </AppText>
          </View>
        </ScrollView>
        <View style={styles.actions} testID="action-bar">
          <Button label={t('signIn.finish')} onPress={leave} testID="sign-in-finish" />
        </View>
      </Screen>
    );
  }

  const fieldProblem =
    problem === 'invalidEmail' || problem === 'wrongCode' || problem === 'tooManyAttempts';
  const sendable = address !== '' && accepted;

  return (
    <Screen>
      <BackButton label={t('common.back')} />
      <KeyboardAvoidingView style={styles.fill} behavior="padding">
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <StepIndicator
            step={step === 'email' ? 1 : 2}
            steps={2}
            label={t('signIn.step', { step: step === 'email' ? 1 : 2, steps: 2 })}
          />
          <AppText variant="title" accessibilityRole="header">
            {t('signIn.title')}
          </AppText>
          {step === 'email' ? (
            <>
              <AppText>{t('signIn.intro')}</AppText>
              <TextField
                label={t('signIn.email')}
                value={email}
                onChangeText={(value) => {
                  setEmail(value);
                  if (problem === 'invalidEmail') setProblem(undefined);
                }}
                error={problem === 'invalidEmail' ? t('signIn.invalidEmail') : undefined}
                autoCapitalize="none"
                autoComplete="email"
                autoCorrect={false}
                inputMode="email"
                keyboardType="email-address"
                textContentType="emailAddress"
                textDirection="ltr"
                testID="sign-in-email"
              />
              <View style={styles.terms}>
                <AppText variant="muted">{t('signIn.terms')}</AppText>
                <View>
                  <LinkRow
                    href={{ pathname: '/legal', params: { document: 'privacy' } }}
                    label={t('legal.privacyNotice')}
                    testID="privacy-notice"
                  />
                  <LinkRow
                    href={{ pathname: '/legal', params: { document: 'terms' } }}
                    label={t('legal.termsOfUse')}
                    testID="terms-of-use"
                  />
                </View>
                <Choice
                  role="checkbox"
                  label={t('signIn.acceptTerms')}
                  checked={accepted}
                  onPress={() => {
                    setAccepted(!accepted);
                  }}
                  testID="accept-terms"
                />
              </View>
            </>
          ) : (
            <>
              <AppText>{t('signIn.codeSent', { email: address })}</AppText>
              <CodeField
                label={t('signIn.code')}
                value={code}
                onChangeText={(value) => {
                  setCode(value);
                  if (problem === 'wrongCode') setProblem(undefined);
                }}
                length={codeLength}
                error={
                  problem === 'wrongCode' || problem === 'tooManyAttempts'
                    ? t(`signIn.${problem}`)
                    : undefined
                }
                testID="sign-in-code"
              />
              {resent && (
                <AppText variant="muted" accessibilityLiveRegion="polite">
                  {t('signIn.codeResent')}
                </AppText>
              )}
            </>
          )}
          {problem !== undefined && !fieldProblem && (
            <ErrorMessage message={t(`signIn.${problem}`)} />
          )}
        </ScrollView>
        <View style={styles.actions} testID="action-bar">
          {step === 'email' ? (
            <Button
              label={t('signIn.sendCode')}
              disabled={!sendable}
              busy={busy}
              accessibilityHint={sendable ? undefined : t('signIn.sendCodeHint')}
              onPress={() => {
                void sendCode(false);
              }}
              testID="send-code"
            />
          ) : (
            <>
              <Button
                label={t('signIn.submit')}
                disabled={code.length !== codeLength}
                busy={busy}
                onPress={() => {
                  void submit();
                }}
                testID="submit-code"
              />
              <View style={styles.otherActions}>
                <Button
                  variant="quiet"
                  label={t('signIn.resendCode')}
                  disabled={busy}
                  onPress={() => {
                    void sendCode(true);
                  }}
                  testID="resend-code"
                />
                <Button
                  variant="quiet"
                  label={t('signIn.otherEmail')}
                  disabled={busy}
                  onPress={() => {
                    setProblem(undefined);
                    setResent(false);
                    setStep('email');
                  }}
                  testID="other-email"
                />
              </View>
            </>
          )}
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  content: {
    gap: spacing.l,
    paddingTop: spacing.s,
    paddingBottom: spacing.xl,
  },
  terms: {
    gap: spacing.s,
  },
  done: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingTop: spacing.l,
  },
  doneText: {
    flex: 1,
  },
  /** The actions stay above the keyboard, where the thumb reaches them. */
  actions: {
    gap: spacing.s,
    paddingTop: spacing.s,
    paddingBottom: spacing.m,
  },
  otherActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.s,
  },
});
