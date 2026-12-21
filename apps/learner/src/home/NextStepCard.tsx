import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { colours, fontSizes } from '../design/tokens';

interface NextStepCardProps {
  title: string;
  /** How much the step holds, such as 4 frågor · ca 6 min, or nothing. */
  meta?: string | undefined;
  /** Why the step comes now (SWR-APP-170). */
  why: string;
  /** The ink of Din plan's green, in which the label stands. */
  ink: string;
}

/**
 * The plan's next step, just over Börja, which starts it (home.js): its label
 * in the plan's green, what it holds, its name and why it comes now.
 */
export function NextStepCard({ title, meta, why, ink }: NextStepCardProps) {
  const { t } = useTranslation();
  const fit = useFit();
  return (
    <View
      style={[
        styles.card,
        { borderRadius: 20 * fit, paddingHorizontal: 16 * fit, paddingVertical: 14 * fit },
      ]}
      accessible
      accessibilityLabel={[t('home.next.label'), title, meta, why].filter(Boolean).join('. ')}
      testID="next-step"
    >
      <View style={[styles.head, { gap: 12 * fit }]}>
        <AppText style={[styles.label, { color: ink }]}>{t('home.next.label')}</AppText>
        {meta === undefined ? null : <AppText style={styles.meta}>{meta}</AppText>}
      </View>
      <AppText style={[styles.title, { marginTop: 2 * fit }]} testID="next-step-title">
        {title}
      </AppText>
      <AppText style={[styles.why, { marginTop: 2 * fit }]} testID="next-step-why">
        {why}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colours.surface,
    boxShadow: '0 1px 2px rgba(30, 42, 59, 0.06), 0 6px 16px rgba(30, 42, 59, 0.06)',
  },
  head: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'baseline',
  },
  label: {
    fontSize: fontSizes.small,
    fontWeight: '600',
  },
  meta: {
    fontSize: fontSizes.small,
    color: colours.mutedText,
  },
  title: {
    fontSize: fontSizes.question,
    fontWeight: '600',
    color: colours.text,
  },
  why: {
    fontSize: fontSizes.small,
    color: colours.mutedText,
  },
});
