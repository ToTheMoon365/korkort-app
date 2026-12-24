import { StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { useFit } from '../design/fit';
import { colours, radius } from '../design/tokens';

import { wordCover } from './wayMotion';

/**
 * Covers a word that changes in place as the road opens (S49), in the colour
 * of its ground, so that the old one is gone before the new one comes: the
 * title of a white card, or the word of the main button.
 */
export function WordCover({
  opening,
  kind,
}: {
  opening: SharedValue<number>;
  kind: 'title' | 'button';
}) {
  const fit = useFit();
  const covers = useAnimatedStyle(() => ({ opacity: wordCover(opening.get()) }));
  return (
    <Animated.View
      style={[
        styles.cover,
        kind === 'title'
          ? { top: 2 * fit, start: 12 * fit, end: 12 * fit, height: 48 * fit }
          : [styles.button, { borderRadius: radius * fit }],
        covers,
      ]}
      pointerEvents="none"
    />
  );
}

const styles = StyleSheet.create({
  cover: {
    position: 'absolute',
    backgroundColor: colours.surface,
  },
  button: {
    top: 0,
    bottom: 0,
    start: 0,
    end: 0,
    backgroundColor: colours.accent,
  },
});
