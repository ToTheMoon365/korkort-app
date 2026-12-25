import type { LucideIcon } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { colours } from '../design/tokens';

/**
 * The white pill under the title in the head of the settings (S24) and of the
 * page of a tester (S50), which says where the head leads. The page under the
 * head takes the touches, and tells whether it is pressed.
 */
export function HeadPill({
  icon,
  label,
  pressed,
  testID,
}: {
  icon: LucideIcon;
  label: string;
  pressed: boolean;
  testID: string;
}) {
  const fit = useFit();
  return (
    <View
      style={[
        styles.pill,
        {
          height: 36 * fit,
          borderRadius: 18 * fit,
          gap: 6 * fit,
          paddingStart: 11 * fit,
          paddingEnd: 13 * fit,
        },
        pressed && styles.pressed,
      ]}
      testID={testID}
    >
      <Icon icon={icon} colour={colours.accent} size={16} strokeWidth={2.2} />
      <AppText style={styles.text} numberOfLines={1}>
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colours.surface,
    boxShadow: '0 2px 8px rgba(15, 27, 44, 0.18)',
  },
  pressed: {
    backgroundColor: colours.pressed,
  },
  text: {
    flexShrink: 1,
    color: colours.accent,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
  },
});
