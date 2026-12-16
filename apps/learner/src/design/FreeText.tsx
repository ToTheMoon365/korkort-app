import { StyleSheet, TextInput, View } from 'react-native';

import { AppText } from './AppText';
import { colours, fontFamily, fontSizes, radius, spacing } from './tokens';

interface FreeTextProps {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  maxLength: number;
  /** The count of the characters, such as "12 av 500 tecken", in the interface language. */
  counter: string;
  testID: string;
}

/**
 * A field for the learner's own words (C24 of the UX specification): its
 * label, several lines and the count of the characters against the limit.
 */
export function FreeText({
  label,
  value,
  onChangeText,
  maxLength,
  counter,
  testID,
}: FreeTextProps) {
  return (
    <View style={styles.field}>
      <AppText style={styles.label}>{label}</AppText>
      <TextInput
        accessibilityLabel={label}
        value={value}
        onChangeText={onChangeText}
        maxLength={maxLength}
        multiline
        style={styles.input}
        testID={testID}
      />
      <AppText variant="muted" testID={`${testID}-characters`}>
        {counter}
      </AppText>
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
    minHeight: 96,
    padding: spacing.m,
    borderRadius: radius,
    borderWidth: 1,
    borderColor: colours.border,
    fontFamily,
    fontSize: fontSizes.body,
    color: colours.text,
    textAlignVertical: 'top',
  },
});
