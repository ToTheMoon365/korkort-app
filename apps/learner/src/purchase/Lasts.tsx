import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { colours, fontSizes, meaningColours } from '../design/tokens';
import { VerdictMark } from '../exam/VerdictMark';
import { useLanguage } from '../i18n/LanguageProvider';

import type { Reach } from './accessPeriods';
import { lastDayWords } from './wayWords';

/** How far an access period lasts against the test day, in words (SWR-APP-304). */
function reachText(t: TFunction, reach: Reach): string {
  switch (reach.kind) {
    case 'noTest':
      return t('purchase.noTest');
    case 'lasts':
      return reach.days === 0
        ? t('purchase.lastsExactly')
        : t('purchase.lasts', { count: reach.days });
    case 'ends':
      return t('purchase.ends', { count: reach.days });
  }
}

/**
 * How far the chosen access period lasts, under the periods: against the test
 * day in words, with a green check or an orange mark, and its last day. A
 * screen reader hears it as the learner chooses another period.
 */
export function Lasts({ reach, lastDay }: { reach: Reach; lastDay: string }) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const { fontScale } = useWindowDimensions();
  const fit = useFit();
  const says = reachText(t, reach);
  const until = t('purchase.validUntil', { date: lastDayWords(lastDay, language) });
  return (
    <View
      accessible
      accessibilityLabel={`${says}${/[.!?]$/u.test(says) ? '' : '.'} ${until}`}
      accessibilityLiveRegion="polite"
      style={{ marginTop: 16 * fit, marginBottom: 4 * fit, marginStart: 2 * fit }}
      testID="period-lasts"
    >
      <View style={[styles.says, { gap: 8 * fit }]}>
        {reach.kind === 'lasts' ? (
          <VerdictMark passed size={18} />
        ) : reach.kind === 'ends' ? (
          <TooShortMark size={18 * fit} />
        ) : null}
        <AppText
          style={styles.saysText}
          {...(fontScale > 1.2 ? {} : { numberOfLines: 1, adjustsFontSizeToFit: true })}
          minimumFontScale={0.8}
        >
          {says}
        </AppText>
      </View>
      <AppText style={[styles.until, { marginTop: 2 * fit }]}>{until}</AppText>
    </View>
  );
}

/** An exclamation mark in the orange of a gap, for an access that ends before the test. */
function TooShortMark({ size }: { size: number }) {
  return (
    <View testID="period-too-short">
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Circle cx={12} cy={12} r={12} fill={meaningColours.gap.mark} />
        <Path
          d="M12 6.4v7"
          stroke={colours.surface}
          strokeWidth={2.8}
          strokeLinecap="round"
          fill="none"
        />
        <Circle cx={12} cy={17.4} r={1.7} fill={colours.surface} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  says: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  saysText: {
    flexShrink: 1,
    fontSize: fontSizes.body,
    lineHeight: 22,
    fontWeight: '600',
  },
  until: {
    color: colours.mutedText,
    fontSize: 14,
    lineHeight: 20,
  },
});
