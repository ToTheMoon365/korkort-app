import { Pressable, StyleSheet, Text, type PressableProps } from 'react-native';

import { useLanguage } from '../i18n/LanguageProvider';

import { colours, fontSizes, minTouchSize, radius, spacing } from './tokens';

interface ButtonProps extends Omit<PressableProps, 'children' | 'style'> {
  label: string;
  /** The main action of a screen is filled, other actions are outlined. */
  variant?: 'primary' | 'secondary';
}

/**
 * A button with a text label in the interface language. It is at least
 * 48 dp high, and it tells screen readers when it is disabled.
 */
export function Button({ label, variant = 'primary', disabled = false, ...props }: ButtonProps) {
  const { direction } = useLanguage();
  const primary = variant === 'primary';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        primary ? styles.primary : styles.secondary,
        pressed && (primary ? styles.primaryPressed : styles.secondaryPressed),
        disabled && styles.disabled,
      ]}
      {...props}
    >
      <Text
        style={[
          styles.label,
          { writingDirection: direction },
          primary ? styles.primaryLabel : styles.secondaryLabel,
          disabled && styles.disabledLabel,
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: minTouchSize,
    minWidth: minTouchSize,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius,
    paddingHorizontal: spacing.l,
    paddingVertical: spacing.s,
  },
  primary: {
    backgroundColor: colours.accent,
  },
  primaryPressed: {
    opacity: 0.85,
  },
  secondary: {
    backgroundColor: colours.background,
    borderWidth: 1,
    borderColor: colours.accent,
  },
  secondaryPressed: {
    backgroundColor: colours.selected,
  },
  disabled: {
    backgroundColor: colours.divider,
    borderColor: colours.divider,
  },
  label: {
    fontSize: fontSizes.body,
    fontWeight: '600',
    textAlign: 'center',
  },
  primaryLabel: {
    color: colours.onAccent,
  },
  secondaryLabel: {
    color: colours.accent,
  },
  disabledLabel: {
    color: colours.mutedText,
  },
});
