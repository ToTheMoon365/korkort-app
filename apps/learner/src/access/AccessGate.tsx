import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { AppText } from '../design/AppText';
import { Button } from '../design/Button';
import { spacing } from '../design/tokens';

import { mayStudy, type Access } from './access';
import { LockedPage } from './LockedPage';
import { progressLock, type LockedFunction } from './locks';
import { useAccess, useOffer } from './useAccess';

interface AccessGateProps {
  children: ReactNode;
  /** The part that the page belongs to, whose page says why it is locked. */
  what: 'practice' | 'exam' | 'signs';
  /** Whether the page belongs to the free tier too, as practice and the exam simulation do (SWR-APP-096). */
  freeTier?: boolean;
  /** The function that the page shows, which the sign-in opens after the sign-in (SWR-APP-152). */
  target?: LockedFunction;
}

/**
 * Shows the page only when the learner may study it: the whole package with
 * an entitlement that holds, or the free tier of the package for a page that
 * belongs to it (SWR-APP-001, SWR-APP-096, SWR-APP-100). Otherwise it says
 * why, with the way on. It guards practice, the exam simulation and the road
 * signs wherever they are opened from.
 */
export function AccessGate({ children, what, freeTier = false, target }: AccessGateProps) {
  const offer = useOffer();
  if (offer === 'everything' || (freeTier && offer === 'free tier')) return children;
  return <LockedPage what={what} target={target} />;
}

/** Shows the progress, which needs an account but no access to the package (D-134), or why it is locked. */
export function ProgressGate({ children }: { children: ReactNode }) {
  if (progressLock(useAccess()) === 'open') return children;
  return <LockedPage what="progress" target={{ pathname: '/progress' }} />;
}

/**
 * Why the learner may not study now, at the foot of Home when the package has
 * no free tier, with the way to sign in when nobody is signed in, and to
 * Premium when the account has none. Nothing while the app checks.
 */
export function AccessNotice({ access }: { access: Access }) {
  const { t } = useTranslation();
  const router = useRouter();
  if (mayStudy(access) || access === 'checking') return null;
  const signedOut = access === 'signed out';
  return (
    <View style={styles.notice} testID="access-notice">
      <AppText>{t(signedOut ? 'access.signedOut' : 'access.none')}</AppText>
      <Button
        label={signedOut ? t('account.signIn') : t('lock.seePremium')}
        onPress={() => {
          router.push(signedOut ? '/sign-in' : '/purchase');
        }}
        testID={signedOut ? 'access-sign-in' : 'access-purchase'}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  notice: {
    gap: spacing.m,
  },
});
