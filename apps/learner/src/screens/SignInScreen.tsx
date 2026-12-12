import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, TextInput } from 'react-native';

import { useAccount } from '../account/AccountProvider';
import { requestCode, signInWithCode } from '../account/client';
import { AppText } from '../design/AppText';
import { BackButton } from '../design/BackButton';
import { Button } from '../design/Button';
import { Screen } from '../design/Screen';
import { colours, fontSizes, minTouchSize, radius, spacing } from '../design/tokens';

/** An address with one @, text on both sides and a dot after it. */
function isEmail(text: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text);
}

type Problem = 'invalidEmail' | 'wrongCode' | 'tooManyAttempts' | 'tooManyCodes' | 'offline';

/**
 * Sign-in with the email address and the one-time code that the API sends
 * to it (SWR-APP-081). The session goes to secure storage (SWR-APP-084).
 */
export function SignInScreen() {
  const { t } = useTranslation();
  const account = useAccount();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [step, setStep] = useState<'email' | 'code' | 'done'>('email');
  const [problem, setProblem] = useState<Problem>();
  const [busy, setBusy] = useState(false);
  const { apiUrl, fetch } = account;

  if (apiUrl === undefined) {
    return (
      <Screen>
        <BackButton label={t('common.back')} />
        <AppText style={styles.message}>{t('account.unavailable')}</AppText>
      </Screen>
    );
  }
  if (step === 'done') {
    return (
      <Screen>
        <BackButton label={t('common.back')} />
        <AppText accessibilityRole="header" accessibilityLiveRegion="polite" style={styles.message}>
          {t('signIn.done')}
        </AppText>
      </Screen>
    );
  }

  const address = email.trim().toLowerCase();

  async function sendCode(url: string) {
    if (!isEmail(address)) {
      setProblem('invalidEmail');
      return;
    }
    setBusy(true);
    const result = await requestCode(fetch, url, address);
    setBusy(false);
    if (result === 'sent') {
      setProblem(undefined);
      setCode('');
      setStep('code');
    } else {
      setProblem(result === 'too many' ? 'tooManyCodes' : 'offline');
    }
  }

  async function submit(url: string) {
    setBusy(true);
    const result = await signInWithCode(fetch, url, address, code.trim());
    setBusy(false);
    if ('token' in result) {
      await account.keep({ token: result.token, email: address });
      setStep('done');
      return;
    }
    setProblem(
      result.refused === 'wrong code'
        ? 'wrongCode'
        : result.refused === 'too many attempts'
          ? 'tooManyAttempts'
          : 'offline',
    );
  }

  return (
    <Screen>
      <BackButton label={t('common.back')} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <AppText variant="title" accessibilityRole="header">
          {t('signIn.title')}
        </AppText>
        {step === 'email' ? (
          <>
            <AppText>{t('signIn.intro')}</AppText>
            <AppText style={styles.label}>{t('signIn.email')}</AppText>
            <TextInput
              accessibilityLabel={t('signIn.email')}
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              autoComplete="email"
              autoCorrect={false}
              inputMode="email"
              style={styles.input}
              testID="sign-in-email"
            />
          </>
        ) : (
          <>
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
          </>
        )}
        {problem !== undefined && (
          <AppText accessibilityLiveRegion="polite" style={styles.problem}>
            {t(`signIn.${problem}`)}
          </AppText>
        )}
        {step === 'email' ? (
          <Button
            label={t('signIn.sendCode')}
            disabled={busy || address === ''}
            onPress={() => {
              void sendCode(apiUrl);
            }}
          />
        ) : (
          <>
            <Button
              label={t('signIn.submit')}
              disabled={busy || code.trim().length !== 6}
              onPress={() => {
                void submit(apiUrl);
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
