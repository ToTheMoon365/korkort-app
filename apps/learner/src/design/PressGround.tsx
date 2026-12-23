import { StyleSheet, View } from 'react-native';

import { useFit } from './fit';
import { colours } from './tokens';

interface PressGroundProps {
  /** Whether the learner presses the row or the link that the ground lies in. */
  pressed: boolean;
  /**
   * How far the ground keeps from the sides of its row, in dp at a fit of 1.
   * A negative number lets it reach past the row's words.
   */
  start: number;
  end: number;
  /** How far it keeps from the top and the bottom of its row, in dp at a fit of 1. */
  top?: number;
  bottom?: number;
  /** Its corners, in dp at a fit of 1: those of a card of 24 dp, 8 dp in from its sides. */
  radius?: number;
  /** Whether the row stands on a ground with a colour of its own, such as the green of a right answer. */
  onTint?: boolean;
}

/**
 * The ground of a press on a row or a link, which has no shape of its own
 * (C49, D-186): a soft rounded box behind its words, inside the card that it
 * stands on, so that no square corner sticks out past the card's round ones.
 * It is the first child of its Pressable and lies under the content, which
 * stands still. A control with a shape, such as a button, a pill or a card of
 * its own, changes its fill instead.
 */
export function PressGround({
  pressed,
  start,
  end,
  top = 0,
  bottom = 0,
  radius = 16,
  onTint = false,
}: PressGroundProps) {
  const fit = useFit();
  if (!pressed) return null;
  return (
    <View
      style={[
        styles.ground,
        {
          start: start * fit,
          end: end * fit,
          top: top * fit,
          bottom: bottom * fit,
          borderRadius: radius * fit,
          backgroundColor: onTint ? colours.pressGroundOnTint : colours.pressGround,
        },
      ]}
    />
  );
}

const styles = StyleSheet.create({
  ground: {
    position: 'absolute',
    pointerEvents: 'none',
  },
});
