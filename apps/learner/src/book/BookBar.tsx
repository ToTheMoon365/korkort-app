import { useRouter } from 'expo-router';
import ArrowLeft from 'lucide-react-native/icons/arrow-left';
import X from 'lucide-react-native/icons/x';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { Pressable } from '../design/Pressable';
import { colours, fontSizes, minTouchSize, spacing } from '../design/tokens';
import { roundSize, roundTop } from '../signIn/stepLayout';

import { bookColours } from './bookColours';

interface BookBarProps {
  /** Back on a page of Boken, and close on a check, which goes back to where it started. */
  kind: 'back' | 'close';
  /** What the button does: back, unless the page says otherwise. */
  onPress?: () => void;
  /** Whether the page has scrolled under the bar, which then gets a line under it. */
  scrolled: boolean;
  /** What screen readers call the button, when it is not back or close, such as Avsluta in a practice session. */
  label?: string;
  /** What stands beside the button: the tag of Boken, or the progress of a check. */
  children?: ReactNode;
  /** Light on the milk white of the app, and dark over a picture on black, such as the picture in full screen (S09). */
  tone?: 'light' | 'dark';
  /** Whether the bar of the page under it shows through, while the two change places (S15). */
  clear?: boolean;
}

/**
 * The top of a page of Boken (book.js): the round button at the start edge
 * under the status bar, and beside it the tag of Boken or the progress of a
 * check. The page scrolls under it, and a line under it shows when it has.
 */
export function BookBar({
  kind,
  onPress,
  scrolled,
  label,
  children,
  tone = 'light',
  clear = false,
}: BookBarProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const fit = useFit();
  const round = roundSize * fit;

  function back() {
    if (router.canGoBack()) router.back();
    else router.replace('/book');
  }

  return (
    <View
      style={[
        styles.bar,
        {
          paddingTop: insets.top + (roundTop - (minTouchSize - roundSize) / 2) * fit,
          paddingStart: (spacing.m - spacing.xs) * fit,
          paddingEnd: spacing.l * fit,
          paddingBottom: spacing.xs * fit,
          gap: spacing.s * fit,
        },
        (clear || tone === 'dark') && styles.clear,
        scrolled && styles.scrolled,
      ]}
      testID="book-bar"
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label ?? (kind === 'back' ? t('common.back') : t('book.close'))}
        onPress={onPress ?? back}
        style={[styles.target, { width: minTouchSize * fit, height: minTouchSize * fit }]}
        testID={kind === 'back' ? 'back-button' : 'close-button'}
      >
        {({ pressed }) => (
          <View
            style={[
              styles.round,
              { width: round, height: round, borderRadius: round / 2 },
              tone === 'dark' && styles.darkRound,
              pressed && (tone === 'dark' ? styles.darkPressed : styles.pressed),
            ]}
          >
            <Icon
              icon={kind === 'back' ? ArrowLeft : X}
              directional={kind === 'back'}
              colour={tone === 'dark' ? colours.surface : colours.text}
            />
          </View>
        )}
      </Pressable>
      {children}
    </View>
  );
}

/** The tag of Boken beside the back button, which names the part that the page belongs to. */
export function BookTag() {
  const { t } = useTranslation();
  return <PartTag label={t('book.title')} pill={bookColours.pill} ink={bookColours.ink} />;
}

/**
 * The tag of a part beside the back button, in the part's colours, which
 * names the part that the page belongs to, or a short fact of the page, such
 * as the tally of a practice session.
 */
export function PartTag({
  label,
  pill,
  ink,
  testID,
}: {
  label: string;
  pill: string;
  ink: string;
  testID?: string;
}) {
  const fit = useFit();
  return (
    <View
      style={[
        styles.tag,
        {
          height: 28 * fit,
          borderRadius: 14 * fit,
          paddingHorizontal: 12 * fit,
          backgroundColor: pill,
        },
      ]}
      testID={testID}
    >
      <AppText style={[styles.tagText, { color: ink }]}>{label}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colours.background,
  },
  clear: {
    backgroundColor: 'transparent',
  },
  scrolled: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colours.divider,
  },
  target: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  round: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colours.surface,
  },
  pressed: {
    backgroundColor: colours.pressed,
  },
  darkRound: {
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
  },
  darkPressed: {
    backgroundColor: 'rgba(255, 255, 255, 0.24)',
  },
  tag: {
    justifyContent: 'center',
  },
  tagText: {
    fontSize: fontSizes.small,
    fontWeight: '600',
  },
});
