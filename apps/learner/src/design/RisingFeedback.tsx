import { useEffect, useState, type ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { sheetRise } from './Sheet';

interface RisingFeedbackProps {
  children: ReactNode;
  /** Tells the screen how high the feedback is, so that the question can scroll above it. */
  onHeight: (height: number) => void;
  /** Whether it stands in place at once, as in the review of an exam, where its page brings it in. */
  still?: boolean;
  style: StyleProp<ViewStyle>;
  testID: string;
}

/**
 * The feedback after an answer, which rises from the foot on the curve of
 * the app's sheets, and stands still with reduced motion. It shows from the
 * first frame in which its height is known, so that it never jumps.
 */
export function RisingFeedback({
  children,
  onHeight,
  still = false,
  style,
  testID,
}: RisingFeedbackProps) {
  const [height, setHeight] = useState<number | undefined>(undefined);
  const progress = useSharedValue(still ? 1 : 0);
  useEffect(() => {
    if (height !== undefined) {
      progress.set(withTiming(1, { ...sheetRise, reduceMotion: ReduceMotion.System }));
    }
  }, [height, progress]);
  const rising = useAnimatedStyle(() => ({
    opacity: height === undefined && !still ? 0 : 1,
    transform: [{ translateY: (1 - progress.get()) * (height ?? 0) }],
  }));
  return (
    <Animated.View
      onLayout={(event) => {
        const measured = event.nativeEvent.layout.height;
        setHeight((current) => current ?? measured);
        onHeight(measured);
      }}
      style={[style, rising]}
      testID={testID}
    >
      {children}
    </Animated.View>
  );
}
