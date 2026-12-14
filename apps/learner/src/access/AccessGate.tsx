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
import { useAccess } from './useAccess';

/**
 * Shows the screen only when the learner may study the package: with an
 * entitlement that holds, or in a build without the API (SWR-APP-001,
 * SWR-APP-100). Otherwise it says why, and offers the sign-in when nobody is
 * signed in, or the way to access and purchase (S28) when the account has no
 * access. It guards practice, the exam simulation and the road signs
 * wherever they are opened from.
 */
export function AccessGate({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const access = useAccess();
  if (mayStudy(access)) return children;
  return (
    <Screen>
      <BackButton label={t('common.back')} />
      <ScrollView contentContainerStyle={styles.content}>
        <AccessNotice access={access} />
      </ScrollView>
    </Screen>
  );
}

/** Why the learner may not study now, with the way to sign in when nobody is signed in. Nothing while the app checks. */
export function AccessNotice({ access }: { access: Access }) {
  const { t } = useTranslation();
  const router = useRouter();
  if (mayStudy(access) || access === 'checking') return null;
  const message =
    access === 'signed out'
      ? t('access.signedOut')
      : access === 'other account'
        ? t('access.otherAccount')
        : t('access.none');
  return (
    <View style={styles.notice} testID="access-notice">
      <AppText>{message}</AppText>
      {access === 'signed out' ? (
        <Button
          label={t('account.signIn')}
          onPress={() => {
            router.push('/sign-in');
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
