import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { AppText } from './AppText';
import { ErrorMessage } from './ErrorMessage';
import { colours, fontFamily, radii, spacing } from './tokens';

interface CodeFieldProps {
  /** The label above the cells, which is also the accessible name of the field. */
  label: string;
  value: string;
  /** Gets the digits only, at most `length` of them. */
  onChangeText: (code: string) => void;
  length: number;
  /** What is wrong with the code: under the cells, with an icon, and announced. */
  error?: string;
  testID: string;
}

/** The height of a cell, which a digit at 200 % text size still fits. */
const cellHeight = 60;

/**
 * The field for a one-time code (C24): one cell per digit, so that the
 * learner sees how many digits are left. One real text field lies over the
 * cells and takes the typing, a paste and the code that the system offers
 * from the email, so the screen reader meets a single field with its label.
 * The cells read from left to right in every language, like the code in the
 * email.
 */
export function CodeField({ label, value, onChangeText, length, error, testID }: CodeFieldProps) {
  const [focused, setFocused] = useState(false);
  const current = Math.min(value.length, length - 1);
  return (
    <View style={styles.field}>
      <AppText style={styles.label}>{label}</AppText>
      <View style={styles.box}>
        <View
          style={styles.cells}
          accessible={false}
          importantForAccessibility="no-hide-descendants"
        >
          {Array.from({ length }, (_, index) => (
            <View
              key={index}
              style={[
                styles.cell,
                error !== undefined && styles.invalid,
                focused && index === current && styles.current,
              ]}
              testID={`${testID}-cell`}
            >
              <Text style={styles.digit}>{value[index] ?? ''}</Text>
            </View>
          ))}
        </View>
        <TextInput
          accessibilityLabel={label}
          accessibilityHint={error}
          value={value}
          onChangeText={(text) => {
            onChangeText(text.replace(/\D/g, '').slice(0, length));
          }}
          onFocus={() => {
            setFocused(true);
          }}
          onBlur={() => {
            setFocused(false);
          }}
          maxLength={length}
          inputMode="numeric"
          keyboardType="number-pad"
          autoComplete="one-time-code"
          textContentType="oneTimeCode"
          caretHidden
          style={styles.input}
          testID={testID}
        />
      </View>
      {error !== undefined && <ErrorMessage message={error} />}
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
  box: {
    minHeight: cellHeight,
  },
  cells: {
    direction: 'ltr',
    flexDirection: 'row',
    gap: spacing.s,
  },
  cell: {
    flex: 1,
    minHeight: cellHeight,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.control,
    borderCurve: 'continuous',
    borderWidth: 1.5,
    borderColor: colours.border,
    backgroundColor: colours.background,
  },
  current: {
    borderWidth: 2,
    borderColor: colours.accent,
  },
  invalid: {
    borderWidth: 2,
    borderColor: colours.incorrect,
  },
  digit: {
    color: colours.text,
    fontFamily,
    fontSize: 24,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  /** The real field covers the cells, so that a tap anywhere on them focuses it. Its own text is invisible. */
  input: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    start: 0,
    end: 0,
    minHeight: cellHeight,
    color: 'transparent',
    backgroundColor: 'transparent',
    fontSize: 1,
  },
});
