import { ScrollView, StyleSheet } from 'react-native';

import type { PartColours } from '../home/parts';
import { AppText } from './AppText';
import { useFit } from './fit';
import { Pressable } from './Pressable';
import { colours, pageMargin } from './tokens';

/** One choice of the row: its key and its label. */
interface ChoiceOption {
  key: string;
  label: string;
}

interface ChoicesProps {
  options: readonly ChoiceOption[];
  /** The key of the chosen option. */
  chosen: string;
  onChoose: (key: string) => void;
  /** The colours of the part on whose page the row stands. */
  look: PartColours;
  testID?: string;
}

/**
 * A row of rounded choices (C46), of which one is chosen: the chosen one in
 * the part's ink with white text, the others white with a line in the part's
 * colour. The row runs from edge to edge of the screen, and scrolls sideways
 * when it is wider than the screen. Screen readers hear each choice as a
 * button that is selected or not.
 */
export function Choices({ options, chosen, onChoose, look, testID }: ChoicesProps) {
  const fit = useFit();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      style={{ marginHorizontal: -pageMargin * fit }}
      contentContainerStyle={{ paddingHorizontal: pageMargin * fit, gap: 8 * fit }}
      testID={testID}
    >
      {options.map((option) => {
        const selected = option.key === chosen;
        return (
          <Pressable
            key={option.key}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            feel="choice"
            onPress={() => {
              onChoose(option.key);
            }}
            hitSlop={{ top: 4 * fit, bottom: 4 * fit }}
            style={({ pressed }) => [
              styles.choice,
              {
                minHeight: 40 * fit,
                borderRadius: 20 * fit,
                paddingHorizontal: 16 * fit,
                borderColor: selected ? look.ink : look.line,
                backgroundColor: selected ? look.ink : colours.surface,
              },
              pressed && !selected && { backgroundColor: look.tint },
            ]}
            testID={testID === undefined ? undefined : `${testID}-${option.key}`}
          >
            <AppText
              style={[styles.label, { color: selected ? colours.onAccent : colours.text }]}
              numberOfLines={1}
            >
              {option.label}
            </AppText>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  choice: {
    justifyContent: 'center',
    borderWidth: 1.5,
  },
  label: {
    fontSize: 15,
    fontWeight: '600',
  },
});
