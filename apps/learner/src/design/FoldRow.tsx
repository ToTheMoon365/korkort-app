import ChevronDown from 'lucide-react-native/icons/chevron-down';
import { Pressable, StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, withTiming } from 'react-native-reanimated';

import { AppText } from './AppText';
import { useFit } from './fit';
import { Icon } from './Icon';
import { colours, minTouchSize } from './tokens';

interface FoldRowProps {
  /** Whether the rest of the list shows. */
  open: boolean;
  /** What a tap opens while the list is folded, such as Visa alla 12 prov. */
  more: string;
  /** What a tap does while the whole list shows: Visa färre. */
  fewer: string;
  onToggle: () => void;
  /** Where the words start in dp at a fit of 1: with the names over them. */
  start?: number;
  testID: string;
}

/**
 * The last row of a list on a white card that folds: the earlier exams of
 * Dina prov (SWR-APP-242) and the rest of the moments behind an exam's
 * mistakes (SWR-APP-253). Its chevron turns as a chapter's does in
 * Teorikunskap.
 */
export function FoldRow({ open, more, fewer, onToggle, start = 0, testID }: FoldRowProps) {
  const fit = useFit();
  const chevron = useAnimatedStyle(() => ({
    transform: [{ rotate: withTiming(open ? '180deg' : '0deg', { duration: 200 }) }],
  }));
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ expanded: open }}
      onPress={onToggle}
      style={({ pressed }) => [
        styles.row,
        {
          minHeight: minTouchSize * fit,
          gap: 4 * fit,
          paddingStart: start * fit,
          borderRadius: 12 * fit,
        },
        pressed && styles.pressed,
      ]}
      testID={testID}
    >
      <AppText style={styles.text}>{open ? fewer : more}</AppText>
      <Animated.View style={chevron}>
        <Icon icon={ChevronDown} colour={colours.accent} size={18} strokeWidth={2.4} />
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  pressed: {
    backgroundColor: colours.pressed,
  },
  text: {
    color: colours.accent,
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '600',
  },
});
