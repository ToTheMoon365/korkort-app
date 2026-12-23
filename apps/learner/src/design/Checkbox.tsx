import Check from 'lucide-react-native/icons/check';
import { StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { AppText } from './AppText';
import { useFit } from './fit';
import { Pressable } from './Pressable';
import { Problem } from './Problem';
import { colours, minTouchSize, spacing } from './tokens';

/** The box: 24 dp with a 2 dp edge, a little round, and its check 18 dp. */
const boxSize = 24;
const boxRadius = 6;
const checkSize = 18;
/** The time in which the fill fades in or out, in ms. */
const fadeTime = 180;

/** Lines of even length, without a word alone at the end of a line. */
const evenLines = { textBreakStrategy: 'balanced', lineBreakStrategyIOS: 'push-out' } as const;

/**
 * A checkbox with its text beside it, such as the acceptance of the terms: a
 * box that fills with the colour of the main action and a white check when it
 * is checked, so that the state never shows by its colour alone (WCAG 1.4.1).
 * A second sentence can follow the label, on a line of its own and in the
 * muted colour, and the lines of each break evenly. The whole row is the
 * touch target, and what is wrong stands under the text. The fill fades in
 * and out in 180 ms.
 */
export function Checkbox({
  label,
  detail,
  checked,
  onPress,
  problem,
  testID,
}: {
  label: string;
  /** A sentence after the label, in the muted colour. */
  detail?: string;
  checked: boolean;
  onPress: () => void;
  /** What is wrong, in words under the text. */
  problem?: string;
  testID?: string;
}) {
  const fit = useFit();
  const box = { width: boxSize * fit, height: boxSize * fit, borderRadius: boxRadius * fit };
  return (
    <View style={[styles.checkbox, { gap: spacing.s * fit }]}>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked }}
        accessibilityLabel={detail === undefined ? label : `${label} ${detail}`}
        onPress={onPress}
        style={[styles.row, { gap: (spacing.m - spacing.xs) * fit, minHeight: minTouchSize * fit }]}
        testID={testID}
      >
        <View style={[styles.box, box, problem !== undefined && styles.wrong]}>
          <Animated.View
            style={[
              styles.fill,
              {
                borderRadius: boxRadius * fit,
                opacity: checked ? 1 : 0,
                transitionProperty: 'opacity',
                transitionDuration: fadeTime,
              },
            ]}
            testID={testID === undefined ? undefined : `${testID}-check`}
          >
            <Check color={colours.onAccent} size={checkSize * fit} strokeWidth={3} />
          </Animated.View>
        </View>
        <AppText style={styles.text} {...evenLines}>
          {label}
          {detail === undefined ? null : <AppText style={styles.detail}>{`\n${detail}`}</AppText>}
        </AppText>
      </Pressable>
      {problem !== undefined && (
        <View style={{ paddingStart: (boxSize + spacing.m - spacing.xs) * fit }}>
          <Problem text={problem} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  checkbox: {
    gap: spacing.s,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.m - spacing.xs,
    minHeight: minTouchSize,
  },
  box: {
    width: boxSize,
    height: boxSize,
    borderWidth: 2,
    borderRadius: boxRadius,
    borderColor: colours.border,
    backgroundColor: colours.surface,
  },
  wrong: {
    borderColor: colours.incorrect,
  },
  // The fill covers the edge too, so that a checked box is one shape.
  fill: {
    position: 'absolute',
    top: -2,
    left: -2,
    right: -2,
    bottom: -2,
    borderRadius: boxRadius,
    backgroundColor: colours.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    flex: 1,
  },
  detail: {
    color: colours.mutedText,
  },
});
