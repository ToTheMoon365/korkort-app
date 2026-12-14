import { StyleSheet, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';

import { AppText } from './AppText';
import { colours, spacing } from './tokens';

/** The product name is the same in every language. */
const productName = 'Kortklar';

/** The road, which bends into a check mark: the road to the licence, done. */
const road = 'M11 25.5 L20 34 L37 15';

/**
 * The working mark of the working name Kortklar (D-001, D-128): a road with
 * a yellow centre line that bends into a check mark, on a tile. On the
 * welcome sign the tile is white, elsewhere road blue. It is decoration, so
 * screen readers skip it: the name next to it says what it is.
 */
function BrandMark({ size, onSign }: { size: number; onSign: boolean }) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      testID="brand-mark"
    >
      <Rect width={48} height={48} rx={13} fill={onSign ? colours.onSign : colours.accent} />
      <Path
        d={road}
        stroke={colours.text}
        strokeWidth={9}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      <Path
        d={road}
        stroke={colours.signal}
        strokeWidth={1.8}
        strokeDasharray="3.4 3.4"
        strokeLinejoin="round"
        fill="none"
      />
    </Svg>
  );
}

/**
 * The mark and the name side by side, at the top of the home screen and of
 * the welcome sign. The name is the first heading of the screen.
 */
export function BrandLockup({ onSign = false }: { onSign?: boolean }) {
  return (
    <View style={styles.lockup}>
      <BrandMark size={32} onSign={onSign} />
      <AppText variant="heading" accessibilityRole="header" style={onSign && styles.onSign}>
        {productName}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  lockup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.s,
    flexShrink: 1,
  },
  onSign: {
    color: colours.onSign,
  },
});
