import ServerOff from 'lucide-react-native/icons/server-off';
import Timer from 'lucide-react-native/icons/timer';
import WifiOff from 'lucide-react-native/icons/wifi-off';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Keyboard,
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
import { firstHalf, pageOpacity, pageScale, secondHalf } from '../design/pageMotion';
import { Pressable } from '../design/Pressable';
import { PressGround } from '../design/PressGround';
import { Problem } from '../design/Problem';
import { raisedWaveBottom, RaisedWave } from '../design/RaisedWave';
import { TextField } from '../design/TextField';
import { TextLink } from '../design/TextLink';
import { colours, minTouchSize, pageMargin, spacing } from '../design/tokens';
import { useLanguage } from '../i18n/LanguageProvider';

import type { CodeJob } from './codeJob';
import { MainButton } from './MainButton';
import { RoundBack } from './RoundBack';
import { mailPictureRatio, SentMail } from './SentMail';
import {
  backBottom,
  belowWave,
  edgeToEdge,
  evenLines,
  groupGapFor,
  pictureBesideTitle,
  quietFade,
  quietRise,
  solidFrom,
  titleDropFor,
} from './stepLayout';
import { WidestTitle } from './WidestTitle';

/** Why no code was sent, which shows above the button: the server's answer, or no server in this build. */
export type CodeRefusal = 'offline' | 'tooManyCodes' | 'unavailable';

/** Why no code goes to the address, which shows at its field: it is no address, or it is the learner's own (SWR-APP-326). */
export type WrongAddress = 'invalidEmail' | 'same';

/** How far above the keyboard the button rides. */
const ride = spacing.m - spacing.xs;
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
 * When the code has gone out, the step leaves for S03 in the same way: its
 * content moves out to the start edge and the row under the button fades
 * out in the first half, while S03 comes in over it.
 *
 * The change of the account's address (S25) is the same step in other words:
 * it says which address the learner has now, and has nothing to accept.
 */
