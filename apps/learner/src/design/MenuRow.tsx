import type { LucideIcon } from 'lucide-react-native';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from './AppText';
import { Icon } from './Icon';
import { colours, spacing } from './tokens';

interface MenuRowProps {
  icon: LucideIcon;
  /** The name of the place that the row opens, which is also its accessible name. */
  title: string;
  /** One line on what the learner finds there, which the screen reader gives as a hint. */
  description: string;
  onPress: () => void;
  testID?: string;
}

/**
 * A row of a list of places to go (C22): an icon, a title, a line of
 * description and a chevron in the reading direction. Rows sit in a list
 * with lines between them, not each in a card of its own.
 */
export function MenuRow({ icon, title, description, onPress, testID }: MenuRowProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={description}
      onPress={onPress}
      testID={testID}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <Icon icon={icon} colour={colours.accent} />
      <View style={styles.texts}>
        <AppText style={styles.title}>{title}</AppText>
        <AppText variant="muted">{description}</AppText>
      </View>
      <Icon icon={ChevronRight} colour={colours.mutedText} directional />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.m,
    minHeight: 64,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.s,
    marginHorizontal: -spacing.s,
    borderRadius: 12,
  },
  pressed: {
    backgroundColor: colours.pressed,
  },
  texts: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontWeight: '600',
  },
});
