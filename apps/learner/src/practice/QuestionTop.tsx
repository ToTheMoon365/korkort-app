import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { useFit } from '../design/fit';
import { spacing } from '../design/tokens';

/**
 * What stands beside the round button over a question, in practice (S07), in
 * an exam (S12) and in its review (S15): the title in small type with a line
 * under it, so that the question keeps the room (the PO, 2026-12-22), and the
 * tools of the question at the end.
 */
export function QuestionTop({ heading, tools }: { heading: ReactNode; tools?: ReactNode }) {
  const fit = useFit();
  return (
    <View style={[styles.row, { gap: spacing.s * fit }]}>
      <View style={styles.heading}>{heading}</View>
      {tools === undefined ? null : (
        <View style={[styles.tools, { gap: spacing.s * fit }]}>{tools}</View>
      )}
    </View>
  );
}

/** The type of the title and of the line under it. */
export const topType = StyleSheet.create({
  title: {
    fontSize: 16,
    lineHeight: 21,
    fontWeight: '600',
  },
  line: {
    fontSize: 13,
    lineHeight: 17,
    fontWeight: '600',
  },
});

const styles = StyleSheet.create({
  row: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  heading: {
    flex: 1,
  },
  tools: {
    flexDirection: 'row',
    alignItems: 'center',
    marginStart: 'auto',
  },
});
