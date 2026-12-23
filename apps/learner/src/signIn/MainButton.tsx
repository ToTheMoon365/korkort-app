import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { AppText } from '../design/AppText';
import { grownButton } from '../design/Button';
import { useFit } from '../design/fit';
import { firstHalf, secondHalf } from '../design/pageMotion';
import { Pressable } from '../design/Pressable';
import { colours, minTouchSize, radius, spacing } from '../design/tokens';

/** The time in which the label changes to the busy label and back: the old out, then the new in. */
const swapTime = 160;

/**
 * The main button of a step of the sign-in, filled like every main button.
 * While the app waits for the server, its label changes to the busy label
 * with a spinner, and back. When the sign-in comes in over the welcome tour,
 * it stands where Get started stood: Get started's label fades out in the
 * first half of the way and its own fades in in the second (D-135).
 */
export function MainButton({
  label,
  busyLabel,
  busy,
  onPress,
  handOver,
  leavingLabel,
  spokenLabel,
  testID,
}: {
  label: string;
  busyLabel: string;
  busy: boolean;
  onPress: () => void;
  /** How far the sign-in has come in over the tour, from 0 to 1, when the button stands where Get started stood. */
  handOver?: SharedValue<number>;
  /**
   * The label of the button in whose place this one stands at the start of
   * the way in: it shows while handOver is 0 and fades out in the first half.
   */
  leavingLabel?: string;
  /** What screen readers say when it differs from the label, such as while the leaving label shows (S31). */
  spokenLabel?: string;
  testID?: string;
}) {
  const fit = useFit();
  const waiting = useSharedValue(busy ? 1 : 0);
  useEffect(() => {
    waiting.set(withTiming(busy ? 1 : 0, { duration: swapTime }));
  }, [busy, waiting]);

  const leaving = useAnimatedStyle(() => ({
    opacity: handOver === undefined ? 0 : firstHalf(handOver.get()),
  }));
  const idle = useAnimatedStyle(() => ({
    opacity:
      (leavingLabel === undefined || handOver === undefined ? 1 : secondHalf(handOver.get())) *
      firstHalf(waiting.get()),
  }));
  const waitingStyle = useAnimatedStyle(() => ({ opacity: secondHalf(waiting.get()) }));

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={busy ? busyLabel : (spokenLabel ?? label)}
      accessibilityState={{ busy }}
      onPress={busy ? undefined : onPress}
      style={({ pressed }) => [styles.button, grownButton(fit), pressed && !busy && styles.pressed]}
      testID={testID}
    >
      <View
        style={styles.labels}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <Animated.View style={idle}>
          <AppText variant="label" style={styles.label}>
            {label}
          </AppText>
        </Animated.View>
        <Animated.View style={[styles.over, waitingStyle]}>
          <ActivityIndicator size="small" color={colours.onAccent} />
          <AppText variant="label" style={styles.label}>
            {busyLabel}
          </AppText>
        </Animated.View>
        {leavingLabel === undefined ? null : (
          <Animated.View style={[styles.over, leaving]}>
            <AppText variant="label" style={styles.label}>
              {leavingLabel}
            </AppText>
          </Animated.View>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // As the main button of the design language (Button).
  button: {
    minHeight: minTouchSize,
    minWidth: minTouchSize,
    justifyContent: 'center',
    borderRadius: radius,
    paddingHorizontal: spacing.l,
    paddingVertical: spacing.s,
    backgroundColor: colours.accent,
  },
  pressed: {
    backgroundColor: colours.accentPressed,
  },
  labels: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  over: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.s,
  },
  label: {
    color: colours.onAccent,
    textAlign: 'center',
  },
});
