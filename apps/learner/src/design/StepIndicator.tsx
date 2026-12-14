import { StyleSheet, View } from 'react-native';

import { AppText } from './AppText';
import { colours, spacing } from './tokens';

interface StepIndicatorProps {
  /** The step that the learner is on, from 1. */
  step: number;
  steps: number;
  /** The step in words, such as "Steg 1 av 2". */
  label: string;
}

/**
 * Where the learner is in a flow of a few steps, such as the sign-in: the
 * step in words and a bar of one segment per step. The segments fill from
 * the start edge, so they mirror in Arabic (SWR-APP-060).
 */
export function StepIndicator({ step, steps, label }: StepIndicatorProps) {
  return (
    <View style={styles.indicator}>
      <AppText variant="muted">{label}</AppText>
      <View
        style={styles.segments}
        accessible={false}
        importantForAccessibility="no-hide-descendants"
      >
        {Array.from({ length: steps }, (_, index) => (
          <View key={index} style={[styles.segment, index < step && styles.done]} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  indicator: {
    gap: spacing.s,
  },
  segments: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  segment: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    backgroundColor: colours.divider,
  },
  done: {
    backgroundColor: colours.accent,
  },
});
