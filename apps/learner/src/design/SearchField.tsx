import Search from 'lucide-react-native/icons/search';
import X from 'lucide-react-native/icons/x';
import { Keyboard, StyleSheet, TextInput, View } from 'react-native';

import type { PartColours } from '../home/parts';

import { useFit } from './fit';
import { Icon } from './Icon';
import { Pressable } from './Pressable';
import { colours, fontFamily, minTouchSize } from './tokens';

interface SearchFieldProps {
  value: string;
  onChange: (text: string) => void;
  /** The hint in the empty field, which screen readers hear as its name. */
  placeholder: string;
  /** What screen readers hear for the button that clears the field. */
  clearLabel: string;
  /** The colours of the part whose page the field stands in the bar of, for its edge and its symbol. */
  look?: Pick<PartColours, 'line' | 'ink'>;
  /** Whether the keyboard comes up with the page, as when the page is only a search. */
  autoFocus?: boolean;
  testID?: string;
}

/**
 * A search field (C45): a white pill with a magnifying glass and the hint
 * while it is empty, and a button that clears it once it has text. The
 * keyboard's search key closes the keyboard, because the page narrows its
 * list as the learner writes.
 */
export function SearchField({
  value,
  onChange,
  placeholder,
  clearLabel,
  look,
  autoFocus = false,
  testID,
}: SearchFieldProps) {
  const fit = useFit();
  return (
    <View
      style={[
        styles.field,
        {
          minHeight: 50 * fit,
          borderRadius: 25 * fit,
          paddingStart: 16 * fit,
          paddingEnd: 4 * fit,
          gap: 10 * fit,
        },
        look !== undefined && { borderColor: look.line },
      ]}
    >
      <Icon icon={Search} colour={look?.ink ?? colours.mutedText} size={18} />
      <TextInput
        accessibilityLabel={placeholder}
        placeholder={placeholder}
        placeholderTextColor={colours.mutedText}
        value={value}
        onChangeText={onChange}
        onSubmitEditing={() => {
          Keyboard.dismiss();
        }}
        returnKeyType="search"
        autoFocus={autoFocus}
        autoCorrect={false}
        autoCapitalize="none"
        style={[
          styles.input,
          // The field is 50 dp high with its border, as a target of at least 48 dp.
          { minHeight: Math.max(47 * fit, minTouchSize - 1), fontSize: 16 * fit },
        ]}
        testID={testID}
      />
      {value !== '' && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={clearLabel}
          onPress={() => {
            onChange('');
          }}
          style={({ pressed }) => [
            styles.clear,
            { width: 42 * fit, height: 42 * fit, borderRadius: 21 * fit },
            pressed && styles.pressed,
          ]}
          hitSlop={3 * fit}
          testID={testID === undefined ? undefined : `${testID}-clear`}
        >
          <Icon icon={X} colour={colours.mutedText} size={18} />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#d6cfc3',
    backgroundColor: colours.surface,
  },
  input: {
    flex: 1,
    color: colours.text,
    fontFamily,
    paddingVertical: 0,
  },
  clear: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    backgroundColor: colours.pressed,
  },
});
