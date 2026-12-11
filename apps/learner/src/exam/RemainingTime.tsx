import Clock from 'lucide-react-native/icons/clock';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { AppText } from '../design/AppText';
import { Icon } from '../design/Icon';
import { spacing } from '../design/tokens';

import { clockOf, formatClock } from './clock';

/**
 * The time left of the exam in minutes and seconds, which every exam screen
 * shows (SWR-APP-016). A screen reader reads it in words when the learner
 * moves to it, and does not announce each second.
 */
export function RemainingTime({ remainingMs }: { remainingMs: number }) {
  const { t } = useTranslation();
  const clock = clockOf(remainingMs);
  const label = t('exam.remaining', {
    minutes: t('exam.minutes', { count: clock.minutes }),
    seconds: t('exam.seconds', { count: clock.seconds }),
  });
  return (
    <View
      accessible
      accessibilityRole="timer"
      accessibilityLabel={label}
      style={styles.time}
      testID="remaining-time"
    >
      <Icon icon={Clock} />
      <AppText style={styles.clock}>{formatClock(clock)}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  time: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  clock: {
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
});
