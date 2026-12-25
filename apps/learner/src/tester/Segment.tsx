import Check from 'lucide-react-native/icons/check';
import { StyleSheet, View } from 'react-native';

import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { Pressable } from '../design/Pressable';
import { colours } from '../design/tokens';

interface SegmentOption<Value> {
  value: Value;
  label: string;
  /** A second line, such as the price of an access period. */
  line?: string;
  testID: string;
}

/** The side of the check beside the chosen name, and how far it stands from it, in dp at a fit of 1. */
const check = { size: 18, apart: 6 } as const;

/** One choice of two or three that stand side by side. As it changes, only the colours do, and the check beside the name. */
export function Segment<Value>({
  label,
  options,
  chosen,
  onChoose,
}: {
  /** What screen readers hear that the choice is about. */
  label: string;
  options: readonly SegmentOption<Value>[];
  chosen: Value;
  onChoose: (value: Value) => void;
}) {
  const fit = useFit();
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      style={[styles.row, { gap: 8 * fit }]}
    >
      {options.map(({ value, label: name, line, testID }) => {
        const on = value === chosen;
        return (
          <Pressable
            key={testID}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            accessibilityLabel={line === undefined ? name : `${name}, ${line}`}
            onPress={() => {
              onChoose(value);
            }}
            style={({ pressed }) => [
              styles.option,
              {
                minHeight: (line === undefined ? 48 : 60) * fit,
                borderRadius: 14 * fit,
              },
              on && styles.on,
              pressed && !on && styles.pressed,
            ]}
            testID={testID}
          >
            <View>
              <AppText style={[styles.name, line !== undefined && styles.small, on && styles.ink]}>
                {name}
              </AppText>
              {on && line === undefined ? (
                <View
                  style={[styles.check, { left: -(check.size + check.apart) * fit }]}
                  testID={`${testID}-chosen`}
                >
                  <Icon icon={Check} colour={colours.accent} size={check.size} strokeWidth={2.6} />
                </View>
              ) : null}
            </View>
            {line === undefined ? null : (
              <AppText style={[styles.line, on && styles.ink]}>{line}</AppText>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
  },
  option: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#ddd6ca',
    backgroundColor: colours.surface,
  },
  on: {
    borderColor: colours.accent,
    backgroundColor: colours.selected,
  },
  pressed: {
    backgroundColor: colours.pressed,
  },
  name: {
    fontWeight: '600',
  },
  small: {
    fontSize: 15,
    lineHeight: 20,
  },
  ink: {
    color: colours.accent,
  },
  line: {
    color: colours.mutedText,
    fontSize: 14,
    lineHeight: 20,
  },
  check: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    justifyContent: 'center',
  },
});
