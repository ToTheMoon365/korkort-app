// Pages that lie beside each other in a sheet, such as the signs of a group
// (S47) and the terms of the guarantee beside what the learner buys (S28).
import type { ReactNode } from 'react';
import { StyleSheet, useWindowDimensions } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  type SharedValue,
} from 'react-native-reanimated';

import { useLanguage } from '../i18n/LanguageProvider';

import { firstHalf, pageOpacity, pageScale } from './pageMotion';

/** What screen readers skip while something else shows. */
export function skipped(shown: boolean) {
  return {
    accessibilityElementsHidden: !shown,
    importantForAccessibility: shown ? ('auto' as const) : ('no-hide-descendants' as const),
  };
}

/**
 * One of the pages that lie beside each other, as `move` goes from one to the
 * next. It moves beside the other and never over it, and fades and shrinks a
 * little on its way (D-135). With reduced motion, it only fades.
 */
export function Aside({
  move,
  at,
  shown,
  inFlow = false,
  children,
}: {
  move: SharedValue<number>;
  /** The place of the page, counted from 0. */
  at: number;
  shown: boolean;
  /** Whether the page gives the sheet its height, and does not only fill it. */
  inFlow?: boolean;
  children: ReactNode;
}) {
  const { width } = useWindowDimensions();
  const { direction } = useLanguage();
  const reduceMotion = useReducedMotion();
  const beside = direction === 'rtl' ? -width : width;
  const style = useAnimatedStyle(() => {
    const far = at - move.get();
    return reduceMotion
      ? { opacity: firstHalf(Math.abs(far)) }
      : {
          opacity: pageOpacity(far),
          transform: [{ translateX: far * beside }, { scale: pageScale(far) }],
        };
  });
  return (
    <Animated.View
      {...skipped(shown)}
      style={[inFlow ? styles.flow : styles.page, !shown && styles.untouched, style]}
    >
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  page: {
    ...StyleSheet.absoluteFill,
  },
  // A page that is taller than the screen scrolls in the height that is left.
  flow: {
    flexShrink: 1,
  },
  untouched: {
    pointerEvents: 'none',
  },
});
