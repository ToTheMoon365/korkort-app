import type { LucideIcon } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { AppText } from './AppText';
import { useFit } from './fit';
import { Icon } from './Icon';

/** The ground of a note, and what stands on it: the blue of Home's head and its ink. */
const look = { ground: '#dfeaf7', ink: '#1b3a60' } as const;

/**
 * A note in a sheet: one row in the app's blue with an icon, such as why a
 * purchase stopped (S28) or how many answers wait as the learner signs out
 * (S24). Screen readers say it as it comes.
 */
export function SheetNote({
  icon,
  text,
  top = 12,
  testID,
}: {
  icon: LucideIcon;
  text: string;
  /** How far it stands under what is over it, in dp at a fit of 1. */
  top?: number;
  testID: string;
}) {
  const fit = useFit();
  return (
    <View
      style={[
        styles.note,
        {
          marginTop: top * fit,
          gap: 10 * fit,
          borderRadius: 14 * fit,
          paddingHorizontal: 14 * fit,
          paddingVertical: 11 * fit,
        },
      ]}
      testID={testID}
    >
      <Icon icon={icon} size={18} colour={look.ink} strokeWidth={2.2} />
      <AppText accessibilityLiveRegion="polite" style={styles.text}>
        {text}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  note: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: look.ground,
  },
  text: {
    flex: 1,
    color: look.ink,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '600',
  },
});
