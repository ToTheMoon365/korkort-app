import * as Haptics from 'expo-haptics';
import Check from 'lucide-react-native/icons/check';
import CircleX from 'lucide-react-native/icons/circle-x';
import MailSearch from 'lucide-react-native/icons/mail-search';
import Timer from 'lucide-react-native/icons/timer';
import WifiOff from 'lucide-react-native/icons/wifi-off';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Keyboard,
  StyleSheet,
  TextInput,
  useWindowDimensions,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import Animated, {
  FadeIn,
  FadeOut,
  interpolateColor,
  LayoutAnimationConfig,
  ReduceMotion,
  // The keyboard's height on the UI thread, as in EmailStep.tsx.
  useAnimatedKeyboard,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';

import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { notificationHaptic } from '../design/haptics';
import { Icon } from '../design/Icon';
import { pageOpacity, pageScale, secondHalf } from '../design/pageMotion';
import { Pressable } from '../design/Pressable';
import { PressGround } from '../design/PressGround';
import { Problem } from '../design/Problem';
import { raisedWaveBottom, RaisedWave } from '../design/RaisedWave';
import {
  brandColours,
  colours,
  fontSizes,
  minTouchSize,
  pageMargin,
  radius,
  spacing,
} from '../design/tokens';
import { useLanguage } from '../i18n/LanguageProvider';

import type { CodeJob } from './codeJob';
import { MainButton } from './MainButton';
import { OpenMail } from './OpenMail';
import { RoundBack } from './RoundBack';
import { mailPictureRatio } from './SentMail';
import {
  belowWave,
  edgeToEdge,
  evenLines,
  pictureBesideTitle,
  quietRise,
  solidFrom,
  titleDropFor,
} from './stepLayout';
import { WidestTitle } from './WidestTitle';

/** What S03 says under the cells when something is wrong. */
export type CodeProblem =
  'codeMissing' | 'wrongCode' | 'tooManyAttempts' | 'codeExpired' | 'offline' | 'tooManyCodes';

/** The number of digits in a code (SWR-API-009). */
export const codeLength = 6;
/** How long after a code a new one can be sent, in seconds. */
const resendAfter = 60;
/** How long a code signs in, in seconds (SWR-API-009). */
const codeValidFor = 10 * 60;

/** The cells: the space above them, their height, the space between them and between the two groups of three. */
const cellsGap = spacing.l;
const cellHeight = 56;
const cellGap = spacing.s;
const groupSplit = spacing.m - spacing.xs;
/** The blinking caret in the next cell, as long as a field's caret blinks. */
const caretBlink = 530;
/**
 * The picture beside the title stays while the content moves a little for
 * the number keyboard, and fades out over the next stretch, as the content
 * moves on toward the top of the screen on a small one.
 */
const pictureStill = spacing.l;
const pictureFade = spacing.l;

/** The motion of the cells (sign-in-motion.png): a wrong code turns them red and shakes them once. */
const redTime = 120;
const shakeSteps = [-8, 8, -6, 4, -2, 0] as const;
const shakeStep = 60;
/** The right code turns them green one after another, each with a small swell. */
const greenEach = 180;
const greenStagger = 30;
const greenTime = greenEach + greenStagger * (codeLength - 1);
const swell = 0.04;
/** What has no job once the learner is in leaves in this time. */
const awayTime = 150;
/** The messages under the cells: the old fades out, then the new fades in. */
const messageOut = 120;
const messageIn = 210;

/** The words that say what the code is for. */
const words = {
  signIn: {
    title: 'signIn.title',
    sent: 'signIn.codeSent',
    submit: 'signIn.submit',
    checking: 'signIn.checking',
    done: 'signIn.done',
  },
  changeEmail: {
    title: 'changeEmail.title',
    sent: 'changeEmail.codeSent',
    submit: 'changeEmail.submit',
    checking: 'changeEmail.checking',
    done: 'changeEmail.done',
  },
} as const;

/** The icon beside each problem, a symbol of its cause where one fits. */
const problemIcons = {
  codeMissing: CircleX,
  wrongCode: CircleX,
  tooManyAttempts: CircleX,
  codeExpired: Timer,
  offline: WifiOff,
  tooManyCodes: Timer,
};

/** A wait in seconds as m:ss. */
function waitText(seconds: number): string {
  return `${String(Math.floor(seconds / 60))}:${String(seconds % 60).padStart(2, '0')}`;
}

/**
 * The seconds left of `total` since `sentAt`, which count down once a second
 * until none are left. Only the component that shows them renders again.
 */
function useSecondsLeft(sentAt: number, total: number): number {
  const [now, setNow] = useState(Date.now);
  const left = Math.min(total, Math.max(0, total - Math.floor((now - sentAt) / 1000)));
  const running = left > 0;
  useEffect(() => {
    if (!running) return undefined;
    const timer = setInterval(() => {
      setNow(Date.now());
    }, 1000);
    return () => {
      clearInterval(timer);
    };
  }, [running, sentAt]);
  return left;
}

/**
 * S03, the second step of the sign-in: the code from the email (SWR-APP-081),
 * drawn in sign-in-flow.png and sign-in-motion.png and changed by the PO on
 * the phone (WP-058). It keeps S02's wave, round back button, title line and
 * picture box, and in the picture box stands the opened email with the code
 * on its letter, where S02 has the sent one (flow and symmetry).
 *
 * Six cells in two groups of three show the code. One field behind them
 * takes the digits from the number keyboard, the platform's autofill of
 * one-time codes and a pasted code, and the sixth digit signs in. Under the
 * cells, a small timer shows how long the code still signs in, and under it
 * stand the button, with room above it, and the advice to look in the spam
 * folder. The button always works: it says in words under the cells what is
 * missing or what went wrong. With the number keyboard open, the title stays
 * where S02's stands, and the cells and what is under them rise only as far
 * as the button needs to stay clear of the keyboard. A new code can be sent
 * 60 seconds after the last one, and at once after a wrong or blocked code;
 * when the code is blocked or has expired, the button sends a new one.
 * Change address and the new code stand at the bottom, where the tour's dots
 * stood.
 *
 * A wrong code turns the cells red and shakes them once, and a tap on them
 * empties them. The right code turns them green one after another and says
 * that the learner is in, while the button, the advice, the row at the
 * bottom and the back button leave. Each gives one haptic, together with
 * what the screen shows. With reduced motion, the shake, the swell and the
 * movement are left out, and the fades and the colours remain.
 *
 * It comes in over S02 as the tour's pages do (D-135): its content, with its
 * button, moves in from the end edge while the wave and the back button stand
 * still, and the row at the bottom changes in two halves. After the right
 * code of a new account, it leaves for S31 in the same way (D-140).
 *
 * The change of the account's address (S25) is the same step in other words.
 */
export function CodeStep({
  job,
  email,
  code,
  onCode,
  problem,
  needsNewCode,
  freeResend,
  busy,
  right,
  sentAt,
  focusKey,
  onSubmit,
  onResend,
  onExpire,
  onBack,
  arrive,
  leave,
  greeting,
}: {
  job: CodeJob;
  email: string;
  code: string;
  onCode: (code: string) => void;
  problem: CodeProblem | undefined;
  /**
   * Whether the code can no longer sign in, after too many wrong tries or
   * when it has expired, until a new code goes out.
   */
  needsNewCode: boolean;
  /** Whether a new code may go out at once, as after a wrong or blocked code. */
  freeResend: boolean;
  /** What the step waits for: the check of the code, or a new code. */
  busy: 'checking' | 'sending' | undefined;
  /** Whether the code was right. */
  right: boolean;
  /** When the last code went out, in ms since 1970, for its timer and the wait before a new one. */
  sentAt: number;
  /** A number that changes each time the field should take the focus, as when a new code has gone out. */
  focusKey: number;
  onSubmit: () => void;
  onResend: () => void;
  /** Called once when the code has expired, 10 minutes after it went out. */
  onExpire: () => void;
  /** Back to S02, from the back button or from Change address. */
  onBack: () => void;
  /** How far the step has come in over S02, from 0 to 1. */
  arrive: SharedValue<number>;
  /** How far the step has left for S31, from 0 to 1, after the right code of a new account. */
  leave?: SharedValue<number>;
  /**
   * The name that the learner chose, which greets an account that has one
   * after the right code instead of saying that it is signed in (SWR-APP-156).
   */
  greeting?: string;
}) {
  const { t } = useTranslation();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { direction } = useLanguage();
  const fit = useFit();
  const motion = !useReducedMotion();
  // eslint-disable-next-line @typescript-eslint/no-deprecated -- see EmailStep.tsx.
  const keyboard = useAnimatedKeyboard(edgeToEdge);
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const [focused, setFocused] = useState(false);
  const drop = titleDropFor(height) * fit;
  const top = raisedWaveBottom(width, height) + belowWave * fit + drop;
  const end = direction === 'rtl' ? -1 : 1;

  // Measured on the device, as in EmailStep.tsx.
  const stepHeight = useSharedValue(0);
  const contentTop = useSharedValue(top);
  const lowerTop = useSharedValue(0);
  const buttonEnd = useSharedValue(0);
  const scrolled = useSharedValue(0);
  const [footerHeight, setFooterHeight] = useState(0);
  const [viewport, setViewport] = useState(0);
  const [content, setContent] = useState(0);
  const [pageWidth, setPageWidth] = useState(0);
  const [title, setTitle] = useState({ y: 0, height: 0 });
  // The wider of the titles of S02 and S03, so that the picture has the same size and place in both.
  const [titleWidth, setTitleWidth] = useState(0);
  const overflow = content > viewport + 1;
  const picture = pictureBesideTitle({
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

  // The code expires 10 minutes after it went out, also while an error shows.
  useEffect(() => {
    if (sentAt === 0 || right) return undefined;
    const timer = setTimeout(onExpire, Math.max(0, sentAt + codeValidFor * 1000 - Date.now()));
    return () => {
      clearTimeout(timer);
    };
  }, [sentAt, right, onExpire]);

  // The field takes the focus when the step has come in, and after a new code.
  useEffect(() => {
    if (focusKey > 0) input.current?.focus();
  }, [focusKey]);

  // The cells and the haptics follow the answer.
  const red = useSharedValue(0);
  const green = useSharedValue(0);
  const shake = useSharedValue(0);
  const away = useSharedValue(0);
  const caret = useSharedValue(1);
  const wrong = problem === 'wrongCode' || problem === 'tooManyAttempts';
  useEffect(() => {
    if (!wrong) {
      red.set(withTiming(0, { duration: redTime }));
      return;
    }
    red.set(withTiming(1, { duration: redTime }));
    if (motion) {
      shake.set(withSequence(...shakeSteps.map((to) => withTiming(to, { duration: shakeStep }))));
    }
    notificationHaptic(Haptics.NotificationFeedbackType.Error);
  }, [wrong, motion, red, shake]);
  useEffect(() => {
    if (!right) return;
    green.set(withTiming(1, { duration: greenTime, reduceMotion: ReduceMotion.Never }));
    away.set(withTiming(1, { duration: awayTime, reduceMotion: ReduceMotion.Never }));
    Keyboard.dismiss();
    notificationHaptic(Haptics.NotificationFeedbackType.Success);
  }, [right, green, away]);
  useEffect(() => {
    caret.set(
      withRepeat(
        withSequence(
          withDelay(caretBlink, withTiming(0, { duration: 0 })),
          withDelay(caretBlink, withTiming(1, { duration: 0 })),
        ),
        -1,
      ),
    );
  }, [caret]);

  const onScroll = useAnimatedScrollHandler((event) => {
    scrolled.set(event.contentOffset.y);
  });

  // How far the button under the cells must rise to stay clear of the number keyboard.
  const rise = useDerivedValue(() => {
    if (keyboard.height.get() <= 0) return 0;
    const keyboardTop = stepHeight.get() - keyboard.height.get();
    const buttonBottom = contentTop.get() + lowerTop.get() + buttonEnd.get() - scrolled.get();
    return Math.max(0, buttonBottom - (keyboardTop - spacing.s * fit));
  });
  // The title, the picture and the wave stand where S02's stand. The cells
  // and what is under them rise first, toward the text above them, by as
  // much as the space between keeps a little of itself.
  const closer = useDerivedValue(() => Math.min(rise.get(), (cellsGap - spacing.s) * fit));
  // Only on a small screen does the rest move up too, as far as the cells stay in view.
  const shift = useDerivedValue(() => {
    const most =
      contentTop.get() +
      lowerTop.get() -
      closer.get() -
      scrolled.get() -
      insets.top -
      spacing.s * fit;
    return Math.max(0, Math.min(rise.get() - closer.get(), most));
  });

  const solid = useAnimatedStyle(() => ({
    opacity: arrive.get() >= solidFrom ? 1 : 0,
  }));
  const moved = useAnimatedStyle(() => ({ transform: [{ translateY: -shift.get() }] }));
  const rising = useAnimatedStyle(() => ({ transform: [{ translateY: -closer.get() }] }));
  const arriving = useAnimatedStyle(() => {
    const far = 1 - arrive.get();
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
    opacity: secondHalf(arrive.get()) * (1 - away.get()),
  }));
  const pictureStyle = useAnimatedStyle(() => ({
    opacity: 1 - Math.min(1, Math.max(0, shift.get() - pictureStill * fit) / (pictureFade * fit)),
  }));
  const shaking = useAnimatedStyle(() => ({ transform: [{ translateX: shake.get() * fit }] }));
  // What has no job once the learner is in leaves: the button, the advice and the row at the bottom.
  const leaving = useAnimatedStyle(() => ({ opacity: 1 - away.get() }));
  const quiet = useAnimatedStyle(() => {
    const coming = secondHalf(arrive.get());
    return {
      opacity: coming,
      transform: [{ translateY: motion ? (1 - coming) * quietRise * fit : 0 }],
    };
  });

  const [before = '', after = ''] = t(words[job].sent, { email: '\u0000' }).split('\u0000');
  const message = right ? 'done' : (problem ?? 'tip');
  const active = focused && !right && code.length < codeLength ? code.length : -1;

  return (
    <View
      style={[styles.step, { direction }]}
      onLayout={(event: LayoutChangeEvent) => {
        stepHeight.set(event.nativeEvent.layout.height);
      }}
      testID="sign-in-code-step"
    >
      <Animated.View style={[styles.background, solid]} pointerEvents="none" />
      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        keyboardShouldPersistTaps="handled"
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
          testID="code-content"
        >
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
            {t('signIn.codeTitle')}
          </AppText>
          <WidestTitle
            titles={[t(words[job].title), t('signIn.codeTitle')]}
            onWidth={setTitleWidth}
          />
          {picture.show ? (
            <Animated.View
              style={[styles.picture, { top: picture.top }, pictureStyle]}
              pointerEvents="none"
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
            >
              <OpenMail width={picture.width} />
            </Animated.View>
          ) : null}
          <AppText style={[styles.intro, { marginTop: spacing.s * fit }]} {...evenLines}>
            {before}
            {/* An address reads from left to right in every language. */}
            <AppText variant="label">{`\u2066${email}\u2069`}</AppText>
            {after}
          </AppText>
          <Animated.View
            style={[{ marginTop: cellsGap * fit }, rising]}
            onLayout={(event: LayoutChangeEvent) => {
              lowerTop.set(event.nativeEvent.layout.y);
            }}
          >
            <View>
              <Animated.View
                style={[styles.cells, { gap: cellGap * fit, direction: 'ltr' }, shaking]}
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
                testID="code-cells"
              >
                {Array.from({ length: codeLength }, (_, index) => (
                  <CodeCell
                    key={index}
                    index={index}
                    digit={code[index]}
                    active={index === active}
                    red={red}
                    green={green}
                    caret={caret}
                    motion={motion}
                    split={index === codeLength / 2 ? (groupSplit + cellGap) * fit : 0}
                  />
                ))}
              </Animated.View>
              <TextInput
                ref={input}
                value={code}
                onChangeText={(text) => {
                  onCode(text.replace(/\D/g, '').slice(0, codeLength));
                }}
                onFocus={() => {
                  setFocused(true);
                  // A tap on red cells empties them, for a new try.
                  if (problem === 'wrongCode') onCode('');
                }}
                onBlur={() => {
                  setFocused(false);
                }}
                editable={!right && !needsNewCode && busy !== 'checking'}
                autoComplete="one-time-code"
                textContentType="oneTimeCode"
                inputMode="numeric"
                keyboardType="number-pad"
                maxLength={codeLength}
                caretHidden
                accessibilityLabel={t('signIn.codeField')}
                style={styles.input}
                testID="sign-in-code"
              />
            </View>
            <View
              style={{ marginTop: (spacing.m - spacing.xs) * fit, minHeight: 2 * 20 * fit }}
              testID="code-message"
            >
              {/* The first message comes in with the content; later ones change in place. */}
              <LayoutAnimationConfig skipEntering>
                <Animated.View
                  key={message}
                  entering={FadeIn.delay(messageOut)
                    .duration(messageIn)
                    .reduceMotion(ReduceMotion.Never)}
                  exiting={FadeOut.duration(messageOut).reduceMotion(ReduceMotion.Never)}
                >
                  {message === 'tip' ? (
                    <CodeTimer sentAt={sentAt} />
                  ) : message === 'done' ? (
                    <View style={[styles.done, { gap: (spacing.m - spacing.xs - 2) * fit }]}>
                      <View
                        style={[
                          styles.badge,
                          { width: 22 * fit, height: 22 * fit, borderRadius: 11 * fit },
                        ]}
                      >
                        <Icon icon={Check} size={14} colour={colours.onAccent} />
                      </View>
                      <AppText
                        variant="label"
                        accessibilityLiveRegion="polite"
                        style={styles.doneText}
                      >
                        {greeting === undefined
                          ? t(words[job].done)
                          : t('signIn.welcomeBack', { name: greeting })}
                      </AppText>
                    </View>
                  ) : (
                    <Problem
                      text={t(`signIn.${message}`)}
                      icon={problemIcons[message]}
                      testID="code-problem"
                    />
                  )}
                </Animated.View>
              </LayoutAnimationConfig>
            </View>
            <Animated.View
              style={[{ marginTop: spacing.m * fit }, leaving]}
              pointerEvents={right ? 'none' : 'auto'}
              onLayout={(event: LayoutChangeEvent) => {
                const { y, height: buttonHeight } = event.nativeEvent.layout;
                buttonEnd.set(y + buttonHeight);
              }}
            >
              <MainButton
                label={needsNewCode ? t('signIn.newCode') : t(words[job].submit)}
                busyLabel={busy === 'sending' ? t('signIn.sending') : t(words[job].checking)}
                busy={busy !== undefined}
                onPress={needsNewCode ? onResend : onSubmit}
                testID="sign-in-submit"
              />
            </Animated.View>
            <Animated.View
              style={[styles.advice, { marginTop: spacing.m * fit, gap: spacing.s * fit }, leaving]}
              testID="code-spam"
            >
              <View
                style={{ marginTop: (spacing.xs / 2) * fit }}
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
              >
                <Icon icon={MailSearch} size={timerSize} colour={colours.accent} />
              </View>
              <AppText variant="muted" style={styles.adviceText} {...evenLines}>
                {t('signIn.codeSpam')}
              </AppText>
            </Animated.View>
          </Animated.View>
        </Animated.View>
      </Animated.ScrollView>
      <Animated.View
        style={[
          styles.footer,
          { paddingHorizontal: pageMargin * fit, paddingBottom: insets.bottom + spacing.s * fit },
          leaving,
        ]}
        pointerEvents={right ? 'none' : 'box-none'}
        onLayout={(event: LayoutChangeEvent) => {
          setFooterHeight(event.nativeEvent.layout.height);
        }}
        testID="action-bar"
      >
        <Animated.View style={[styles.background, solid]} pointerEvents="none" />
        <Animated.View
          style={[styles.quiet, { minHeight: minTouchSize * fit }, quiet]}
          testID="code-quiet"
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('signIn.changeAddress')}
            onPress={() => {
              Keyboard.dismiss();
              onBack();
            }}
            style={[
              styles.quietLink,
              { minHeight: minTouchSize * fit, minWidth: minTouchSize * fit },
            ]}
            testID="change-address"
          >
            {({ pressed }) => (
              <>
                <PressGround pressed={pressed} start={-spacing.s} end={-spacing.s} />
                <AppText variant="label" style={styles.muted}>
                  {t('signIn.changeAddress')}
                </AppText>
              </>
            )}
          </Pressable>
          {needsNewCode ? null : (
            <View style={styles.quietEnd}>
              <NewCode
                sentAt={sentAt}
                now={freeResend}
                onResend={busy === undefined ? onResend : undefined}
              />
            </View>
          )}
        </Animated.View>
      </Animated.View>
    </View>
  );
}

/** The size of the code's timer, as the icon of a problem, which takes its place. */
const timerSize = 16;
/** The ring of the timer in the timer's box of 18. */
const ringRadius = 7;
const ringLength = 2 * Math.PI * ringRadius;

/**
 * How long the code still signs in, under the cells: a small ring that
 * empties over the 10 minutes and the time left as m:ss. When no time is
 * left, the step says that the code has expired.
 */
function CodeTimer({ sentAt }: { sentAt: number }) {
  const { t } = useTranslation();
  const fit = useFit();
  const left = useSecondsLeft(sentAt, codeValidFor);
  const [before = '', after = ''] = t('signIn.codeExpiresIn', { time: '\u0000' }).split('\u0000');
  return (
    <View style={[styles.timer, { gap: spacing.s * fit }]} testID="code-timer">
      <View
        style={{ marginTop: (spacing.xs / 2) * fit }}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <Svg width={timerSize * fit} height={timerSize * fit} viewBox="0 0 18 18">
          <Circle
            cx={9}
            cy={9}
            r={ringRadius}
            fill="none"
            stroke={brandColours.line}
            strokeWidth={2.5}
          />
          <Circle
            cx={9}
            cy={9}
            r={ringRadius}
            fill="none"
            stroke={colours.accent}
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeDasharray={`${String(ringLength)} ${String(ringLength)}`}
            strokeDashoffset={ringLength * (1 - left / codeValidFor)}
            transform="rotate(-90 9 9)"
          />
        </Svg>
      </View>
      <View style={styles.timerText}>
        <AppText variant="muted">
          {before}
          <AppText variant="muted" style={styles.time} testID="code-time-left">
            {`\u2066${waitText(left)}\u2069`}
          </AppText>
          {after}
        </AppText>
      </View>
    </View>
  );
}

/**
 * The right side of the quiet row: the wait until a new code can be sent,
 * which counts down from a minute, and then the link that sends one.
 */
function NewCode({
  sentAt,
  now,
  onResend,
}: {
  sentAt: number;
  /** Whether a new code may go out at once, without the wait. */
  now: boolean;
  /** Sends a new code, or nothing while the step waits. */
  onResend: (() => void) | undefined;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  const wait = useSecondsLeft(sentAt, resendAfter);
  if (wait > 0 && !now) {
    return (
      <AppText style={styles.muted} testID="new-code-wait">
        {t('signIn.newCodeIn', { time: waitText(wait) })}
      </AppText>
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('signIn.newCode')}
      onPress={onResend}
      style={[styles.quietLink, { minHeight: minTouchSize * fit, minWidth: minTouchSize * fit }]}
      testID="new-code"
    >
      {({ pressed }) => (
        <>
          <PressGround pressed={pressed} start={-spacing.s} end={-spacing.s} />
          <AppText variant="label" style={styles.accent}>
            {t('signIn.newCode')}
          </AppText>
        </>
      )}
    </Pressable>
  );
}

/**
 * One cell of the code: white with a grey edge, the next one with the
 * accent's edge and a blinking caret while the field has the focus, red
 * after a wrong code and green after the right one.
 */
function CodeCell({
  index,
  digit,
  active,
  red,
  green,
  caret,
  motion,
  split,
}: {
  index: number;
  digit: string | undefined;
  active: boolean;
  red: SharedValue<number>;
  green: SharedValue<number>;
  caret: SharedValue<number>;
  motion: boolean;
  /** The space before the cell, between the two groups of three. */
  split: number;
}) {
  const fit = useFit();
  const look = useAnimatedStyle(() => {
    const g = Math.min(
      1,
      Math.max(0, (green.get() * greenTime - greenStagger * index) / greenEach),
    );
    const r = red.get();
    if (g > 0) {
      return {
        borderWidth: 2,
        borderColor: interpolateColor(g, [0, 1], [colours.border, colours.correct]),
        backgroundColor: interpolateColor(g, [0, 1], [colours.surface, colours.correctBackground]),
        transform: [{ scale: motion ? 1 + swell * Math.sin(Math.PI * g) : 1 }],
      };
    }
    if (r > 0) {
      return {
        borderWidth: 2,
        borderColor: interpolateColor(r, [0, 1], [colours.border, colours.incorrect]),
        backgroundColor: interpolateColor(
          r,
          [0, 1],
          [colours.surface, colours.incorrectBackground],
        ),
        transform: [{ scale: 1 }],
      };
    }
    return {
      borderWidth: active ? 2 : 1,
      borderColor: active ? colours.accent : colours.border,
      backgroundColor: colours.surface,
      transform: [{ scale: 1 }],
    };
  });
  const blink = useAnimatedStyle(() => ({ opacity: caret.get() }));
  return (
    <Animated.View
      style={[
        styles.cell,
        { height: cellHeight * fit, borderRadius: radius * fit, marginStart: split },
        look,
      ]}
      testID={`code-cell-${String(index)}`}
    >
      {digit === undefined ? (
        active ? (
          <Animated.View
            style={[styles.caret, { width: 2 * fit, height: 26 * fit }, blink]}
            testID="code-caret"
          />
        ) : null
      ) : (
        <AppText style={styles.digit}>{digit}</AppText>
      )}
    </Animated.View>
  );
}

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
  title: {
    alignSelf: 'flex-start',
  },
  picture: {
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
  cells: {
    flexDirection: 'row',
  },
  cell: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderColor: colours.border,
    backgroundColor: colours.surface,
  },
  caret: {
    backgroundColor: colours.accent,
  },
  digit: {
    fontSize: fontSizes.title,
    fontWeight: '600',
    color: colours.text,
  },
  // The field covers the cells, so that a tap on them focuses it, but shows nothing itself.
  // The field lies over the cells, which are taller than the smallest target.
  input: {
    ...StyleSheet.absoluteFill,
    minHeight: minTouchSize,
    opacity: 0.011,
    color: 'transparent',
  },
  done: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  timer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  advice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  adviceText: {
    flex: 1,
  },
  timerText: {
    flex: 1,
  },
  // The time left in the text's colour, with figures of one width, so that the line stands still.
  time: {
    color: colours.text,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  badge: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colours.correct,
  },
  doneText: {
    color: colours.correct,
  },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
  },
  quiet: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  // At a large text size the row wraps, and the new code keeps to the end edge.
  quietEnd: {
    marginStart: 'auto',
  },
  quietLink: {
    justifyContent: 'center',
    paddingHorizontal: spacing.xs,
  },
  muted: {
    color: colours.mutedText,
  },
  accent: {
    color: colours.accent,
  },
});
