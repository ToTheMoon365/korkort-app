import { StyleSheet } from 'react-native';

import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { Pressable } from '../design/Pressable';
import { colours, minTouchSize } from '../design/tokens';
import { RowGround } from '../design/WhiteCard';

/**
 * The one thing that a card does, under a line at its foot: Logga ut in the
 * settings (S24), and Dela on the page of a tester (S50).
 */
export function FootRow({
  label,
  onPress,
  testID,
}: {
  label: string;
  onPress: () => void;
  testID: string;
}) {
  const fit = useFit();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={[
        styles.row,
        {
          minHeight: (minTouchSize + 2) * fit,
          marginTop: 2 * fit,
          borderTopWidth: fit,
          paddingHorizontal: 16 * fit,
        },
      ]}
      testID={testID}
    >
      {({ pressed }) => (
        <>
          <RowGround pressed={pressed} lines />
          <AppText variant="label" style={styles.label}>
            {label}
          </AppText>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    justifyContent: 'center',
    borderTopColor: '#f0ebe3',
  },
  label: {
    color: colours.accent,
  },
});
