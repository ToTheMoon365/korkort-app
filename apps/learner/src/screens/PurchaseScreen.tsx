import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Linking, ScrollView, StyleSheet } from 'react-native';

import { lastDayOf } from '../access/access';
import { useAccess } from '../access/useAccess';
import { useAccount } from '../account/AccountProvider';
import { usePackageName } from '../content/packageNames';
import { writtenDate } from '../dates';
import { AppText } from '../design/AppText';
import { BackButton } from '../design/BackButton';
import { Button } from '../design/Button';
import { Screen } from '../design/Screen';
import { spacing } from '../design/tokens';
import { useLanguage } from '../i18n/LanguageProvider';
import { useStudyPackages } from '../practice/StudyPackageProvider';
import { requestCheckout } from '../purchase/checkout';
import { useSyncedAccess } from '../sync/SyncProvider';

type Outcome = 'opened' | 'closed' | 'signed out' | 'offline';

/**
 * Access and purchase (S28): the learner's access to the package, and in
 * the pilot the purchase in test mode on the web checkout, which the app
 * opens in the browser with a checkout token for the signed-in account
 * (SWR-APP-099). The access comes only from the entitlements that the API
 * returns, so a purchase shows here after the next sync, which runs when the
 * learner returns to the app (SWR-APP-100).
 */
export function PurchaseScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { language } = useLanguage();
  const { state, apiUrl, fetch } = useAccount();
  const access = useAccess();
  const { entitlements } = useSyncedAccess();
  const { packageId } = useStudyPackages();
  const packageName = usePackageName();
  const [opening, setOpening] = useState(false);
  const [outcome, setOutcome] = useState<Outcome>();

  async function buy(url: string, sessionToken: string) {
    setOpening(true);
    const result = await requestCheckout(fetch, url, sessionToken);
    if ('url' in result) {
      try {
        await Linking.openURL(result.url);
        setOutcome('opened');
      } catch {
        setOutcome('offline');
      }
    } else {
      setOutcome(result.refused);
    }
    setOpening(false);
  }

  const name = packageId === undefined ? '' : packageName(packageId);
  const lastDay = packageId === undefined ? undefined : lastDayOf(entitlements, packageId);

  return (
    <Screen>
      <BackButton label={t('common.back')} />
      <ScrollView contentContainerStyle={styles.content}>
        <AppText variant="title" accessibilityRole="header">
          {t('purchase.title')}
        </AppText>
        {apiUrl === undefined ? (
          <AppText>{t('account.unavailable')}</AppText>
        ) : state.status !== 'signed in' ? (
          <>
            <AppText>{t('purchase.signIn')}</AppText>
            <Button
              label={t('account.signIn')}
              onPress={() => {
                router.push('/sign-in');
              }}
            />
          </>
        ) : access === 'other account' ? (
          <AppText>{t('access.otherAccount')}</AppText>
        ) : (
          <>
            <AppText testID="purchase-access">
              {access === 'granted' && lastDay !== undefined
                ? t('purchase.until', { package: name, date: writtenDate(lastDay, language) })
                : t('purchase.none', { package: name })}
            </AppText>
            <AppText variant="muted">{t('purchase.testMode')}</AppText>
            <Button
              label={t('purchase.buy')}
              disabled={opening}
              onPress={() => {
                void buy(apiUrl, state.token);
              }}
            />
            {outcome !== undefined && (
              <AppText accessibilityLiveRegion="polite" testID="purchase-outcome">
                {t(`purchase.${outcome === 'signed out' ? 'signedOut' : outcome}`)}
              </AppText>
            )}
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
});
