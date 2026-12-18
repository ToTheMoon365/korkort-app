import { useState, type ComponentRef, type Ref } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { useLanguage } from '../i18n/LanguageProvider';

import { AppText } from './AppText';
import { useFit } from './fit';
import { Problem } from './Problem';
import { colours, fontFamily, fontSizes, radius, spacing } from './tokens';

interface TextFieldProps extends Omit<TextInputProps, 'style' | 'accessibilityLabel'> {
  /** The label above the field, which is also its name for screen readers. */
  label: string;
  /** What is wrong with the value, in words under the field. */
  problem?: string;
  /** The field itself, so that a screen can give it the focus. */
  ref?: Ref<ComponentRef<typeof TextInput>>;
}

/** The height of a field: a line of text with room around it, above the least height of a touch target. */
export const fieldHeight = 52;

/**
 * A text field (C24 of the UX specification): its label above it, never only
 * a hint inside it, and what is wrong under it. The edge turns the colour of
 * the main action while the learner writes, and the colour of a wrong answer
 * when the value is wrong. It is 52 dp high and grows with the text size.
 */
export function TextField({ label, problem, onFocus, onBlur, ...props }: TextFieldProps) {
  const { direction } = useLanguage();
  const fit = useFit();
  const [focused, setFocused] = useState(false);
  // The edge is 2 dp while the learner writes or the value is wrong, 1 dp
  // otherwise, and the text stays where it stood.
  const thick = focused || problem !== undefined;
  return (
    <View style={[styles.field, { gap: spacing.s * fit }]}>
      <AppText variant="label">{label}</AppText>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colours.mutedText}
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
          {
            minHeight: fieldHeight * fit,
            paddingHorizontal: spacing.m * fit - (thick ? 1 : 0),
            borderRadius: radius * fit,
            fontSize: fontSizes.body * fit,
            writingDirection: direction,
            textAlign: direction === 'rtl' ? 'right' : 'left',
          },
          focused && styles.focused,
          problem !== undefined && styles.wrong,
        ]}
        {...props}
      />
      {problem !== undefined && <Problem text={problem} />}
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    gap: spacing.s,
  },
  input: {
    minHeight: fieldHeight,
    paddingHorizontal: spacing.m,
    paddingVertical: 0,
    borderRadius: radius,
    borderWidth: 1,
    borderColor: colours.border,
    backgroundColor: colours.surface,
    fontFamily,
    fontSize: fontSizes.body,
    color: colours.text,
  },
  focused: {
    borderWidth: 2,
    borderColor: colours.accent,
  },
  wrong: {
    borderWidth: 2,
    borderColor: colours.incorrect,
  },
});
