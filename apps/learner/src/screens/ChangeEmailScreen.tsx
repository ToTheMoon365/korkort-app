import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, TextInput } from 'react-native';

import { useAccount } from '../account/AccountProvider';
import { changeEmail, requestEmailChange } from '../account/client';
import { isEmail } from '../account/email';
import { AppText } from '../design/AppText';
import { BackButton } from '../design/BackButton';
import { Button } from '../design/Button';
import { Screen } from '../design/Screen';
import { colours, fontSizes, minTouchSize, radius, spacing } from '../design/tokens';

/** Why a step did not succeed, with its text. */
const problems = {
  invalidEmail: 'signIn.invalidEmail',
  same: 'changeEmail.same',
  wrongCode: 'signIn.wrongCode',
  tooManyAttempts: 'signIn.tooManyAttempts',
  tooManyCodes: 'signIn.tooManyCodes',
  offline: 'signIn.offline',
} as const;

type Problem = keyof typeof problems;

/**
 * The change of the account's email address (SWR-APP-088): the learner
 * writes the new address, and it takes effect only once the learner has
 * entered the code that the API sends to it. The device keeps its session.
 */
export function ChangeEmailScreen() {
  const { t } = useTranslation();
  const account = useAccount();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [step, setStep] = useState<'email' | 'code' | 'done'>('email');
  const [problem, setProblem] = useState<Problem>();
  const [busy, setBusy] = useState(false);
  const { apiUrl, fetch, state } = account;

  if (apiUrl === undefined || state.status !== 'signed in') {
    return (
      <Screen>
        <BackButton label={t('common.back')} />
        <AppText style={styles.message}>
          {apiUrl === undefined ? t('account.unavailable') : t('changeEmail.signedOut')}
        </AppText>
      </Screen>
    );
  }
  const address = email.trim().toLowerCase();
  if (step === 'done') {
    return (
      <Screen>
        <BackButton label={t('common.back')} />
        <AppText accessibilityRole="header" accessibilityLiveRegion="polite" style={styles.message}>
          {t('changeEmail.done', { email: address })}
        </AppText>
      </Screen>
    );
  }

  async function sendCode(url: string, token: string, current: string) {
    if (!isEmail(address)) {
      setProblem('invalidEmail');
      return;
    }
    if (address === current) {
      setProblem('same');
      return;
    }
    setBusy(true);
    const result = await requestEmailChange(fetch, url, token, address);
    setBusy(false);
    if (result === 'sent') {
      setProblem(undefined);
      setCode('');
      setStep('code');
    } else {
      setProblem(result === 'too many' ? 'tooManyCodes' : 'offline');
    }
  }

  async function submit(url: string, token: string) {
    setBusy(true);
    const result = await changeEmail(fetch, url, token, address, code.trim());
    if (result === 'changed') await account.changeEmail(address);
    setBusy(false);
    if (result === 'changed') {
      setStep('done');
      return;
    }
    setProblem(
      result === 'wrong code'
        ? 'wrongCode'
        : result === 'too many attempts'
          ? 'tooManyAttempts'
          : 'offline',
    );
  }

  const { token, email: current } = state;
  return (
    <Screen>
      <BackButton label={t('common.back')} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <AppText variant="title" accessibilityRole="header">
          {t('changeEmail.title')}
        </AppText>
        {step === 'email' ? (
          <>
            <AppText>{t('changeEmail.intro')}</AppText>
            <AppText style={styles.label}>{t('changeEmail.newEmail')}</AppText>
            <TextInput
              accessibilityLabel={t('changeEmail.newEmail')}
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              autoComplete="email"
              autoCorrect={false}
              inputMode="email"
              style={styles.input}
            />
          </>
        ) : (
          <>
            <AppText>{t('changeEmail.codeSent', { email: address })}</AppText>
            <AppText style={styles.label}>{t('signIn.code')}</AppText>
            <TextInput
              accessibilityLabel={t('signIn.code')}
              value={code}
              onChangeText={setCode}
              autoComplete="one-time-code"
              inputMode="numeric"
              maxLength={6}
              style={styles.input}
            />
          </>
        )}
        {problem !== undefined && (
          <AppText accessibilityLiveRegion="polite" style={styles.problem}>
            {t(problems[problem])}
          </AppText>
        )}
        {step === 'email' ? (
          <Button
            label={t('signIn.sendCode')}
            disabled={busy || address === ''}
            onPress={() => {
              void sendCode(apiUrl, token, current);
            }}
          />
        ) : (
          <>
            <Button
              label={t('changeEmail.submit')}
              disabled={busy || code.trim().length !== 6}
              onPress={() => {
                void submit(apiUrl, token);
              }}
            />
            <Button
              variant="secondary"
              label={t('signIn.otherEmail')}
              onPress={() => {
                setProblem(undefined);
                setStep('email');
              }}
            />
          </>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  message: {
    marginTop: spacing.m,
  },
  content: {
    gap: spacing.m,
    paddingBottom: spacing.xl,
  },
  label: {
    fontWeight: '700',
  },
  input: {
    minHeight: minTouchSize,
    paddingHorizontal: spacing.m,
    borderRadius: radius,
    borderWidth: 1,
    borderColor: colours.divider,
    fontSize: fontSizes.body,
    color: colours.text,
  },
  problem: {
    color: colours.incorrect,
  },
});
