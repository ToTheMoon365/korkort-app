import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type AccessibilityRole } from 'react-native';

import { useFit } from './fit';
import { selectionHaptic } from './haptics';
import { colours, minTouchSize } from './tokens';

/** The size of a round tool at the top of a question, in dp at a fit of 1. */
const toolSize = 40;

interface RoundToolProps {
  label: string;
  /** The language of the label, when it is a language's own name. */
  labelLanguage?: string;
  hint?: string;
  role?: AccessibilityRole;
  /** Whether a toggle is on, such as a saved question. */
  checked?: boolean;
  /** The colour that fills the round, such as a part's ink while a question is saved. */
  fill?: string;
  /** The haptic of a press: a light tick, unless the page has its own, as an exam has. */
  haptic?: () => void;
  onPress: () => void;
  testID: string;
  children: ReactNode;
}

/**
 * A round tool at the top of a question (practice.css, D-175): white on the
 * milk white with a soft shadow, 40 dp round with a touch target of 48 dp,
 * such as the button of the other language, Spara and Lyssna.
 */
export function RoundTool({
  label,
  labelLanguage,
  hint,
  role = 'button',
  checked,
  fill,
  haptic = selectionHaptic,
  onPress,
  testID,
  children,
}: RoundToolProps) {
  const fit = useFit();
  const size = toolSize * fit;
  const slop = Math.max(0, (minTouchSize - toolSize) / 2) * fit;
  return (
    <Pressable
      accessibilityRole={role}
      accessibilityLabel={label}
      accessibilityLanguage={labelLanguage}
      accessibilityHint={hint}
      accessibilityState={checked === undefined ? undefined : { checked }}
      hitSlop={slop}
      onPress={() => {
        haptic();
        onPress();
      }}
      style={{ width: size, height: size }}
      testID={testID}
    >
      {({ pressed }) => (
        <View
          style={[
            styles.round,
            { borderRadius: size / 2 },
            fill !== undefined && { backgroundColor: fill },
            pressed && styles.pressed,
          ]}
        >
          {children}
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  round: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colours.surface,
    boxShadow: '0 1px 2px rgba(30, 42, 59, 0.06), 0 4px 12px rgba(30, 42, 59, 0.06)',
  },
  pressed: {
    backgroundColor: colours.pressed,
  },
});
