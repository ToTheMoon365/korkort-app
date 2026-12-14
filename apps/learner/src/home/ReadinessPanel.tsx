import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '../design/AppText';
import { Icon } from '../design/Icon';
import { RoadMeter } from '../design/RoadMeter';
import { colours, minTouchSize, radii, spacing } from '../design/tokens';
import { percentOf } from '../progress/summary';

/** What the home screen shows of the learner's readiness. */
export interface ReadinessFacts {
  /** The questions of the package that the learner has answered. */
  answered: number;
  /** The answers that the readiness estimate still needs (SWR-APP-033). */
  needed: number;
  /** The readiness estimate, between 0 and 1, once the learner has answered enough (SWR-APP-031). */
  probability: number | undefined;
}

/**
 * How far the learner has come, on the home screen (C21). The road meter
 * shows the way to the readiness estimate while it still needs answers, and
 * then the estimate itself; the words below it say which (SWR-APP-033). The
 * whole panel opens the progress screen (S16), so its name is that of the
 * screen and the words are its hint.
 */
export function ReadinessPanel({ facts, onPress }: { facts: ReadinessFacts; onPress: () => void }) {
  const { t } = useTranslation();
  const { answered, needed, probability } = facts;
  const [lead, note] =
    probability === undefined
      ? [
          answered === 0 ? t('progress.noAnswers') : t('progress.answered', { count: answered }),
          t('progress.needed', { count: needed }),
        ]
      : [t('home.chance', { percent: percentOf(probability) }), t('progress.estimateNote')];
  const share = probability ?? (answered + needed === 0 ? 0 : answered / (answered + needed));
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('start.progress')}
      accessibilityHint={`${lead}. ${note}`}
      onPress={onPress}
      testID="progress"
      style={({ pressed }) => [styles.panel, pressed && styles.pressed]}
    >
      <AppText variant="heading">{t('home.road')}</AppText>
      <RoadMeter share={share} />
      <View style={styles.words}>
        <AppText style={styles.lead}>{lead}</AppText>
        <AppText variant="muted">{note}</AppText>
      </View>
      <View style={styles.cue}>
        <AppText style={styles.cueLabel}>{t('start.progress')}</AppText>
        <Icon icon={ChevronRight} colour={colours.accent} directional />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  panel: {
    minHeight: minTouchSize,
    gap: spacing.m,
    padding: spacing.m,
    borderRadius: radii.panel,
    borderCurve: 'continuous',
    backgroundColor: colours.surface,
  },
  pressed: {
    backgroundColor: colours.pressed,
  },
  words: {
    gap: spacing.xs,
  },
  lead: {
    fontWeight: '600',
  },
  cue: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: spacing.xs,
  },
  cueLabel: {
    color: colours.accent,
    fontWeight: '600',
  },
});
