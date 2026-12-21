import ChevronDown from 'lucide-react-native/icons/chevron-down';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '../design/AppText';
import { Button, grownButton } from '../design/Button';
import { useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import {
  colours,
  lineHeightFor,
  minTouchSize,
  pageMargin,
  partSizes,
  spacing,
} from '../design/tokens';

import { bookColours } from './bookColours';

/** A button that opens when the learner has read to the end of a lesson (SWR-APP-185, D-160). */
interface Gate {
  open: boolean;
  /** How much of the lesson the learner has read, from 0 to 1, which fills the button while it waits. */
  read: number;
  /** Why the button waits, under it and for screen readers. */
  hint: string;
}

interface BookFooterProps {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  /** A quiet line under the button, such as how long the check takes. */
  quiet?: string;
  /** Whether the feedback of a check stands behind the foot, whose colour then shows through. */
  onFeedback?: boolean;
  /** Whether the button waits for the end of a lesson. */
  gate?: Gate;
  testID: string;
}

/**
 * The foot of a page of Boken (book.js): the page's main button where every
 * screen has its button, and under it a quiet line, whose room stays when it
 * is empty, so that the button stands at the same place on every page. A
 * gated button waits, dimmed, until the learner has read to the end of the
 * lesson: it fills in Boken's colour as they read, the line under it says
 * why, and at the end it turns the app's blue in 240 ms, at once with
 * reduced motion (D-160).
 */
export function BookFooter({
  label,
  onPress,
  disabled = false,
  quiet,
  onFeedback = false,
  gate,
  testID,
}: BookFooterProps) {
  const insets = useSafeAreaInsets();
  const fit = useFit();
  const { fontScale } = useWindowDimensions();
  const waiting = gate !== undefined && !gate.open;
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
      {waiting ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={label}
          accessibilityHint={gate.hint}
          accessibilityState={{ disabled: true }}
          disabled
          style={[styles.wait, grownButton(fit)]}
          testID={testID}
        >
          <View
            style={[styles.fill, { width: `${String(Math.round(gate.read * 100))}%` }]}
            testID={`${testID}-read`}
          />
          <AppText variant="label" style={styles.waitLabel}>
            {label}
          </AppText>
        </Pressable>
      ) : gate === undefined ? (
        <Button label={label} onPress={onPress} disabled={disabled} testID={testID} />
      ) : (
        <Animated.View entering={FadeIn.duration(240)}>
          <Button label={label} onPress={onPress} disabled={disabled} testID={testID} />
        </Animated.View>
      )}
      <View style={[styles.quiet, { minHeight: minTouchSize * fit, marginTop: spacing.s * fit }]}>
        {waiting ? (
          <View
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={[styles.hint, { gap: 6 * fit }]}
          >
            <View
              style={[
                styles.hintMark,
                { height: lineHeightFor(partSizes.moment) * fit * fontScale },
              ]}
            >
              <Icon icon={ChevronDown} colour={colours.mutedText} size={18} />
            </View>
            <AppText style={styles.hintText}>{gate.hint}</AppText>
          </View>
        ) : quiet === undefined ? null : (
          <AppText style={styles.quietText}>{quiet}</AppText>
        )}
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
  wait: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    backgroundColor: bookColours.readWait,
  },
  fill: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    start: 0,
    backgroundColor: bookColours.readFill,
  },
  waitLabel: {
    color: bookColours.ink,
    textAlign: 'center',
  },
  hint: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  hintMark: {
    justifyContent: 'center',
  },
  hintText: {
    flexShrink: 1,
    color: colours.mutedText,
    fontSize: partSizes.moment,
  },
});
