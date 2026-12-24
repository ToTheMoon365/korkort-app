import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { colours, fontSizes } from '../design/tokens';

/** The size of the drawing of a row, in dp at a fit of 1. */
export const wayArt = 44;

/**
 * A row of a white card of Hela vägen: a drawing, a name with one short line
 * under it, and at the end what there is of it, such as a number over what
 * it counts. It says, and a tap does nothing.
 */
export function WayRow({
  art,
  name,
  line,
  end,
  spoken,
  testID,
}: {
  art: ReactNode;
  name: string;
  line: string;
  end?: ReactNode;
  /** What screen readers hear for the row. */
  spoken: string;
  testID: string;
}) {
  const fit = useFit();
  return (
    <View
      accessible
      accessibilityLabel={spoken}
      style={[
        styles.row,
        {
          minHeight: 66 * fit,
          gap: 14 * fit,
          paddingStart: 12 * fit,
          paddingEnd: 14 * fit,
          paddingVertical: 4 * fit,
        },
      ]}
      testID={testID}
    >
      {art}
      <View style={styles.texts}>
        <AppText style={styles.name}>{name}</AppText>
        <AppText style={styles.line}>{line}</AppText>
      </View>
      {end}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  texts: {
    flex: 1,
    minWidth: 0,
  },
  name: {
    fontSize: fontSizes.body,
    lineHeight: 22,
    fontWeight: '600',
  },
  line: {
    color: colours.mutedText,
    fontSize: 14,
    lineHeight: 20,
  },
});