export function EmailStep({
  job,
  current,
  email,
  onEmail,
  accepted,
  onAccept,
  wrongAddress,
  missingAcceptance,
  refusal,
  busy,
  onSend,
  onBack,
  onTryFree,
  handOver,
  fromLastPage = false,
  leave,
}: {
  job: CodeJob;
  /** The address that the learner has now, which a change of address says. */
  current: string | undefined;
  email: string;
  onEmail: (email: string) => void;
  accepted: boolean;
  onAccept: () => void;
  wrongAddress: WrongAddress | undefined;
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
  /** How far the step has left for S03, from 0 to 1. */
  leave?: SharedValue<number>;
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
  const signsIn = job === 'signIn';
  const words = signsIn
    ? { title: t('signIn.title'), intro: t('signIn.intro'), field: t('signIn.email') }
    : {
        title: t('changeEmail.title'),
        // An address reads from left to right in every language.
        intro: t('changeEmail.intro', { email: `\u2066${current ?? ''}\u2069` }),
        field: t('changeEmail.newEmail'),
      };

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
  const [title, setTitle] = useState({ y: 0, height: 0 });
  // The wider of the titles of S02 and S03, so that the picture has the same size and place in both.
  const [titleWidth, setTitleWidth] = useState(0);
  const overflow = content > viewport + 1;
  const mail = pictureBesideTitle({
    width,
    height,
    fit,
    rtl: direction === 'rtl',
    top,
    drop,
    title: { ...title, width: titleWidth },
    pageWidth,
    ratio: mailPictureRatio,
  });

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
    // The field stops under the status bar, and under the back button, which stands still.
    const field = contentTop.get() + fieldTop.get() - spacing.s * fit;
    const most = Math.min(field - scrolled.get() - insets.top, field - backBottom(insets.top, fit));
    return Math.max(0, Math.min(wanted, most));
  });

  const solid = useAnimatedStyle(() => ({
    opacity: progress.get() >= solidFrom ? 1 : 0,
  }));
  const moved = useAnimatedStyle(() => ({ transform: [{ translateY: -shift.get() }] }));
  const arriving = useAnimatedStyle(() => {
    const far = 1 - progress.get();
    const gone = leave?.get() ?? 0;
    return {
      opacity: pageOpacity(far) * pageOpacity(gone),
      transform: [
        { translateY: -shift.get() },
        { translateX: motion ? end * (far - gone) * width : 0 },
        { scale: motion ? pageScale(far) * pageScale(gone) : 1 },
      ],
    };
  });
  // The back button stays under the status bar when the rest moves up, as on every screen.
  const back = useAnimatedStyle(() => ({
    opacity: overTour ? secondHalf(progress.get()) : 1,
  }));
  // Why no code was sent belongs to the page, so it comes and goes with it,
  // while the button below it stands still.
  const refusalMotion = useAnimatedStyle(() => {
    const far = 1 - progress.get();
    const gone = leave?.get() ?? 0;
    return {
      opacity: pageOpacity(far) * pageOpacity(gone),
      transform: [{ translateX: motion ? end * (far - gone) * width : 0 }],
    };
  });
  const footer = useAnimatedStyle(() => ({ transform: [{ translateY: -lift.get() }] }));
  // The button fades out in the first half of the way to S03, whose button comes in with its content.
  const button = useAnimatedStyle(() => ({
    opacity:
      (overTour && !fromLastPage ? secondHalf(progress.get()) : 1) * firstHalf(leave?.get() ?? 0),
  }));
  const quiet = useAnimatedStyle(() => {
    const coming = overTour ? secondHalf(progress.get()) : 1;
    const keyboardOpen = Math.min(1, keyboard.height.get() / quietFade);
    return {
      opacity: coming * (1 - keyboardOpen) * firstHalf(leave?.get() ?? 0),
      transform: [{ translateY: motion ? (1 - coming) * quietRise * fit : 0 }],
    };
  });
  const mailFade = useAnimatedStyle(() => ({
    opacity: 1 - Math.min(1, keyboard.height.get() / quietFade),
  }));
  // On a small screen the title and the text under it fade as they rise toward
  // the back button, so that nothing passes behind it or under the status bar.
  const headFade = useAnimatedStyle(() => {
    const room = contentTop.get() + title.y - shift.get() - backBottom(insets.top, fit);
    return { opacity: Math.min(1, Math.max(0, room / (spacing.l * fit))) };
  });
  // And the links fade where the content cannot rise far enough to keep them clear of the button.
  const linksFade = useAnimatedStyle(() => {
    const linksEnd = contentTop.get() + formEnd.get() - scrolled.get() - shift.get();
    const room = footerTop.get() + buttonTop.get() - lift.get() - linksEnd;
    return { opacity: Math.min(1, Math.max(0, room / (spacing.m * fit))) };
  });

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
        <RoundBack onPress={onBack} style={back} />
        <Animated.View
          style={arriving}
          onLayout={(event: LayoutChangeEvent) => {
            contentTop.set(event.nativeEvent.layout.y);
            setPageWidth(event.nativeEvent.layout.width);
          }}
          testID="sign-in-content"
        >
          <Animated.View style={headFade}>
            <AppText
              variant="display"
              accessibilityRole="header"
              style={styles.title}
              onLayout={(event: LayoutChangeEvent) => {
                const { y, height: titleHeight } = event.nativeEvent.layout;
                setTitle({ y, height: titleHeight });
              }}
              {...evenLines}
            >
              {words.title}
            </AppText>
            <WidestTitle titles={[words.title, t('signIn.codeTitle')]} onWidth={setTitleWidth} />
            {mail.show ? (
              <Animated.View
                style={[
                  styles.mail,
                  {
                    top: mail.top,
                    // In Arabic the picture stands on the left, and the envelope flies to the left.
                    transform: [{ scaleX: direction === 'rtl' ? -1 : 1 }],
                  },
                  mailFade,
                ]}
                pointerEvents="none"
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
              >
                <SentMail width={mail.width} />
              </Animated.View>
            ) : null}
            <AppText style={[styles.intro, { marginTop: spacing.s * fit }]} {...evenLines}>
              {words.intro}
            </AppText>
          </Animated.View>
          <View
            style={{ marginTop: groupGap }}
            onLayout={(event: LayoutChangeEvent) => {
              const { y, height: fieldHeight } = event.nativeEvent.layout;
              fieldTop.set(y);
              if (!signsIn) formEnd.set(y + fieldHeight);
            }}
          >
            <TextField
              label={words.field}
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
              problem={
                wrongAddress === undefined
                  ? undefined
                  : t(wrongAddress === 'same' ? 'changeEmail.same' : 'signIn.invalidEmail')
              }
              testID="sign-in-email"
            />
          </View>
          {signsIn ? (
            <>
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
              <Animated.View
                style={[styles.links, { marginTop: groupGap }, linksFade]}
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
              </Animated.View>
            </>
          ) : null}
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
              style={[
                styles.quietLink,
                {
                  minHeight: minTouchSize * fit,
                  minWidth: minTouchSize * fit,
                  paddingHorizontal: spacing.m * fit,
                },
              ]}
              testID="try-free"
            >
              {({ pressed }) => (
                <>
                  <PressGround pressed={pressed} start={0} end={0} />
                  <AppText variant="label" style={styles.quietLabel}>
                    {t('signIn.tryFree')}
                  </AppText>
                </>
              )}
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
