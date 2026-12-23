import Check from 'lucide-react-native/icons/check';
import { StyleSheet, View } from 'react-native';

import { AppText } from './AppText';
import { useFit } from './fit';
import { Icon } from './Icon';
import { Pressable } from './Pressable';
import { colours, minTouchSize, radius, spacing } from './tokens';

interface ChoiceProps {
  label: string;
  /** A line under the label that says what the option means, in the muted text. */
  detail?: string;
  /** A radio button chooses one option of its group, and a checkbox any number of them. */
  role: 'radio' | 'checkbox';
  checked: boolean;
  onPress: () => void;
  /** What a screen reader says instead of the label, when the label alone is unclear. */
  accessibilityLabel?: string;
  testID?: string;
}

/**
 * An option of a choice group (C23 of the UX specification): a row at least
 * 48 dp high with its label, and a check mark when it is chosen, so that the
 * choice never shows by its colour alone (WCAG 1.4.1). It stands white on
 * the background, as the design language's options do. An option with a
 * detail has a little more room above and below its two lines, as
 * new-learner-flow-v2.png draws it. Inside a Fit, it grows with the screen.
 */
export function Choice({
  label,
  detail,
  role,
  checked,
  onPress,
  accessibilityLabel,
  testID,
}: ChoiceProps) {
  const fit = useFit();
  const twoLines = detail !== undefined && detail !== '';
  return (
    <Pressable
      accessibilityRole={role}
      accessibilityState={{ checked }}
      accessibilityLabel={accessibilityLabel ?? (twoLines ? `${label}, ${detail}` : undefined)}
      onPress={onPress}
      style={({ pressed }) => [
        styles.choice,
        {
          gap: spacing.s * fit,
          minHeight: minTouchSize * fit,
          paddingHorizontal: spacing.m * fit,
          paddingVertical: (twoLines ? spacing.s + spacing.xs : spacing.s) * fit,
          borderRadius: radius * fit,
        },
        checked && styles.chosen,
        pressed && styles.pressed,
      ]}
      testID={testID}
    >
      {twoLines ? (
        <View style={styles.label}>
          <AppText variant="label">{label}</AppText>
          <AppText variant="muted">{detail}</AppText>
        </View>
      ) : (
        <AppText style={styles.label}>{label}</AppText>
      )}
      {checked && <Icon icon={Check} colour={colours.accent} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  choice: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colours.border,
    backgroundColor: colours.surface,
  },
  chosen: {
    borderColor: colours.accent,
    backgroundColor: colours.selected,
  },
  pressed: {
    backgroundColor: colours.pressed,
  },
  label: {
    flex: 1,
  },
});
