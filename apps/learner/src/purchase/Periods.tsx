import { accessPeriods, type AccessPeriod } from '@teoriproffs/core';
import { useTranslation } from 'react-i18next';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { Pressable } from '../design/Pressable';
import { colours, minTouchSize, pageMargin } from '../design/tokens';

import { prices } from './accessPeriods';

/** The space between two cards, in dp at a fit of 1. */
const gap = 10;
/** The size of a period's name, and the least at which three cards still stand side by side. */
const nameSize = 15;
const leastName = 12;
/** How wide a letter of the semibold typeface is at most, on average, against its size. */
const letterWidth = 0.6;

/**
 * The access periods of Hela vägen (C61, SWR-APP-301): three white cards side
 * by side as one choice, each with its length and its price in one figure.
 * The chosen one has a ring, and "Passar dig" stands on the edge of the one
 * that lasts until the test (SWR-APP-302). The names all have the same size,
 * smaller on a narrow phone, and where they would get too small, as at a
 * large text size, the cards stand one under the other.
 */
export function Periods({
  chosen,
  fits,
  onChoose,
}: {
  chosen: AccessPeriod;
  /** The period that fits the learner's test day. */
  fits: AccessPeriod;
  onChoose: (months: AccessPeriod) => void;
}) {
  const { t } = useTranslation();
  const { width, fontScale } = useWindowDimensions();
  const fit = useFit();
  const longest = Math.max(
    ...accessPeriods.map((months) => t('purchase.months', { count: months }).length),
  );
  const column = (width / fit - 2 * pageMargin - 2 * gap) / accessPeriods.length;
  const padding = column < 104 ? 9 : 12;
  const size = Math.min(
    nameSize,
    (column - 2 * padding) / (letterWidth * longest * Math.max(1, fontScale)),
  );
  const stacked = size < leastName;
  const grown = stacked ? 1 : size / nameSize;
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={t('purchase.periods')}
      style={[stacked ? null : styles.row, { gap: (stacked ? 16 : gap) * fit }]}
      testID="periods"
    >
      {accessPeriods.map((months) => {
        const name = t('purchase.months', { count: months });
        const price = t('purchase.price', { price: prices[months] });
        const on = months === chosen;
        const right = months === fits;
        return (
          <Pressable
            key={months}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            accessibilityLabel={[name, price, ...(right ? [t('purchase.fits')] : [])].join(', ')}
            onPress={() => {
              onChoose(months);
            }}
            style={({ pressed }) => [
              styles.card,
              stacked ? styles.wide : styles.column,
              {
                minHeight: minTouchSize * fit,
                borderRadius: 18 * fit,
                borderWidth: 2 * fit,
                paddingTop: (stacked ? 12 : 16) * fit - 2 * fit,
                paddingBottom: 10 * fit,
                paddingHorizontal: ((stacked ? 16 : padding) - 2) * fit,
              },
              on && styles.on,
              pressed && !on && styles.pressed,
            ]}
            testID={`period-${String(months)}`}
          >
            {right ? (
              <View
                style={[styles.edge, { top: -14 * fit }, stacked && { paddingStart: 14 * fit }]}
              >
                <View
                  style={[
                    styles.fits,
                    { minHeight: 24 * fit, borderRadius: 12 * fit, paddingHorizontal: 10 * fit },
                    stacked && styles.fitsWide,
                  ]}
                >
                  <AppText style={styles.fitsText} numberOfLines={1}>
                    {t('purchase.fits')}
                  </AppText>
                </View>
              </View>
            ) : null}
            <AppText
              style={[styles.name, { fontSize: nameSize * grown, lineHeight: 20 }]}
              numberOfLines={stacked ? undefined : 1}
            >
              {name}
            </AppText>
            <AppText
              style={[styles.price, { fontSize: 27 * grown, lineHeight: 34 }]}
              numberOfLines={1}
            >
              <PriceParts text={price} small={nameSize * grown} />
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

/** A price such as 349 kr, whose number stands out before its small unit. */
function PriceParts({ text, small }: { text: string; small: number }) {
  const [, before = '', number = text, after = ''] = /^(\D*)([\d\s.,]*\d)(.*)$/su.exec(text) ?? [];
  const unit = [styles.unit, { fontSize: small, lineHeight: 34 }];
  return (
    <>
      {before === '' ? null : <AppText style={unit}>{before}</AppText>}
      {number}
      {after === '' ? null : <AppText style={unit}>{after}</AppText>}
    </>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
  },
  card: {
    backgroundColor: colours.surface,
    borderColor: colours.surface,
    boxShadow: '0 1px 2px rgba(30, 42, 59, 0.05), 0 6px 16px rgba(30, 42, 59, 0.07)',
  },
  column: {
    flex: 1,
  },
  wide: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  on: {
    borderColor: colours.accent,
    boxShadow: '0 8px 22px rgba(41, 88, 142, 0.2)',
  },
  pressed: {
    backgroundColor: colours.selected,
    borderColor: colours.selected,
  },
  // The pill stands on the upper edge of its card, in the middle of it.
  edge: {
    position: 'absolute',
    left: -20,
    right: -20,
    alignItems: 'center',
  },
  fits: {
    justifyContent: 'center',
    backgroundColor: colours.accent,
  },
  fitsWide: {
    alignSelf: 'flex-start',
    marginStart: 20,
  },
  fitsText: {
    color: colours.onAccent,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
  },
  name: {
    fontWeight: '600',
  },
  price: {
    fontWeight: '600',
    letterSpacing: -0.6,
  },
  unit: {
    fontWeight: '600',
    letterSpacing: 0,
  },
});
