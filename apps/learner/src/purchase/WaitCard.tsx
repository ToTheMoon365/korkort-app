import type { AccessPeriod } from '@teoriproffs/core';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { cardGap, WhiteCard } from '../design/WhiteCard';
import { Flag } from '../plan/Flag';

import { prices } from './accessPeriods';

/** The access period that waits for someone else's approval, at the place of the periods (SWR-APP-311). */
export function WaitCard({ months }: { months: AccessPeriod }) {
  const { t } = useTranslation();
  const fit = useFit();
  const name = t('purchase.months', { count: months });
  const price = t('purchase.price', { price: prices[months] });
  const waits = t('purchase.waits.card');
  return (
    // It is the first card of the page, so it has nothing to stand apart from.
    <View style={{ marginTop: -cardGap * fit }}>
      <WhiteCard padded testID="wait-card">
        <View
          accessible
          accessibilityLabel={`${name}, ${price}. ${waits}.`}
          style={[styles.row, { gap: 12 * fit, paddingVertical: 5 * fit }]}
        >
          <View style={styles.what}>
            <AppText style={styles.name}>{name}</AppText>
            <AppText style={styles.price}>{price}</AppText>
          </View>
          <View style={styles.flag}>
            <Flag meaning="gap" text={waits} />
          </View>
        </View>
      </WhiteCard>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  what: {
    flex: 1,
  },
  name: {
    fontSize: 17,
    lineHeight: 23,
    fontWeight: '600',
  },
  price: {
    fontSize: 15,
    lineHeight: 21,
  },
  flag: {
    flexShrink: 1,
  },
});
