import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';

import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { SmallLink } from '../design/SmallLink';
import { colours } from '../design/tokens';
import { useSyncNow } from '../sync/SyncProvider';

/**
 * The quiet links at the end of the page of Hela vägen (S28): the terms, the
 * privacy notice and the way back to a purchase that the learner has made
 * before, on this phone or on another. A purchase belongs to an account, so
 * without one the last link and the line under them lead to the sign-in
 * (SWR-APP-308). With one the app asks the API, and the page then shows the
 * access, or the line says that the account has none.
 */
export function OfferLinks({ onSignIn }: { onSignIn: (() => void) | undefined }) {
  const { t } = useTranslation();
  const router = useRouter();
  const syncNow = useSyncNow();
  const fit = useFit();
  const [found, setFound] = useState<'notFound' | 'restoreOffline'>();
  const [asking, setAsking] = useState(false);

  async function restore() {
    setAsking(true);
    const answered = await syncNow();
    const says = answered ? 'notFound' : 'restoreOffline';
    setFound(says);
    setAsking(false);
    AccessibilityInfo.announceForAccessibility(t(`purchase.${says}`));
  }

  return (
    <View style={[styles.links, { marginTop: 12 * fit }]}>
      <View style={[styles.row, { columnGap: 26 * fit }]}>
        <SmallLink
          label={t('purchase.terms')}
          onPress={() => {
            router.push('/legal?document=terms');
          }}
          testID="offer-terms"
        />
        <SmallLink
          label={t('purchase.privacy')}
          onPress={() => {
            router.push('/legal');
          }}
          testID="offer-privacy"
        />
        <SmallLink
          label={t('purchase.restore')}
          onPress={() => {
            if (onSignIn !== undefined) onSignIn();
            else if (!asking) void restore();
          }}
          testID="offer-restore"
        />
      </View>
      {onSignIn === undefined ? null : (
        <SmallLink label={t('purchase.have')} onPress={onSignIn} testID="offer-sign-in" />
      )}
      {found === undefined ? null : (
        <AppText style={styles.found} testID="offer-restored">
          {t(`purchase.${found}`)}
        </AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  links: {
    alignItems: 'center',
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  found: {
    color: colours.mutedText,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
});
