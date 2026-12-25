import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { useLanguage } from '../i18n/LanguageProvider';

import { useFit } from './fit';
import { colours } from './tokens';

/** The switch in dp at a fit of 1: its size and edge, and its knob when it is on, which is a third smaller when it is off. */
const measures = {
  width: 50,
  height: 30,
  edge: 2,
  knob: 24,
  knobOff: 16 / 24,
  /** The middle of the knob from the start, off and on. */
  off: 15,
  on: 35,
} as const;

/** The knob goes over at once, as the choice does. */
const goes = { duration: 180, easing: Easing.out(Easing.cubic) } as const;

/**
 * The switch at the end of a row that is a choice itself (C65): filled in the
 * accent with a large knob when it is on, and an outline with a small knob when
 * it is off, so that the shape says it too, and not the colour alone. The row
 * is the control, and says its state to screen readers.
 */
export function Switch({ on }: { on: boolean }) {
  const { direction } = useLanguage();
  const fit = useFit();
  const at = useSharedValue(on ? 1 : 0);
  useEffect(() => {
    at.set(withTiming(on ? 1 : 0, goes));
  }, [at, on]);
  const along = (measures.on - measures.off) * fit * (direction === 'rtl' ? -1 : 1);
  const ground = useAnimatedStyle(() => ({ opacity: at.get() }));
  const knob = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(at.get(), [0, 1], [colours.border, colours.onAccent]),
    transform: [
      { translateX: along * at.get() },
      { scale: measures.knobOff + (1 - measures.knobOff) * at.get() },
    ],
  }));
  const size = measures.knob * fit;
  const round = (measures.height / 2) * fit;
  return (
    <View
      style={{ width: measures.width * fit, height: measures.height * fit }}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      testID={on ? 'switch-on' : 'switch-off'}
    >
      <View style={[styles.outline, { borderRadius: round, borderWidth: measures.edge * fit }]} />
      <Animated.View style={[styles.filled, { borderRadius: round }, ground]} />
      <Animated.View
        style={[
          styles.knob,
          {
            start: measures.off * fit - size / 2,
            top: (measures.height * fit - size) / 2,
            width: size,
            height: size,
            borderRadius: size / 2,
          },
          on && styles.raised,
          knob,
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  outline: {
    ...StyleSheet.absoluteFill,
    borderColor: colours.border,
    backgroundColor: colours.surface,
  },
  filled: {
    ...StyleSheet.absoluteFill,
    backgroundColor: colours.accent,
  },
  knob: {
    position: 'absolute',
  },
  raised: {
    boxShadow: '0 1px 3px rgba(15, 27, 44, 0.3)',
  },
});
