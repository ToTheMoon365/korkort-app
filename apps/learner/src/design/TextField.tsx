import { useState } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { useLanguage } from '../i18n/LanguageProvider';

import { AppText } from './AppText';
import { ErrorMessage } from './ErrorMessage';
import {
  colours,
  controlHeight,
  fontFamily,
  fontSizes,
  lineHeightFor,
  radii,
  spacing,
} from './tokens';

interface TextFieldProps extends Omit<TextInputProps, 'style' | 'accessibilityLabel'> {
  /** The label above the field, which is also its accessible name. */
  label: string;
  /** Help that stays under the field while it has no error. */
  hint?: string;
  /** What is wrong with the value: under the field, with an icon, and announced. */
  error?: string;
  /**
   * The direction of what the learner types. An email address reads from
   * left to right also in an Arabic interface.
   */
  textDirection?: 'ltr' | 'rtl';
  testID: string;
}

/**
 * A text field with its label above it (C24): never a placeholder instead
 * of a label. It shows the focus with a thicker accent border, and an error
 * in words with an icon, never by colour alone (WCAG 1.4.1).
 */
export function TextField({
  label,
  hint,
  error,
  textDirection,
  testID,
  onFocus,
  onBlur,
  ...input
}: TextFieldProps) {
  const { direction } = useLanguage();
  const [focused, setFocused] = useState(false);
  const writing = textDirection ?? direction;
  return (
    <View style={styles.field}>
      <AppText style={styles.label}>{label}</AppText>
      <TextInput
        accessibilityLabel={label}
        accessibilityHint={error ?? hint}
        placeholderTextColor={colours.mutedText}
        selectionColor={colours.accent}
        onFocus={(event) => {
          setFocused(true);
          onFocus?.(event);
        }}
        onBlur={(event) => {
          setFocused(false);
          onBlur?.(event);
        }}
        style={[
          styles.input,
          focused && styles.focused,
          error !== undefined && styles.invalid,
          { writingDirection: writing, textAlign: writing === 'rtl' ? 'right' : 'left' },
        ]}
        testID={testID}
        {...input}
      />
      {error !== undefined ? (
        <ErrorMessage message={error} />
      ) : (
        hint !== undefined && <AppText variant="muted">{hint}</AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    gap: spacing.s,
  },
  label: {
    fontWeight: '600',
  },
  input: {
    minHeight: controlHeight,
    paddingHorizontal: spacing.m,
    paddingVertical: spacing.sm,
    borderRadius: radii.control,
    borderCurve: 'continuous',
    borderWidth: 1.5,
    borderColor: colours.border,
    backgroundColor: colours.background,
    color: colours.text,
    fontFamily,
    fontSize: fontSizes.body,
    lineHeight: lineHeightFor(fontSizes.body),
  },
  focused: {
    borderWidth: 2,
    borderColor: colours.accent,
  },
  invalid: {
    borderWidth: 2,
    borderColor: colours.incorrect,
  },
});
