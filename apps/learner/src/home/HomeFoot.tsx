import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

import { useFit } from '../design/fit';
import { colours, pageMargin, radius } from '../design/tokens';

import type { Growth } from './growth';

/** How far the shadow of the foot reaches over it, in dp. */
const shadow = 40;

/** The white sheet at the foot of Home, in dp at a fit of 1. */
export function footSheet(fit: number) {
  return [styles.sheet, { borderTopStartRadius: 28 * fit, borderTopEndRadius: 28 * fit }];
}

/**
 * The foot of Home without its words, on a page that grows out of Home and has
 * no foot (C57): it goes down as the page comes, and up again as the page goes
 * back.
 */
export function HomeFoot({ growth }: { growth: Growth }) {
  const fit = useFit();
  const { home, shape } = growth;
  const placed = useAnimatedStyle(() => {
    const foot = home.get()?.foot;
    const at = shape.get();
    return foot === undefined || at === 1
      ? { opacity: 0, height: 0, transform: [{ translateY: 0 }] }
      : {
          opacity: 1,
          height: foot.height,
          transform: [{ translateY: (foot.height + shadow) * at }],
        };
  });
  const button = useAnimatedStyle(() => {
    const frame = home.get()?.foot.button;
    return frame === undefined
      ? { opacity: 0, top: 0, height: 0 }
      : { opacity: 1, top: frame.top, height: frame.height };
  });
  return (
    <Animated.View pointerEvents="none" style={[styles.foot, placed]} testID="home-foot">
      <View style={footSheet(fit)} />
      <Animated.View
        style={[
          styles.button,
          { start: pageMargin * fit, end: pageMargin * fit, borderRadius: radius * fit },
          button,
        ]}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  foot: {
    position: 'absolute',
    start: 0,
    end: 0,
    bottom: 0,
  },
  sheet: {
    ...StyleSheet.absoluteFill,
    backgroundColor: colours.surface,
    boxShadow: '0 -1px 2px rgba(30, 42, 59, 0.05), 0 -10px 30px rgba(30, 42, 59, 0.09)',
  },
  button: {
    position: 'absolute',
    backgroundColor: colours.accent,
  },
});
