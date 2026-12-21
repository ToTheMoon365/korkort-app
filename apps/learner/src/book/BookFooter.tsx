import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '../design/AppText';
import { Button } from '../design/Button';
import { useFit } from '../design/fit';
import { colours, minTouchSize, pageMargin, partSizes, spacing } from '../design/tokens';

interface BookFooterProps {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  /** A quiet line under the button, such as how long the check takes. */
  quiet?: string;
  /** Whether the feedback of a check stands behind the foot, whose colour then shows through. */
  onFeedback?: boolean;
  testID: string;
}

/**
 * The foot of a page of Boken (book.js): the page's main button where every
 * screen has its button, and under it a quiet line, whose room stays when it
 * is empty, so that the button stands at the same place on every page.
 */
export function BookFooter({
  label,
  onPress,
  disabled = false,
  quiet,
  onFeedback = false,
  testID,
}: BookFooterProps) {
  const insets = useSafeAreaInsets();
  const fit = useFit();
  return (
    <View
      style={[
        {
          paddingHorizontal: pageMargin * fit,
          paddingTop: spacing.s * fit,
          paddingBottom: insets.bottom + spacing.s * fit,
        },
        onFeedback ? null : styles.solid,
      ]}
      testID="action-bar"
    >
      <Button label={label} onPress={onPress} disabled={disabled} testID={testID} />
      <View style={[styles.quiet, { minHeight: minTouchSize * fit, marginTop: spacing.s * fit }]}>
        {quiet === undefined ? null : <AppText style={styles.quietText}>{quiet}</AppText>}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  solid: {
    backgroundColor: colours.background,
  },
  quiet: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  quietText: {
    color: colours.mutedText,
    fontSize: partSizes.moment,
    textAlign: 'center',
  },
});
