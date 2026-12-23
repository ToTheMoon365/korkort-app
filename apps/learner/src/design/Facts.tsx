// The facts in a sheet (C43), each on a row on white with its name at the
// start and its value at the end, and a thin line between the rows: the
// format of an exam on its start (S11, D-184) and the mistakes of an exam by
// test area in the sheet of a step (D-170).
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from './AppText';
import { useFit } from './fit';
import { PressGround } from './PressGround';
import { colours } from './tokens';

/** The white box round the rows. */
export function Facts({ children, testID }: { children: ReactNode; testID: string }) {
  const fit = useFit();
  return (
    <View
      style={[
        styles.box,
        {
          marginTop: 14 * fit,
          borderRadius: 16 * fit,
          paddingHorizontal: 14 * fit,
          paddingVertical: 2 * fit,
        },
      ]}
      testID={testID}
    >
      {children}
    </View>
  );
}

/** A row of the box. */
export function Fact({
  name,
  value,
  first = false,
  colour = colours.text,
}: {
  name: string;
  value: string;
  /** Whether the row is the first, which has no line over it. */
  first?: boolean;
  /** The colour of the value, such as the ink of the wrong answers. */
  colour?: string;
}) {
  const fit = useFit();
  return (
    <View
      style={[factStyles.row, { minHeight: 44 * fit, gap: 12 * fit }, !first && factStyles.line]}
      accessible
      accessibilityLabel={`${name}, ${value}`}
    >
      <AppText style={factStyles.name}>{name}</AppText>
      <AppText style={[factStyles.value, { color: colour }]}>{value}</AppText>
    </View>
  );
}

/** The ground of a press on a row of the box that a tap opens: 4 dp from the box's sides and from the lines. */
export function FactGround({ pressed }: { pressed: boolean }) {
  return <PressGround pressed={pressed} start={-10} end={-10} top={4} bottom={2} radius={12} />;
}

const styles = StyleSheet.create({
  box: {
    overflow: 'hidden',
    backgroundColor: colours.surface,
  },
});

/** How a row looks, for a row of the box that a tap opens. */
export const factStyles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  line: {
    borderTopWidth: 1,
    borderTopColor: colours.divider,
  },
  name: {
    flexShrink: 1,
    fontSize: 15,
    color: colours.mutedText,
  },
  value: {
    fontSize: 15,
    fontWeight: '600',
  },
});
