import type { LucideIcon } from 'lucide-react-native';
import { StyleSheet } from 'react-native';

import { AppText } from './AppText';
import { useFit } from './fit';
import { Icon } from './Icon';
import { Pressable, type PressableProps } from './Pressable';
import { colours, minTouchSize, radius, spacing } from './tokens';

interface ButtonProps extends Omit<PressableProps, 'children' | 'style'> {
  label: string;
  /**
   * The main action of a screen is filled, and other actions are outlined.
   * A white one stands in the place of the main action while the way on is
   * not the usual one, such as Hoppa över before an exam's question has an
   * answer (S12).
   */
  variant?: 'primary' | 'secondary' | 'white';
  /** An icon before the label, such as the lock of a locked function. */
  icon?: LucideIcon;
  /**
   * Whether it takes half of a row beside another button, as Föregående and
   * Nästa in an exam (S12, D-187). Its label is one line, as with `oneLine`.
   */
  half?: boolean;
  /**
   * Whether a label that is wider than the button gets smaller, and never
   * breaks, such as the name of a test area (D-200).
   */
  oneLine?: boolean;
}

/**
 * A button with a text label in the interface language. It is at least
 * 48 dp high, and it tells screen readers when it is disabled.
 */
export function Button({
  label,
  variant = 'primary',
  icon,
  half = false,
  oneLine = half,
  disabled = false,
  ...props
}: ButtonProps) {
  const fit = useFit();
  const primary = variant === 'primary';
  const colour = disabled ? colours.mutedText : primary ? colours.onAccent : colours.accent;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        grownButton(fit),
        half && [styles.half, { paddingHorizontal: spacing.s * fit }],
        styles[variant],
        pressed && (primary ? styles.primaryPressed : styles.secondaryPressed),
        disabled && (variant === 'white' ? styles.whiteDisabled : styles.disabled),
      ]}
      {...props}
    >
      {icon !== undefined && <Icon icon={icon} colour={colour} />}
      <AppText
        variant="label"
        {...(oneLine ? { numberOfLines: 1, adjustsFontSizeToFit: true } : {})}
        style={[
          styles.label,
          primary ? styles.primaryLabel : styles.secondaryLabel,
          disabled && (variant === 'white' ? styles.whiteDisabledLabel : styles.disabledLabel),
        ]}
      >
        {label}
      </AppText>
    </Pressable>
  );
}

/** The button's size, grown with the screen in a Fit (D-136). The sign-in's MainButton has the same. */
export function grownButton(fit: number) {
  return {
    minHeight: minTouchSize * fit,
    minWidth: minTouchSize * fit,
    gap: spacing.s * fit,
    borderRadius: radius * fit,
    paddingHorizontal: spacing.l * fit,
    paddingVertical: spacing.s * fit,
  };
}

const styles = StyleSheet.create({
  button: {
    minHeight: minTouchSize,
    minWidth: minTouchSize,
    flexDirection: 'row',
    gap: spacing.s,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius,
    paddingHorizontal: spacing.l,
    paddingVertical: spacing.s,
  },
  half: {
    flex: 1,
  },
  primary: {
    backgroundColor: colours.accent,
  },
  primaryPressed: {
    backgroundColor: colours.accentPressed,
  },
  secondary: {
    backgroundColor: colours.background,
    borderWidth: 1,
    borderColor: colours.accent,
  },
  secondaryPressed: {
    backgroundColor: colours.selected,
  },
  white: {
    backgroundColor: colours.surface,
    borderWidth: 1.5,
    borderColor: '#b9cbe0',
  },
  disabled: {
    backgroundColor: colours.divider,
    borderColor: colours.divider,
  },
  // A white button that waits steps back instead of filling in, since it is not the way on.
  whiteDisabled: {
    backgroundColor: 'transparent',
    borderColor: colours.divider,
  },
  label: {
    flexShrink: 1,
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
  whiteDisabledLabel: {
    color: colours.border,
  },
});
