import { Link, type Href } from 'expo-router';
import type { LucideIcon } from 'lucide-react-native';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { StyleSheet } from 'react-native';

import { AppText } from './AppText';
import { Icon } from './Icon';
import { Pressable } from './Pressable';
import { PressGround } from './PressGround';
import { minTouchSize, spacing } from './tokens';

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
 * size. The ground of a press lies inside the row instead.
 */
export function LinkRow({ href, label, icon, testID }: LinkRowProps) {
  return (
    <Link href={href} asChild>
      <Pressable style={styles.row} testID={testID}>
        {({ pressed }) => (
          <>
            <PressGround pressed={pressed} start={-10} end={-10} />
            {icon !== undefined && <Icon icon={icon} />}
            <AppText style={styles.label}>{label}</AppText>
            <Icon icon={ChevronRight} directional testID={`${testID}-chevron`} />
          </>
        )}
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
