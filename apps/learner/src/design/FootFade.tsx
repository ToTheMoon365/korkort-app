import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { useFit } from './fit';
import { colours } from './tokens';

/** How high the fade is over the phone's own bottom edge, in dp at a fit of 1. */
const over = 36;

/**
 * The end of a page without a button at its foot, such as the settings (S24):
 * what scrolls there fades into the page, and never stands under the phone's
 * own bar.
 */
export function FootFade() {
  const fit = useFit();
  const { bottom } = useSafeAreaInsets();
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.fade, { height: bottom + over * fit }]}
      testID="foot-fade"
    >
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id="foot" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={colours.background} stopOpacity={0} />
            <Stop offset="0.78" stopColor={colours.background} stopOpacity={1} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#foot)" />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  fade: {
    position: 'absolute',
    start: 0,
    end: 0,
    bottom: 0,
  },
});
