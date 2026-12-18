import ArrowLeft from 'lucide-react-native/icons/arrow-left';
import ServerOff from 'lucide-react-native/icons/server-off';
import Timer from 'lucide-react-native/icons/timer';
import WifiOff from 'lucide-react-native/icons/wifi-off';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Keyboard,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import Animated, {
  // The keyboard's height on the UI thread, frame by frame, on both
  // platforms and in Expo Go. Reanimated marks it as deprecated in favour of
  // react-native-keyboard-controller, a new dependency whose provider at the
  // root of the app would change the keyboard on every screen.
  useAnimatedKeyboard,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '../design/AppText';
import { Checkbox } from '../design/Checkbox';
import { useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { pageOpacity, pageScale, secondHalf } from '../design/pageMotion';
import { Problem } from '../design/Problem';
import { raisedWaveBottom, raisedWaveEdge, RaisedWave } from '../design/RaisedWave';
import { TextField } from '../design/TextField';
import { TextLink } from '../design/TextLink';
import { colours, minTouchSize, pageMargin, radius, spacing } from '../design/tokens';
import { useLanguage } from '../i18n/LanguageProvider';

import { MainButton } from './MainButton';
import { SentMail, sentMailRatio } from './SentMail';

/** Why no code was sent, which shows above the button: the server's answer, or no server in this build. */
export type CodeRefusal = 'offline' | 'tooManyCodes' | 'unavailable';

/** The space between the lowest point of the wave and the title. */
const belowWave = spacing.xl + spacing.xs;
/**
 * How much lower the title and the form stand on a tall screen, by the
 * screen's height: nothing on a short screen, where the form needs the room,
 * and up to 24 dp on a tall one. The picture beside the title stays where it
 * stands.
 */
const titleDrops = { short: 760, tall: 900, most: spacing.l } as const;

/** How much lower the title and the form stand on a screen of a height. */
function titleDropFor(height: number): number {
  const share = Math.min(
    1,
    Math.max(0, (height - titleDrops.short) / (titleDrops.tall - titleDrops.short)),
  );
  return titleDrops.most * share;
}

/**
 * The space above the field, the acceptance and the links, by the screen's
 * height: 20 dp on a short screen, so that the form fits above the button
 * without scrolling, and 28 dp from a screen as tall as the drawings.
 */
const groupGaps = {
  short: 720,
  tall: 852,
  least: spacing.m + spacing.xs,
  most: spacing.l + spacing.xs,
} as const;

/** The space above each group of the form on a screen of a height. */
function groupGapFor(height: number): number {
  const share = Math.min(
    1,
    Math.max(0, (height - groupGaps.short) / (groupGaps.tall - groupGaps.short)),
  );
  return groupGaps.least + (groupGaps.most - groupGaps.least) * share;
}
/** The round back button on the wave: 40 dp, in a target of 48, 10 dp below the status bar. */
const roundSize = 40;
const roundTop = 6;
/** How far above the keyboard the button rides. */
const ride = spacing.m - spacing.xs;
/** The keyboard height over which the row under the button fades out. */
const quietFade = 120;
/** How far the row under the button rises as it comes. */
const quietRise = spacing.s;
/** From this far on the way in, the sign-in hides the tour: the tour's page has faded out by then. */
const solidFrom = 0.85;
/**
 * The width of the picture of a sent email beside the title, by the screen's
 * height: small on a short screen and larger on a tall one.
 */
const mailSizes = { short: 720, tall: 1000, least: 84, most: 124 } as const;
/** The least width of the picture, where the wave leaves it less room: below it, the picture does not show. */
const leastMail = 64;
/** The space between the title and the picture, and between the picture and the wave above it. */
const besideTitle = spacing.m;
const belowWaveEdge = spacing.s;

/** The width of the picture of a sent email on a screen of a height. */
function mailWidthFor(height: number): number {
  const share = Math.min(
    1,
    Math.max(0, (height - mailSizes.short) / (mailSizes.tall - mailSizes.short)),
  );
  return mailSizes.least + (mailSizes.most - mailSizes.least) * share;
}

/** The line breaks of the title and the explanation: lines of even length, without a word alone on the last. */
const evenLines = { textBreakStrategy: 'balanced', lineBreakStrategyIOS: 'push-out' } as const;

/** The keyboard's options in an app that draws under the system bars on Android. */
const edgeToEdge = { isStatusBarTranslucentAndroid: true, isNavigationBarTranslucentAndroid: true };

/**
 * S02, the first step of the sign-in: the email address and the acceptance of
 * the terms (SWR-APP-081, SWR-APP-082), drawn in sign-in-flow.png. It keeps the
 * welcome tour's wave at the tour's place, with a round back button on it,
 * and its button stands where the tour's Get started stands, with the way to
 * try for free where the tour's dots stand (SWR-APP-153).
 *
 * The button always works. A tap with a wrong address or without the
 * acceptance says in words at each what is missing and sends nothing. While
 * the keyboard is open, the button rides on it, and the content moves up so
 * that the field, the acceptance and the links show above the button, as far
 * as the field stays in view.
 *
 * On a large phone, everything grows with the screen (D-136). Beside the
 * title, at the end edge, a still picture of a sent email stands under the
 * wave, where the texts that say what is missing never move it. It shows only
 * where it fits beside the title and under the wave, and it fades out while
 * the keyboard is open.
 *
 * Over the welcome tour, the step comes in as the tour's next page (D-135):
 * its content moves in from the end edge and grows as it fades in, while the
 * wave stands still, the back button and the row under the button fade in in
 * the second half, and the button stays or fades in. Until the tour's page
 * has faded out, the step draws neither its background nor its wave, so that
 * the tour's wave shows through. With reduced motion, the content only fades.
 */
export function EmailStep({
  email,
  onEmail,
  accepted,
  onAccept,
  wrongEmail,
  missingAcceptance,
  refusal,
  busy,
  onSend,
  onBack,
  onTryFree,
  handOver,
  fromLastPage = false,
}: {
  email: string;
  onEmail: (email: string) => void;
  accepted: boolean;
  onAccept: () => void;
  wrongEmail: boolean;
  missingAcceptance: boolean;
  refusal: CodeRefusal | undefined;
  busy: boolean;
  onSend: () => void;
  onBack: () => void;
  /** Leads to the free tier; absent when the package has none. */
  onTryFree: (() => void) | undefined;
  /** How far the step has come in over the welcome tour, from 0 to 1; absent on a screen of its own. */
  handOver?: SharedValue<number>;
  /** Whether the step came from the tour's last page, where Get started stands in the button's place. */
  fromLastPage?: boolean;
}) {
  const { t } = useTranslation();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { direction } = useLanguage();
  const fit = useFit();
  const motion = !useReducedMotion();
  // The app draws under the status bar and the navigation bar (edge to edge),
  // so Reanimated must neither pad the app's root view for them nor turn edge
  // to edge off when the step closes. The height is then the keyboard's
  // distance from the bottom of the screen.
  // eslint-disable-next-line @typescript-eslint/no-deprecated -- see the import.
  const keyboard = useAnimatedKeyboard(edgeToEdge);
  const still = useSharedValue(1);
  const progress = handOver ?? still;
  const overTour = handOver !== undefined;
  const drop = titleDropFor(height) * fit;
  const groupGap = groupGapFor(height) * fit;
  const top = raisedWaveBottom(width, height) + belowWave * fit + drop;
  // From the end edge: the right in Swedish, the left in Arabic.
  const end = direction === 'rtl' ? -1 : 1;

  // Measured on the device: the height of the step, where the button stands
  // at rest and how high it is, where the content starts, where the field's
  // label starts and where the links end in it, and how far the content is
  // scrolled.
  const stepHeight = useSharedValue(0);
  const footerTop = useSharedValue(0);
  const buttonTop = useSharedValue(0);
  const buttonHeight = useSharedValue(minTouchSize);
  const contentTop = useSharedValue(top);
  const fieldTop = useSharedValue(0);
  const formEnd = useSharedValue(0);
  const scrolled = useSharedValue(0);
  const [footerHeight, setFooterHeight] = useState(0);
  const [viewport, setViewport] = useState(0);
  const [content, setContent] = useState(0);
  const [pageWidth, setPageWidth] = useState(0);
  const [title, setTitle] = useState({ y: 0, width: 0, height: 0 });
  const overflow = content > viewport + 1;
  // The picture stands at the end edge with its foot level with the title's
  // foot before the drop, lower than the wave and clear of the title. Where
  // the wave dips, the picture is smaller.
  const wantedMail = mailWidthFor(height);
  const mailFrom = direction === 'rtl' ? pageMargin * fit : width - pageMargin * fit - wantedMail;
  const waveAbove = raisedWaveEdge(width, height, mailFrom, mailFrom + wantedMail) - top;
  const mailFoot = title.y + title.height - drop;
  const mailHeight = Math.min(
    wantedMail / sentMailRatio,
    mailFoot - waveAbove - belowWaveEdge * fit,
  );
  const mailWidth = mailHeight * sentMailRatio;
  const showMail =
    title.width > 0 &&
    mailWidth >= leastMail &&
    title.width + besideTitle * fit + mailWidth <= pageWidth;

  const onScroll = useAnimatedScrollHandler((event) => {
    scrolled.set(event.contentOffset.y);
  });

  // How far the keyboard lifts the button, which rides 12 dp above it.
  const lift = useDerivedValue(() => {
    const keyboardTop = stepHeight.get() - keyboard.height.get();
    const restBottom = footerTop.get() + buttonTop.get() + buttonHeight.get();
    return Math.max(0, restBottom + ride * fit - keyboardTop);
  });
  // How far the content moves up with the button.
  const shift = useDerivedValue(() => {
    const lifted = lift.get();
    if (lifted <= 0) return 0;
    const above = footerTop.get() + buttonTop.get() - lifted - spacing.m * fit;
    const wanted = contentTop.get() + formEnd.get() - scrolled.get() - above;
    const most = contentTop.get() + fieldTop.get() - scrolled.get() - insets.top - spacing.s * fit;
    return Math.max(0, Math.min(wanted, most));
  });

  const solid = useAnimatedStyle(() => ({
    opacity: progress.get() >= solidFrom ? 1 : 0,
  }));
  const moved = useAnimatedStyle(() => ({ transform: [{ translateY: -shift.get() }] }));
  const arriving = useAnimatedStyle(() => {
    const far = 1 - progress.get();
    return {
      opacity: pageOpacity(far),
      transform: [
        { translateY: -shift.get() },
        { translateX: motion ? end * far * width : 0 },
        { scale: motion ? pageScale(far) : 1 },
      ],
    };
  });
  const back = useAnimatedStyle(() => ({
    opacity: overTour ? secondHalf(progress.get()) : 1,
    transform: [{ translateY: -shift.get() }],
  }));
  // Why no code was sent belongs to the page, so it comes and goes with it,
  // while the button below it stands still.
  const refusalMotion = useAnimatedStyle(() => {
    const far = 1 - progress.get();
    return {
      opacity: pageOpacity(far),
      transform: [{ translateX: motion ? end * far * width : 0 }],
    };
  });
  const footer = useAnimatedStyle(() => ({ transform: [{ translateY: -lift.get() }] }));
  const button = useAnimatedStyle(() => ({
    opacity: overTour && !fromLastPage ? secondHalf(progress.get()) : 1,
  }));
  const quiet = useAnimatedStyle(() => {
    const coming = overTour ? secondHalf(progress.get()) : 1;
    const keyboardOpen = Math.min(1, keyboard.height.get() / quietFade);
    return {
      opacity: coming * (1 - keyboardOpen),
      transform: [{ translateY: motion ? (1 - coming) * quietRise * fit : 0 }],
    };
  });
  const mailFade = useAnimatedStyle(() => ({
    opacity: 1 - Math.min(1, keyboard.height.get() / quietFade),
  }));

  return (
    <View
      style={[styles.step, { direction }]}
      onLayout={(event: LayoutChangeEvent) => {
        stepHeight.set(event.nativeEvent.layout.height);
      }}
      testID="sign-in-email-step"
    >
      <Animated.View style={[styles.background, solid]} pointerEvents="none" />
      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        keyboardShouldPersistTaps="handled"
        // As on the tour's pages, the content scrolls only when it is taller
        // than the screen, as at 200 % text size; otherwise it stands still
        // under the finger, without bouncing.
        scrollEnabled={overflow}
        showsVerticalScrollIndicator={overflow}
        alwaysBounceVertical={false}
        overScrollMode="never"
        onLayout={(event: LayoutChangeEvent) => {
          setViewport(event.nativeEvent.layout.height);
        }}
        onContentSizeChange={(_, contentHeight) => {
          setContent(contentHeight);
        }}
        contentContainerStyle={{
          paddingTop: top,
          paddingBottom: footerHeight + spacing.m * fit,
          paddingHorizontal: pageMargin * fit,
        }}
      >
        <Animated.View style={[styles.wave, solid, moved]} pointerEvents="none">
          <RaisedWave width={width} height={height} />
        </Animated.View>
        <Animated.View
          style={[
            styles.back,
            { top: insets.top + roundTop * fit, start: (spacing.m - spacing.xs) * fit },
            back,
          ]}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('common.back')}
            onPress={() => {
              Keyboard.dismiss();
              onBack();
            }}
            style={[styles.backTarget, { width: minTouchSize * fit, height: minTouchSize * fit }]}
            testID="back-button"
          >
            {({ pressed }) => (
              <View
                style={[
                  styles.round,
                  {
                    width: roundSize * fit,
                    height: roundSize * fit,
                    borderRadius: (roundSize * fit) / 2,
                  },
                  pressed && styles.pressed,
                ]}
              >
                <Icon icon={ArrowLeft} directional testID="back-arrow" />
              </View>
            )}
          </Pressable>
        </Animated.View>
        <Animated.View
          style={arriving}
          onLayout={(event: LayoutChangeEvent) => {
            contentTop.set(event.nativeEvent.layout.y);
            setPageWidth(event.nativeEvent.layout.width);
          }}
          testID="sign-in-content"
        >
          <AppText
            variant="display"
            accessibilityRole="header"
            style={styles.title}
            onLayout={(event: LayoutChangeEvent) => {
              const { y, width: titleWidth, height: titleHeight } = event.nativeEvent.layout;
              setTitle({ y, width: titleWidth, height: titleHeight });
            }}
            {...evenLines}
          >
            {t('signIn.title')}
          </AppText>
          {showMail ? (
            <Animated.View
              style={[
                styles.mail,
                {
                  top: mailFoot - mailHeight,
                  // In Arabic the picture stands on the left, and the envelope flies to the left.
                  transform: [{ scaleX: direction === 'rtl' ? -1 : 1 }],
                },
                mailFade,
              ]}
              pointerEvents="none"
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
            >
              <SentMail width={mailWidth} />
            </Animated.View>
          ) : null}
          <AppText style={[styles.intro, { marginTop: spacing.s * fit }]} {...evenLines}>
            {t('signIn.intro')}
          </AppText>
          <View
            style={{ marginTop: groupGap }}
            onLayout={(event: LayoutChangeEvent) => {
              fieldTop.set(event.nativeEvent.layout.y);
            }}
          >
            <TextField
              label={t('signIn.email')}
              value={email}
              onChangeText={onEmail}
              placeholder={t('signIn.emailHint')}
              autoCapitalize="none"
              autoComplete="email"
              autoCorrect={false}
              inputMode="email"
              keyboardType="email-address"
              textContentType="emailAddress"
              returnKeyType="done"
              problem={wrongEmail ? t('signIn.invalidEmail') : undefined}
              testID="sign-in-email"
            />
          </View>
          <View style={{ marginTop: groupGap }}>
            <Checkbox
              label={t('signIn.acceptTerms')}
              detail={t('signIn.acceptGuardian')}
              checked={accepted}
              onPress={onAccept}
              problem={missingAcceptance ? t('signIn.acceptMissing') : undefined}
              testID="accept-terms"
            />
          </View>
          <View
            style={[styles.links, { marginTop: groupGap }]}
            onLayout={(event: LayoutChangeEvent) => {
              const { y, height: linksHeight } = event.nativeEvent.layout;
              formEnd.set(y + linksHeight);
            }}
          >
            <TextLink
              href={{ pathname: '/legal', params: { document: 'terms' } }}
              label={t('legal.termsOfUse')}
              testID="terms-of-use"
            />
            <TextLink
              href={{ pathname: '/legal', params: { document: 'privacy' } }}
              label={t('legal.privacyNotice')}
              testID="privacy-notice"
            />
          </View>
        </Animated.View>
      </Animated.ScrollView>
      <Animated.View
        style={[
          styles.footer,
          { paddingHorizontal: pageMargin * fit, paddingBottom: insets.bottom + spacing.s * fit },
          footer,
        ]}
        onLayout={(event: LayoutChangeEvent) => {
          footerTop.set(event.nativeEvent.layout.y);
          setFooterHeight(event.nativeEvent.layout.height);
        }}
        testID="action-bar"
      >
        {/*
          The page's background behind the button and the row under it, solid
          when the page is, so that a page that scrolls under them, as at a
          large text size, never shows through the row.
        */}
        <Animated.View style={[styles.background, solid]} pointerEvents="none" />
        {refusal === undefined ? null : (
          <Animated.View style={[{ marginBottom: spacing.m * fit }, refusalMotion]}>
            <Problem
              text={refusal === 'unavailable' ? t('account.unavailable') : t(`signIn.${refusal}`)}
              icon={refusalIcons[refusal]}
              testID="sign-in-refusal"
            />
          </Animated.View>
        )}
        <Animated.View
          style={button}
          onLayout={(event: LayoutChangeEvent) => {
            buttonTop.set(event.nativeEvent.layout.y);
            buttonHeight.set(event.nativeEvent.layout.height);
          }}
          testID="send-code-place"
        >
          <MainButton
            label={t('signIn.sendCode')}
            busyLabel={t('signIn.sending')}
            busy={busy}
            onPress={() => {
              Keyboard.dismiss();
              onSend();
            }}
            handOver={progress}
            leavingLabel={overTour && fromLastPage ? t('welcome.start') : undefined}
            testID="send-code"
          />
        </Animated.View>
        <Animated.View
          style={[
            styles.quiet,
            { minHeight: minTouchSize * fit, marginTop: spacing.s * fit },
            quiet,
          ]}
          testID="sign-in-quiet"
        >
          {onTryFree === undefined ? null : (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('signIn.tryFree')}
              onPress={onTryFree}
              style={({ pressed }) => [
                styles.quietLink,
                {
                  minHeight: minTouchSize * fit,
                  minWidth: minTouchSize * fit,
                  paddingHorizontal: (spacing.m - spacing.xs) * fit,
                  borderRadius: radius * fit,
                },
                pressed && styles.pressed,
              ]}
              testID="try-free"
            >
              <AppText variant="label" style={styles.quietLabel}>
                {t('signIn.tryFree')}
              </AppText>
            </Pressable>
          )}
        </Animated.View>
      </Animated.View>
    </View>
  );
}

/** The icon beside each reason why no code was sent. */
const refusalIcons = { offline: WifiOff, tooManyCodes: Timer, unavailable: ServerOff };

const styles = StyleSheet.create({
  step: {
    flex: 1,
  },
  background: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: colours.background,
  },
  // As wide as the title's longest line, so that the picture beside it can keep clear of it.
  title: {
    alignSelf: 'flex-start',
  },
  mail: {
    position: 'absolute',
    end: 0,
  },
  wave: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  back: {
    position: 'absolute',
  },
  backTarget: {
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
  intro: {
    color: colours.mutedText,
  },
  // The links stand one under the other, at the start of the line.
  links: {
    alignItems: 'flex-start',
  },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
  },
  quiet: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  quietLink: {
    justifyContent: 'center',
  },
  quietLabel: {
    color: colours.accent,
    textAlign: 'center',
  },
});
