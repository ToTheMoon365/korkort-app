import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { useFit } from '../design/fit';

/** How long a dot takes to rise, and as long to come down. */
const rise = 300;
/** How long a dot rests at the bottom before it rises again, while the others rise. */
const rest = 420;
/** How long after the dot before it each dot starts to rise. */
const step = 150;
/** How far a dot rises, in dp before the fit. */
const height = 4;
const dots = [0, 1, 2] as const;

/**
 * Moves a dot from the bottom, 0, to the top, 1, and back for ever, after
 * the dots before it. A worklet at the top, so that the React Compiler
 * leaves it. The dots stay still with reduced motion, so the motion itself
 * may ignore it.
 */
function bounce(index: number): number {
  const timing = (to: number, duration: number) =>
    withTiming(to, {
      duration,
      easing: Easing.inOut(Easing.quad),
      reduceMotion: ReduceMotion.Never,
    });
  return withDelay(
    index * step,
    withRepeat(withSequence(timing(1, rise), timing(0, rise), timing(0, rest)), -1),
  );
}

function Dot({ index, ink, still }: { index: number; ink: string; still: boolean }) {
  const fit = useFit();
  const lift = useSharedValue(0);

  useEffect(() => {
    if (still) return undefined;
    lift.set(bounce(index));
    return () => {
      cancelAnimation(lift);
    };
  }, [index, still, lift]);

  const motion = useAnimatedStyle(() => ({
    opacity: still ? 0.7 : 0.35 + 0.65 * lift.get(),
    transform: [{ translateY: -height * fit * lift.get() }],
  }));
  const size = 8 * fit;
  return (
    <Animated.View
      style={[
        styles.dot,
        { width: size, height: size, borderRadius: size / 2, backgroundColor: ink },
        motion,
      ]}
      testID="coach-typing-dot"
    />
  );
}

/**
 * Three dots that rise in turn while the coach writes, until the first part
 * of its answer arrives (SWR-APP-230), in the ink of the part that opens the
 * coach. With reduced motion they stand still. They are drawn only: the
 * bubble around them says to the screen reader that the coach is answering.
 */
export function TypingDots({ ink }: { ink: string }) {
  const fit = useFit();
  const still = useReducedMotion();
  return (
    <View
      style={[styles.row, { gap: 5 * fit, paddingTop: height * fit }]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      testID="coach-typing-dots"
    >
      {dots.map((index) => (
        <Dot key={index} index={index} ink={ink} still={still} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dot: {
    flexShrink: 0,
  },
});
