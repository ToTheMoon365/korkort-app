import type { InstalledRelease } from '@teoriproffs/local-store';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { lastDayOf } from '../access/access';
import { useAccess } from '../access/useAccess';
import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { colours } from '../design/tokens';
import { cardGap, CardRow, WhiteCard } from '../design/WhiteCard';
import { useLanguage } from '../i18n/LanguageProvider';
import { useEntitlements } from '../sync/SyncProvider';

import { useWaitingPurchase } from './waitingPurchase';
import { WayDrawing } from './WayDrawing';
import { wayArt } from './WayRow';
import { lastDayWords } from './wayWords';

/**
 * Hela vägen in the settings (S24), which opens its page (S28): with the last
 * day of the access (SWR-APP-107), the purchase that waits for approval, or
 * what access opens.
 */
export function OfferRow({ release }: { release: InstalledRelease }) {
  const { t } = useTranslation();
  const router = useRouter();
  const { language } = useLanguage();
  const fit = useFit();
  const granted = useAccess() === 'granted';
  const entitlements = useEntitlements();
  const lastDay = granted ? lastDayOf(entitlements, release.package) : undefined;
  const waits = useWaitingPurchase(release.package, lastDay) !== undefined;
  const line =
    lastDay !== undefined
      ? t('purchase.row.until', { date: lastDayWords(lastDay, language) })
      : t(waits ? 'purchase.waits.card' : 'purchase.row.opens');
  return (
    // As far from what is under it as from what is over it.
    <View style={{ marginBottom: cardGap * fit }}>
      <WhiteCard>
        <CardRow
          ink={colours.accent}
          art={<WayDrawing size={wayArt * fit} open={granted} />}
          name={t('purchase.title')}
          line={<AppText style={styles.line}>{line}</AppText>}
          spoken={line}
          onPress={() => {
            router.push('/purchase');
          }}
          testID="settings-whole-way"
        />
      </WhiteCard>
    </View>
  );
}

const styles = StyleSheet.create({
  /** As the line of the row on the other cards, but a long date goes on to a second line. */
  line: {
    color: colours.mutedText,
    fontSize: 14,
    lineHeight: 20,
  },
});
