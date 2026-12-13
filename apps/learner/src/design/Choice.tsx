import Check from 'lucide-react-native/icons/check';
import { Pressable, StyleSheet } from 'react-native';

import { AppText } from './AppText';
import { Icon } from './Icon';
import { colours, minTouchSize, radius, spacing } from './tokens';

interface ChoiceProps {
  label: string;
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
 * choice never shows by its colour alone (WCAG 1.4.1).
 */
export function Choice({ label, role, checked, onPress, accessibilityLabel, testID }: ChoiceProps) {
  return (
    <Pressable
      accessibilityRole={role}
      accessibilityState={{ checked }}
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [styles.choice, checked && styles.chosen, pressed && styles.pressed]}
      testID={testID}
    >
      <AppText style={styles.label}>{label}</AppText>
      {checked && <Icon icon={Check} colour={colours.accent} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  choice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.s,
    minHeight: minTouchSize,
    paddingHorizontal: spacing.m,
    paddingVertical: spacing.s,
    borderRadius: radius,
    borderWidth: 1,
    borderColor: colours.divider,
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
