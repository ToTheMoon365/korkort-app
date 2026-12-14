import CircleAlert from 'lucide-react-native/icons/circle-alert';
import { StyleSheet, View } from 'react-native';

import { AppText } from './AppText';
import { Icon } from './Icon';
import { colours, spacing } from './tokens';

/**
 * What went wrong and how to go on, in words with an icon, never by colour
 * alone (WCAG 1.4.1). The screen reader announces it when it appears.
 */
export function ErrorMessage({ message }: { message: string }) {
  return (
    <View style={styles.message}>
      <Icon icon={CircleAlert} colour={colours.incorrect} />
      <AppText accessibilityLiveRegion="polite" style={styles.text}>
        {message}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  message: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.s,
  },
  text: {
    flex: 1,
    color: colours.incorrect,
  },
});
