// The plan's own pages on Din plan (SWR-APP-210, D-166): Alla moment,
// Framsteg, Mina fel and Sparade frågor as white tiles, two in a row, each
// with what it holds. Mina fel flags its questions in the red of the wrong
// answers. A tile without questions says so and does not open.
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { colours } from '../design/tokens';

import { meaningLooks } from './Flag';

/** A page of the plan: its name, what it holds, and what a tap does, if anything. */
export interface PlanPage {
  name: string;
  line: string;
  /** Whether the line counts mistakes, in the red of the wrong answers. */
  wrong?: boolean;
  onPress: (() => void) | undefined;
  testID: string;
}

export function PlanPages({ pages }: { pages: readonly PlanPage[] }) {
  const fit = useFit();
  return (
    <View style={[styles.grid, { gap: 10 * fit, marginTop: 16 * fit }]} testID="plan-pages">
      {pages.map((page) => (
        <Pressable
          key={page.testID}
          accessibilityRole="button"
          accessibilityLabel={`${page.name}, ${page.line}`}
          accessibilityState={{ disabled: page.onPress === undefined }}
          disabled={page.onPress === undefined}
          onPress={page.onPress}
          style={({ pressed }) => [
            styles.tile,
            {
              minHeight: 64 * fit,
              paddingHorizontal: 14 * fit,
              paddingVertical: 8 * fit,
              borderRadius: 16 * fit,
            },
            pressed && styles.pressed,
          ]}
          testID={page.testID}
        >
          <Tile page={page} />
        </Pressable>
      ))}
    </View>
  );
}

function Tile({ page }: { page: PlanPage }) {
  const fit = useFit();
  return (
    <>
      <AppText style={styles.name}>{page.name}</AppText>
      {page.wrong === true ? (
        <View style={[styles.flag, { gap: 6 * fit }]}>
          <View
            style={{
              width: 7 * fit,
              height: 7 * fit,
              borderRadius: 3.5 * fit,
              backgroundColor: meaningLooks.wrong.mark,
            }}
          />
          <AppText style={[styles.line, styles.wrong]}>{page.line}</AppText>
        </View>
      ) : (
        <AppText style={styles.line}>{page.line}</AppText>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  tile: {
    flexBasis: '40%',
    flexGrow: 1,
    justifyContent: 'center',
    backgroundColor: colours.surface,
    boxShadow: '0 1px 2px rgba(30, 42, 59, 0.06), 0 6px 16px rgba(30, 42, 59, 0.06)',
  },
  pressed: {
    backgroundColor: colours.pressed,
  },
  name: {
    fontSize: 16,
    fontWeight: '600',
    color: colours.text,
  },
  line: {
    fontSize: 14,
    color: colours.mutedText,
  },
  flag: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  wrong: {
    fontWeight: '600',
    color: meaningLooks.wrong.ink,
  },
});
