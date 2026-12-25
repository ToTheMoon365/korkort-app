import { useEffect, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

/** How long it takes to make room for something, in ms. */
const unfoldTime = 240;

/**
 * What comes in over something that already shows, such as why a purchase
 * stopped: it makes its own room and fades in, so that nothing jumps, and
 * folds back in the same way.
 */
export function Unfold({ open, children }: { open: boolean; children: ReactNode }) {
  const share = useSharedValue(0);
  const height = useSharedValue(0);
  useEffect(() => {
    share.set(withTiming(open ? 1 : 0, { duration: unfoldTime }));
  }, [open, share]);
  const style = useAnimatedStyle(() => ({
    height: share.get() * height.get(),
    opacity: share.get(),
  }));
  return (
    <Animated.View style={[styles.clip, style]}>
      <View
        style={styles.whole}
        onLayout={(event) => {
          height.set(event.nativeEvent.layout.height);
        }}
      >
        {children}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  clip: {
    overflow: 'hidden',
  },
  whole: {
    position: 'absolute',
    start: 0,
    end: 0,
    top: 0,
  },
});
