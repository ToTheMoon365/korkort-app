import ChevronDown from 'lucide-react-native/icons/chevron-down';
import type { ReactNode } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '../design/AppText';
import { Button, grownButton } from '../design/Button';
import { useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { Pressable, type Feel } from '../design/Pressable';
import { PressGround } from '../design/PressGround';
import {
  colours,
  lineHeightFor,
  minTouchSize,
  pageMargin,
  partSizes,
  spacing,
} from '../design/tokens';

import { MainButton } from '../signIn/MainButton';

import { bookColours } from './bookColours';

/** A button that opens when the learner has read to the end of a lesson (SWR-APP-185, D-160). */
interface Gate {
  open: boolean;
  /** How much of the lesson the learner has read, from 0 to 1, which fills the button while it waits. */
  read: number;
  /** Why the button waits, under it and for screen readers. */
  hint: string;
}

/** The room round the buttons at the foot of a page, with the phone's own bottom edge. */
export function footRoom(bottom: number, fit: number) {
  return {
    paddingHorizontal: pageMargin * fit,
    paddingTop: spacing.s * fit,
    paddingBottom: bottom + spacing.m * fit,
  };
}

/** A quiet way over the button, in the app's blue. */
interface FooterLink {
  label: string;
  onPress: () => void;
  /** Whether it leads out of the app, to a page on the web. */
  out?: boolean;
  testID: string;
}

interface BookFooterProps {
  label: string;
  onPress: () => void;
  /** The haptic of the button, which is `none` for Svara, whose answer has its own. */
  feel?: Feel;
  disabled?: boolean;
  /** Whether the button stands in white, as Hoppa över does until an exam's question has an answer. */
  white?: boolean;
  /** Whether a label that is wider than the button gets smaller, and never breaks. */
  oneLine?: boolean;
  /** What lies over the button for a moment, such as while Framsteg grows out of Home (C57). */
  over?: ReactNode;
  /** What the button says while the app works on what it started, and whether it does now. */
  working?: { label: string; now: boolean };
  /** A quiet line over the button, such as how long the check takes. */
  quiet?: string;
  /** A quiet link over the button, such as Öva vidare at the end of a practice session (D-162). */
  link?: FooterLink;
  /** Whether the feedback of a check stands behind the foot, whose colour then shows through. */
  onFeedback?: boolean;
  /** Whether the button waits for the end of a lesson. */
  gate?: Gate;
  testID: string;
}

/**
 * The foot of a page of Boken (book.js): the page's main button at the bottom
 * of the screen, where Home has Börja, so that the button stands at the same
 * place on every page (the PO, 2026-12-21, D-162), and over it a quiet line
 * when the page has one. A gated button waits, dimmed, until the learner has
 * read to the end of the lesson: it fills in Boken's colour as they read, the
 * line over it says why, and at the end it turns the app's blue in 240 ms, at
 * once with reduced motion (D-160).
 */
export function BookFooter({
  label,
  onPress,
  feel,
  disabled = false,
  white = false,
  oneLine = false,
  over,
  working,
  quiet,
  link,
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
      style={[footRoom(insets.bottom, fit), onFeedback ? null : styles.solid]}
      testID="action-bar"
    >
      {waiting ? (
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={[styles.quiet, styles.hint, { gap: 6 * fit, marginBottom: spacing.s * fit }]}
        >
          <View
            style={[styles.hintMark, { height: lineHeightFor(partSizes.moment) * fit * fontScale }]}
          >
            <Icon icon={ChevronDown} colour={colours.mutedText} size={18} />
          </View>
          <AppText style={styles.hintText}>{gate.hint}</AppText>
        </View>
      ) : link !== undefined ? (
        <View style={[styles.quiet, { marginBottom: spacing.s * fit }]}>
          <QuietLink link={link} />
        </View>
      ) : quiet === undefined ? null : (
        <View style={[styles.quiet, { marginBottom: spacing.s * fit }]}>
          <AppText style={styles.quietText}>{quiet}</AppText>
        </View>
      )}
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
        <View>
          {working === undefined ? (
            <Button
              label={label}
              variant={white ? 'white' : 'primary'}
              oneLine={oneLine}
              feel={feel}
              onPress={onPress}
              disabled={disabled}
              testID={testID}
            />
          ) : (
            <MainButton
              label={label}
              busyLabel={working.label}
              busy={working.now}
              onPress={onPress}
              testID={testID}
            />
          )}
          {over}
        </View>
      ) : (
        <Animated.View entering={FadeIn.duration(240)}>
          <Button label={label} onPress={onPress} disabled={disabled} testID={testID} />
        </Animated.View>
      )}
    </View>
  );
}

/** The foot of a page whose only way on is a quiet one, where the other pages have their main button. */
export function QuietFoot({ link }: { link: FooterLink }) {
  const insets = useSafeAreaInsets();
  const fit = useFit();
  return (
    <View style={[footRoom(insets.bottom, fit), styles.solid]} testID="action-bar">
      <View style={styles.quiet}>
        <QuietLink link={link} />
      </View>
    </View>
  );
}

/** A quiet way over the button, with a touch target of its own. */
function QuietLink({ link }: { link: FooterLink }) {
  const fit = useFit();
  return (
    <Pressable
      accessibilityRole={link.out === true ? 'link' : 'button'}
      onPress={link.onPress}
      style={[
        styles.link,
        {
          minHeight: minTouchSize * fit,
          minWidth: minTouchSize * fit,
          gap: 7 * fit,
          paddingHorizontal: spacing.m * fit,
        },
      ]}
      testID={link.testID}
    >
      {({ pressed }) => (
        <>
          <PressGround pressed={pressed} start={0} end={0} />
          <AppText variant="label" style={styles.linkText}>
            {link.label}
          </AppText>
        </>
      )}
    </Pressable>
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
  link: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  linkText: {
    color: colours.accent,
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
