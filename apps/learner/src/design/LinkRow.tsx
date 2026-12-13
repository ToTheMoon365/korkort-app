import { Link, type Href } from 'expo-router';
import type { LucideIcon } from 'lucide-react-native';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { Pressable, StyleSheet } from 'react-native';

import { AppText } from './AppText';
import { Icon } from './Icon';
import { colours, minTouchSize, spacing } from './tokens';

interface LinkRowProps {
  href: Href;
  label: string;
  /** An icon before the label. */
  icon?: LucideIcon;
  /** The test ID of the row. Its chevron gets the same ID with `-chevron`. */
  testID: string;
}

/**
 * A row that opens another screen, with a chevron in the reading direction.
 * Its style is fixed, because a Link does not pass the pressed state to a
 * style function of its child, and drops such a function with the row's
 * size. Android shows the press with a ripple.
 */
export function LinkRow({ href, label, icon, testID }: LinkRowProps) {
  return (
    <Link href={href} asChild>
      <Pressable android_ripple={{ color: colours.pressed }} style={styles.row} testID={testID}>
        {icon !== undefined && <Icon icon={icon} />}
        <AppText style={styles.label}>{label}</AppText>
        <Icon icon={ChevronRight} directional testID={`${testID}-chevron`} />
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.m,
    minHeight: minTouchSize,
    minWidth: minTouchSize,
  },
  label: {
    flex: 1,
  },
});
