import { StyleSheet, View } from 'react-native';

import { AppText } from './AppText';
import { Unfitted } from './fit';

/** The height of a line of Readex Pro against its size, with the baseline one size below its top. */
const lineShare = 1.25;

/**
 * A short text in a drawing, such as the day on the leaf of a calendar. It is
 * a part of the picture, so it keeps the drawing's size at every text size of
 * the phone, stands where the drawing has it in every language, and screen
 * readers skip it.
 */
export function DrawnText({
  scale,
  middle,
  baseline,
  size,
  colour,
  spacing = 0,
  children,
  testID,
}: {
  /** How large the drawing is against its grid, in which the numbers below are. */
  scale: number;
  middle: number;
  baseline: number;
  size: number;
  colour: string;
  /** The room between the letters. */
  spacing?: number;
  children: string;
  testID?: string;
}) {
  const reach = 3 * size;
  return (
    <View
      style={styles.plane}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Unfitted>
        <AppText
          allowFontScaling={false}
          numberOfLines={1}
          style={[
            styles.text,
            {
              left: (middle - reach) * scale,
              top: (baseline - size) * scale,
              width: 2 * reach * scale,
              color: colour,
              fontSize: size * scale,
              lineHeight: size * lineShare * scale,
              letterSpacing: spacing * scale,
            },
          ]}
          testID={testID}
        >
          {children}
        </AppText>
      </Unfitted>
    </View>
  );
}

const styles = StyleSheet.create({
  // A picture reads from left to right in every language.
  plane: {
    ...StyleSheet.absoluteFill,
    direction: 'ltr',
  },
  text: {
    position: 'absolute',
    fontWeight: '600',
    textAlign: 'center',
    includeFontPadding: false,
  },
});
