import type { LucideIcon } from 'lucide-react-native';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  type PressableProps,
  type ViewStyle,
} from 'react-native';

import { useLanguage } from '../i18n/LanguageProvider';

import { Icon } from './Icon';
import {
  colours,
  controlHeight,
  fontFamily,
  fontSizes,
  lineHeightFor,
  radii,
  spacing,
} from './tokens';

type Variant = 'primary' | 'secondary' | 'quiet' | 'onSign' | 'quietOnSign';

interface ButtonProps extends Omit<PressableProps, 'children' | 'style'> {
  label: string;
  /**
   * The main action of a screen is filled, other actions are outlined, and
   * minor ones, such as sending a new code, are quiet text. The welcome
   * screen, which looks like a road sign, has its own two.
   */
  variant?: Variant;
  /** Shows that the action runs, such as while a code is sent. The button keeps its label and size. */
  busy?: boolean;
  /** An icon before the label. */
  icon?: LucideIcon;
}

/**
 * A button with a text label in the interface language (C03). It is at
 * least 52 dp high, it grows with its label at large text sizes, and it
 * tells screen readers when it is disabled or busy.
 */
export function Button({
  label,
  variant = 'primary',
  disabled = false,
  busy = false,
  icon,
  ...props
}: ButtonProps) {
  const { direction } = useLanguage();
  const inactive = disabled || busy;
  const look = looks[variant];
  const labelColour = disabled ? colours.mutedText : look.label;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: inactive, busy }}
      disabled={inactive}
      style={({ pressed }) => [
        styles.button,
        look.button,
        pressed && look.pressed,
        disabled && styles.disabled,
      ]}
      {...props}
    >
      <View style={styles.content}>
        {busy ? (
          <ActivityIndicator color={labelColour} testID="button-busy" />
        ) : (
          icon !== undefined && <Icon icon={icon} colour={labelColour} />
        )}
        <Text style={[styles.label, { color: labelColour, writingDirection: direction }]}>
          {label}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: controlHeight,
    minWidth: controlHeight,
    justifyContent: 'center',
    borderRadius: radii.control,
    borderCurve: 'continuous',
    paddingHorizontal: spacing.l,
    paddingVertical: spacing.s,
  },
  content: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.s,
  },
  disabled: {
    backgroundColor: colours.divider,
    borderColor: colours.divider,
  },
  label: {
    fontFamily,
    fontSize: fontSizes.body,
    lineHeight: lineHeightFor(fontSizes.body),
    fontWeight: '600',
    textAlign: 'center',
    flexShrink: 1,
  },
});

/** The colours of each variant: its button, its pressed state and its label. */
const looks: Record<Variant, { button: ViewStyle; pressed: ViewStyle; label: string }> = {
  primary: {
    button: { backgroundColor: colours.accent },
    pressed: { backgroundColor: colours.accentPressed },
    label: colours.onAccent,
  },
  secondary: {
    button: { backgroundColor: colours.background, borderWidth: 1.5, borderColor: colours.accent },
    pressed: { backgroundColor: colours.selected },
    label: colours.accent,
  },
  quiet: {
    button: { paddingHorizontal: spacing.m },
    pressed: { backgroundColor: colours.pressed },
    label: colours.accent,
  },
  onSign: {
    button: { backgroundColor: colours.onSign },
    pressed: { backgroundColor: colours.onSignPressed },
    label: colours.sign,
  },
  quietOnSign: {
    button: { paddingHorizontal: spacing.m },
    pressed: { backgroundColor: colours.signPressed },
    label: colours.onSign,
  },
};
