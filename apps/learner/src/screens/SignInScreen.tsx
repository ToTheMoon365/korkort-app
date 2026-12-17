import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { hrefOf, lockedFunctionOf } from '../access/locks';
import { useAccount } from '../account/AccountProvider';
import { requestCode, signInWithCode } from '../account/client';
import { isEmail } from '../account/email';
import { AppText } from '../design/AppText';
import { BackButton } from '../design/BackButton';
import { Button } from '../design/Button';
import { Choice } from '../design/Choice';
import { LinkRow } from '../design/LinkRow';
import { MessageScreen } from '../design/MessageScreen';
import { Screen } from '../design/Screen';
import { colours, fontFamily, fontSizes, minTouchSize, radius, spacing } from '../design/tokens';
import { useStudyPackage } from '../practice/useStudyPackage';
import { useAccessChecked } from '../sync/SyncProvider';

type Problem = 'invalidEmail' | 'wrongCode' | 'tooManyAttempts' | 'tooManyCodes' | 'offline';

/**
 * Sign-in with the email address and the one-time code that the API sends
 * to it (SWR-APP-081). The session goes to secure storage (SWR-APP-084).
 * The API creates the account when it first takes a code, so the person
 * reads the privacy notice and the terms of use and accepts the terms
 * before the app asks for a code (S04, SWR-APP-082).
 *
 * Opened from a locked function, it shows that function after the sign-in,
 * once the first sync has brought the account's access (SWR-APP-152). A
 * person who is not ready for an account can try the free tier of the
 * package instead (SWR-APP-153).
 */
export function SignInScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const account = useAccount();
  const target = lockedFunctionOf(useLocalSearchParams());
  const checked = useAccessChecked();
  const freeTier = useStudyPackage()?.definition.freeTier !== undefined;
  const left = useRef(false);
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [step, setStep] = useState<'email' | 'code' | 'done'>('email');
  const [problem, setProblem] = useState<Problem>();
  const [busy, setBusy] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const { apiUrl, fetch } = account;

  // After the sign-in, the locked function opens: the screen below when the
  // lock was on it, or in place of the sign-in.
  useEffect(() => {
    if (step !== 'done' || target === undefined || !checked || left.current) return;
    left.current = true;
    router.dismissTo(hrefOf(target));
  });

  if (apiUrl === undefined) {
    return <MessageScreen message={t('account.unavailable')} />;
  }
  if (step === 'done') {
    return <MessageScreen message={t('signIn.done')} outcome />;
  }

  const address = email.trim().toLowerCase();

  async function sendCode(url: string) {
    if (!accepted) return;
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
            <AppText>{t('signIn.terms')}</AppText>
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
          <>
            <Button
              label={t('signIn.sendCode')}
              disabled={busy || address === '' || !accepted}
              onPress={() => {
                void sendCode(apiUrl);
              }}
            />
            {freeTier ? (
              <View style={styles.tryFree}>
                <AppText>{t('signIn.tryFreeText')}</AppText>
                <Button
                  variant="secondary"
                  label={t('signIn.tryFree')}
                  onPress={() => {
                    // Back to where the learner was, which shows the free tier.
                    if (router.canGoBack()) router.back();
                    else router.replace('/');
                  }}
                  testID="try-free"
                />
              </View>
            ) : null}
          </>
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
  tryFree: {
    gap: spacing.m,
    marginTop: spacing.l,
  },
});
