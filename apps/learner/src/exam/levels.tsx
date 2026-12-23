// The move between a question and the overview, in an exam (S12, S13) and in
// its review (S15), as the welcome tour moves its pages (D-135, D-187). The
// overview lies beside the question, one level deeper, and both pages stand
// ready before the move, so that nothing is built while they move. The move
// runs on the UI thread, from one value that says which level shows. What
// stands at the top stays still: only what it says changes, the old fading
// out before the new fades in.
import { startTransition, useEffect, useState, type ReactNode } from 'react';
import { StyleSheet, useWindowDimensions } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';

import { firstHalf, pageOpacity, pageScale, toPage } from '../design/pageMotion';
import { useLanguage } from '../i18n/LanguageProvider';

/** Where a level stands: how deep it lies, whether it is the one that shows, and the move between the levels. */
export interface LevelPlace {
  move: SharedValue<number>;
  depth: number;
  shown: boolean;
}

/**
 * The move between the levels: the depth of the one that shows, and a value
 * between two depths while they change places. It starts once the level that
 * comes is on the screen with its content. `arrived` runs when the move is
 * over, and must stay the same function.
 */
export function useLevelMove(depth: number, arrived?: () => void): SharedValue<number> {
  const reduceMotion = useReducedMotion();
  const move = useSharedValue(depth);
  useEffect(() => {
    move.set(toPage(depth, reduceMotion, arrived));
  }, [arrived, depth, move, reduceMotion]);
  return move;
}

/** How long after a page came the overview is made ready, in milliseconds: when the page has come in. */
const readyAfter = 600;

/** Whether the overview may be made ready out of sight, which waits until the page itself has come in. */
export function useReadyOverview(): boolean {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => {
      // A tap goes before it.
      startTransition(() => {
        setReady(true);
      });
    }, readyAfter);
    return () => {
      clearTimeout(timer);
    };
  }, []);
  return ready;
}

/** What screen readers and touches skip while another level shows. */
function skipped(shown: boolean) {
  return {
    accessibilityElementsHidden: !shown,
    importantForAccessibility: shown ? ('auto' as const) : ('no-hide-descendants' as const),
  };
}

/**
 * What a level says beside the round button at the top. It stands still, and
 * fades out in the first half of the move or in during the second. With
 * `over`, it lies over the heading of the other level in the same bar.
 */
export function LevelHeading({
  place: { move, depth, shown },
  over = false,
  children,
}: {
  place: LevelPlace;
  over?: boolean;
  children: ReactNode;
}) {
  const style = useAnimatedStyle(() => ({ opacity: firstHalf(Math.abs(move.get() - depth)) }));
  return (
    <Animated.View
      {...skipped(shown)}
      style={[over ? styles.over : styles.heading, !shown && styles.untouched, style]}
    >
      {children}
    </Animated.View>
  );
}

/**
 * The page of a level under the bar. It moves beside the page of the other
 * level and never over it, and fades and shrinks a little on its way, as the
 * pages of the tour. With reduced motion, it only fades, the old one out
 * before the new one in.
 */
export function LevelPage({
  place: { move, depth, shown },
  children,
}: {
  place: LevelPlace;
  children: ReactNode;
}) {
  const { width } = useWindowDimensions();
  const { direction } = useLanguage();
  const reduceMotion = useReducedMotion();
  // A deeper level lies after the one before it in the direction of reading.
  const beside = direction === 'rtl' ? -width : width;
  const style = useAnimatedStyle(() => {
    const far = depth - move.get();
    return reduceMotion
      ? { opacity: firstHalf(Math.abs(far)) }
      : {
          opacity: pageOpacity(far),
          transform: [{ translateX: far * beside }, { scale: pageScale(far) }],
        };
  });
  return (
    <Animated.View {...skipped(shown)} style={[styles.page, !shown && styles.untouched, style]}>
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  heading: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  over: {
    ...StyleSheet.absoluteFill,
    flexDirection: 'row',
    alignItems: 'center',
  },
  page: {
    ...StyleSheet.absoluteFill,
  },
  untouched: {
    pointerEvents: 'none',
  },
});
