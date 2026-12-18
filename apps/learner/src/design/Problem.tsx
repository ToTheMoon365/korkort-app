import type { LucideIcon } from 'lucide-react-native';
import CircleX from 'lucide-react-native/icons/circle-x';
import { StyleSheet, View } from 'react-native';

import { AppText } from './AppText';
import { useFit } from './fit';
import { Icon } from './Icon';
import { colours, fontSizes, spacing } from './tokens';

/** The size of the icon of a problem, which stands on the first line of its text. */
const problemIcon = 16;

/**
 * What went wrong, in words, with an icon in the colour of a wrong answer, so
 * that the colour is never the only sign (WCAG 1.4.1): under a field, or
 * above the button of a screen when the server answered. Screen readers
 * announce it when it shows.
 */
export function Problem({
  text,
  icon = CircleX,
  testID,
}: {
  text: string;
  /** A cross by default; a symbol of the cause where one fits, such as a lost connection. */
  icon?: LucideIcon;
  testID?: string;
}) {
  const fit = useFit();
  return (
    <View style={[styles.problem, { gap: spacing.s * fit }]} testID={testID}>
      <View style={{ marginTop: (spacing.xs / 2) * fit }}>
        <Icon icon={icon} size={problemIcon} colour={colours.incorrect} />
      </View>
      <AppText
        accessibilityLiveRegion="polite"
        // Even lines, so that no word stands alone on the last one.
        textBreakStrategy="balanced"
        lineBreakStrategyIOS="push-out"
        style={styles.text}
      >
        {text}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  problem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.s,
  },
  text: {
    flex: 1,
    fontSize: fontSizes.small,
    color: colours.incorrect,
  },
});
