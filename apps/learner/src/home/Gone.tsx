import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

import { homeGone, sheetGone, wordsGone } from './homeFrame';

/**
 * Lies over a part of Home in the colour of its ground, and hides what stands
 * there as Home gives way to Framsteg (C57, D-200): its words and drawings,
 * or with `sheet` the white of the foot.
 */
export function Gone({
  colour,
  sheet = false,
  style,
}: {
  colour: string;
  sheet?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const shown = useAnimatedStyle(() => {
    const gone = homeGone.get();
    return { opacity: sheet ? sheetGone(gone) : wordsGone(gone) };
  });
  return (
    <Animated.View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, { backgroundColor: colour }, style, shown]}
    />
  );
}
