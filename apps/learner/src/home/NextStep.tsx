import IdCard from 'lucide-react-native/icons/id-card';
import Lock from 'lucide-react-native/icons/lock';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { colours, fontSizes } from '../design/tokens';

interface NextStepProps {
  /** Nästa steg, or Mer idag? once today's session is done (D-172). */
  label?: string | undefined;
  title: string;
  /** How much the step holds, such as 4 frågor · ca 6 min, or nothing. */
  meta?: string | undefined;
  /** Whether the step comes with Hela vägen, as the meta then says beside a lock (SWR-APP-266). */
  locked?: boolean | undefined;
  /** Why the step comes now (SWR-APP-170). */
  why: string;
  /** The ink of Din plan's green, in which the label stands. */
  ink: string;
  /** What to bring to the test, on the test day (SWR-APP-181). */
  bring?: string | undefined;
}

/**
 * The plan's next step in the foot of Home, just over Börja, which starts it
 * (C38, D-162, D-163, D-172): its label in the plan's green, what it holds or
 * that it comes with Hela vägen, its name and why it comes now, and on the test
 * day what to bring in a light box with an ID card.
 */
export function NextStep({ label, title, meta, locked = false, why, ink, bring }: NextStepProps) {
  const { t } = useTranslation();
  const fit = useFit();
  const head = label ?? t('home.next.label');
  return (
    <View
      accessible
      accessibilityLabel={[head, title, meta, why, bring].filter(Boolean).join('. ')}
      testID="next-step"
    >
      <View style={[styles.head, { gap: 12 * fit }]}>
        <AppText style={[styles.label, { color: ink }]} testID="next-step-label">
          {head}
        </AppText>
        {meta === undefined ? null : (
          <View style={[styles.metaRow, { gap: 5 * fit }]}>
            {locked ? (
              <Icon icon={Lock} colour={colours.mutedText} size={13} strokeWidth={2.4} />
            ) : null}
            <AppText style={styles.meta}>{meta}</AppText>
          </View>
        )}
      </View>
      <AppText style={[styles.title, { marginTop: 2 * fit }]} testID="next-step-title">
        {title}
      </AppText>
      <AppText style={[styles.why, { marginTop: 2 * fit }]} testID="next-step-why">
        {why}
      </AppText>
      {bring === undefined ? null : (
        <View
          style={[
            styles.bring,
            {
              gap: 10 * fit,
              marginTop: 10 * fit,
              paddingVertical: 10 * fit,
              paddingHorizontal: 12 * fit,
              borderRadius: 12 * fit,
            },
          ]}
          testID="next-step-bring"
        >
          <Icon icon={IdCard} colour={colours.text} size={20} />
          <AppText style={styles.bringText}>{bring}</AppText>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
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
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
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
  bring: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colours.background,
  },
  bringText: {
    flexShrink: 1,
    fontSize: 15,
    color: colours.text,
  },
});
