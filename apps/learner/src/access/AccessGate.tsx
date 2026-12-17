import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';

import { AppText } from '../design/AppText';
import { BackButton } from '../design/BackButton';
import { Button } from '../design/Button';
import { Screen } from '../design/Screen';
import { spacing } from '../design/tokens';

import { mayStudy, type Access } from './access';
import { progressLock, signInFor, type LockedFunction } from './locks';
import { useAccess, useOffer } from './useAccess';

interface AccessGateProps {
  children: ReactNode;
  /** Whether the screen belongs to the free tier too, as practice and the exam simulation do (SWR-APP-096). */
  freeTier?: boolean;
  /** The function that the screen shows, which the sign-in shows after the sign-in (SWR-APP-152). */
  target?: LockedFunction;
}

/**
 * Shows the screen only when the learner may study it: the whole package
 * with an entitlement that holds or in a build without the API, or the free
 * tier of the package for a screen that belongs to it (SWR-APP-001,
 * SWR-APP-096, SWR-APP-100). Otherwise it says why, and offers the sign-in
 * when nobody is signed in, or the way to access and purchase (S28) when the
 * account has no access. It guards practice, the exam simulation and the
 * road signs wherever they are opened from.
 */
export function AccessGate({ children, freeTier = false, target }: AccessGateProps) {
  const { t } = useTranslation();
  const access = useAccess();
  const offer = useOffer();
  if (offer === 'everything' || (freeTier && offer === 'free tier')) return children;
  return (
    <Screen>
      <BackButton label={t('common.back')} />
      <ScrollView contentContainerStyle={styles.content}>
        <AccessNotice access={access} target={target} />
      </ScrollView>
    </Screen>
  );
}

interface AccountGateProps {
  children: ReactNode;
  /** Why the screen needs an account, with the way to sign in. */
  message: string;
  /** The function that the screen shows, which the sign-in shows after the sign-in (SWR-APP-152). */
  target: LockedFunction;
}

/**
 * Shows a screen that needs an account but no access to the package, such
 * as the progress (D-134), or, without an account, why and the way to sign in.
 */
export function AccountGate({ children, message, target }: AccountGateProps) {
  const { t } = useTranslation();
  const router = useRouter();
  if (progressLock(useAccess()) === 'open') return children;
  return (
    <Screen>
      <BackButton label={t('common.back')} />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.notice} testID="access-notice">
          <AppText>{message}</AppText>
          <Button
            label={t('account.signIn')}
            onPress={() => {
              router.push(signInFor(target));
            }}
            testID="access-sign-in"
          />
        </View>
      </ScrollView>
    </Screen>
  );
}

interface AccessNoticeProps {
  access: Access;
  /** Whether the learner studies the free tier of the package meanwhile (SWR-APP-096). */
  freeTier?: boolean;
  /** The function that the sign-in shows after the sign-in, if any (SWR-APP-152). */
  target?: LockedFunction;
}

/**
 * Why the learner may not study the whole package now, with the way to sign
 * in when nobody is signed in, and the way to access when the account has
 * none. Nothing while the app checks.
 */
export function AccessNotice({ access, freeTier = false, target }: AccessNoticeProps) {
  const { t } = useTranslation();
  const router = useRouter();
  if (mayStudy(access) || access === 'checking') return null;
  const message =
    access === 'signed out'
      ? t(freeTier ? 'access.freeSignedOut' : 'access.signedOut')
      : access === 'other account'
        ? t('access.otherAccount')
        : t(freeTier ? 'access.freeNone' : 'access.none');
  return (
    <View style={styles.notice} testID="access-notice">
      <AppText>{message}</AppText>
      {access === 'signed out' ? (
        <Button
          label={t('account.signIn')}
          onPress={() => {
            router.push(signInFor(target));
          }}
          testID="access-sign-in"
        />
      ) : access === 'none' ? (
        <Button
          variant="secondary"
          label={t('purchase.title')}
          onPress={() => {
            router.push('/purchase');
          }}
          testID="access-purchase"
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingTop: spacing.m,
    paddingBottom: spacing.xl,
  },
  notice: {
    gap: spacing.m,
  },
});
