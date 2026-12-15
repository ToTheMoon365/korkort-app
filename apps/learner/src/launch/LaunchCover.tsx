// The launch screen (S29, SWR-APP-150). From the first frame of a cold start,
// the native splash screen of expo-splash-screen shows the app's milk
// background (app.json). When the app has rendered, this cover takes its place
// on the same background with the blue brand wave, which stands still, as the
// native splash screen fades out. Then the brand moment plays (D-131, D-132):
// the licence card pops up small, grows and spins into place, swings like a
// licence held to the light while a hologram shimmer sweeps over it, and gives
// a little as the green badge is stamped on with a ripple and the check draws
// itself. Meanwhile the wordmark comes in letter by letter, and its last letter
// lands as the check is drawn. The finished screen stands still for 2 s, and
// then the cover fades into the first screen, which has rendered below it from
// the start on the same background. The card stands close below the wave, never
// on it, with the wordmark below it, and a short line at the bottom says what
// the app is for, in the interface language. It comes in with the check. A tap
// skips it, and with reduced motion everything shows at once and the cover only
// fades (motion rules 6 and 8 in the tools landscape). The app has only its
// light appearance until WP-052, so the cover has only that too, and the
// background never changes.
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { createContext, use, useEffect, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import { AppText } from '../design/AppText';
import { MarkCard, markBadge, markCardTop, markViewBox } from '../design/BrandMark';
import { BrandWave, waveLayout } from '../design/BrandWave';
import {
  letterPlace,
  WordmarkLetter,
  wordmarkHeight,
  wordmarkLetters,
  type WordmarkLetterShape,
} from '../design/BrandWordmark';
import { brandColours, colours, spacing } from '../design/tokens';

/**
 * The timeline of the brand moment in ms, which the PO asked for (D-132): the mark moves for
 * 2.6 s while the wordmark comes in, the finished screen stands still for 2 s, and the cover
 * fades, 5 s in all.
 */
const motion = {
  pop: { delayMs: 200, ms: 400 },
  grow: { delayMs: 600, ms: 750 },
  spin: { delayMs: 200, ms: 1300, degrees: -150 },
  /** The card swings about its upright axis like a licence held to the light, less each time. */
  swing: {
    delayMs: 700,
    steps: [
      { degrees: 22, ms: 350 },
      { degrees: -14, ms: 450 },
      { degrees: 7, ms: 350 },
      { degrees: 0, ms: 300 },
    ],
  },
  shine: { delayMs: 1100, ms: 800 },
  badge: { delayMs: 1950, ms: 400 },
  /** The card gives a little under the badge as it is stamped on. */
  stamp: { delayMs: 1950, downMs: 110, upMs: 320, depth: 0.04 },
  ripple: { delayMs: 1980, ms: 620 },
  check: { delayMs: 2200, ms: 400 },
  /** Each letter of the wordmark rises in this long, this much after the letter before it. */
  letter: { ms: 320, staggerMs: 110 },
  /** The finished screen stands still this long before the cover fades, with reduced motion too. */
  stillMs: 2000,
  fadeMs: 400,
} as const;

/** The mark is whole when the check is drawn. */
const motionEnd = motion.check.delayMs + motion.check.ms;
/** The cover fades when the finished screen has stood still. */
const fadeStart = motionEnd + motion.stillMs;

/** The card pops up at this share of its full size, then grows. */
const popScale = 0.4;
/** The check is hidden while its dash lies before its start, round cap and all. */
const checkHidden = markBadge.checkLength + markBadge.checkWidth;
/** The hologram band crosses the card from its start to its end, in the card's coordinates. */
const shineFrom = -330;
const shineTravel = 1320;
/** The card stands this share of the mark's size below the lowest point of the wave. */
const waveGap = 0.08;
/** The wordmark's width, as a share of the mark's size. */
const wordmarkShare = 0.56;
/** A letter rises in from this share of the wordmark's height below its place. */
const letterRise = 0.4;

/**
 * When a letter of the wordmark rises in, in ms after the cover appears. The letters come one
 * after the other, and the last lands as the check is drawn, so nothing waits for the wordmark.
 */
export function letterTime(index: number, count: number): { start: number; end: number } {
  const end = motionEnd - (count - 1 - index) * motion.letter.staggerMs;
  return { start: end - motion.letter.ms, end };
}

/** Where the launch screen places the wave, the card, the mark and the wordmark, in dp. */
export function launchLayout(width: number, height: number) {
  const wave = waveLayout(width, height);
  // The card stands close below the lowest point of the wave, and the wordmark below the card.
  // The line about the app stands at the bottom, apart from them.
  const below = height - wave.bottom;
  const markSize = Math.min(330, width * 0.85, below * 0.6);
  const markTop = wave.bottom + markSize * (waveGap - markCardTop);
  const markCentre = markTop + markSize / 2;
  const wordmarkWidth = markSize * wordmarkShare;
  return {
    wave,
    /** The highest point of the card. */
    card: { top: markTop + markSize * markCardTop },
    mark: { top: markTop, left: (width - markSize) / 2, size: markSize },
    wordmark: {
      top: markCentre + markSize * 0.36,
      left: (width - wordmarkWidth) / 2,
      width: wordmarkWidth,
      height: wordmarkHeight(wordmarkWidth),
    },
  };
}

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const AnimatedEllipse = Animated.createAnimatedComponent(Ellipse);
const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedRect = Animated.createAnimatedComponent(Rect);

const LaunchedContext = createContext(true);

/** Whether the launch screen has handed over to the app. Outside LaunchCover, it has. */
export function useLaunched(): boolean {
  return use(LaunchedContext);
}

/** Covers the app with the launch screen until it hands over to the first screen. */
export function LaunchCover({ children }: { children: ReactNode }) {
  const [launched, setLaunched] = useState(false);
  return (
    <LaunchedContext value={launched}>
      {children}
      {!launched && <LaunchScreen launch={setLaunched} />}
    </LaunchedContext>
  );
}

function LaunchScreen({ launch }: { launch: (launched: true) => void }) {
  const { width, height } = useWindowDimensions();
  const reduceMotion = useReducedMotion();
  const { t } = useTranslation();
  const layout = launchLayout(width, height);
  const markSize = layout.mark.size;

  const pop = useSharedValue(reduceMotion ? 1 : 0);
  const grow = useSharedValue(reduceMotion ? 1 : 0);
  const spin = useSharedValue(reduceMotion ? 1 : 0);
  const swing = useSharedValue(0);
  const shine = useSharedValue(0);
  const badge = useSharedValue(reduceMotion ? markBadge.r : 0);
  const stamp = useSharedValue(0);
  const ripple = useSharedValue(0);
  const check = useSharedValue(reduceMotion ? 0 : checkHidden);
  const tagline = useSharedValue(reduceMotion ? 1 : 0);
  const exit = useSharedValue(0);
  const opacity = useSharedValue(1);

  useEffect(() => {
    // The cover shows the background of the native splash screen, which now fades out over it.
    SplashScreen.hide();
    if (!reduceMotion) {
      const after = (delayMs: number, to: number, ms: number, easing = Easing.out(Easing.cubic)) =>
        withDelay(delayMs, withTiming(to, { duration: ms, easing }));
      pop.value = after(motion.pop.delayMs, 1, motion.pop.ms, Easing.out(Easing.back(2.2)));
      grow.value = after(motion.grow.delayMs, 1, motion.grow.ms, Easing.out(Easing.back(1.25)));
      spin.value = after(motion.spin.delayMs, 1, motion.spin.ms, Easing.out(Easing.back(1.1)));
      swing.value = withDelay(
        motion.swing.delayMs,
        withSequence(
          ...motion.swing.steps.map((step) =>
            withTiming(step.degrees, { duration: step.ms, easing: Easing.inOut(Easing.quad) }),
          ),
        ),
      );
      shine.value = after(motion.shine.delayMs, 1, motion.shine.ms, Easing.inOut(Easing.cubic));
      badge.value = after(
        motion.badge.delayMs,
        markBadge.r,
        motion.badge.ms,
        Easing.out(Easing.back(1.7)),
      );
      stamp.value = withDelay(
        motion.stamp.delayMs,
        withSequence(
          withTiming(1, { duration: motion.stamp.downMs, easing: Easing.out(Easing.quad) }),
          withTiming(0, { duration: motion.stamp.upMs, easing: Easing.out(Easing.cubic) }),
        ),
      );
      ripple.value = after(motion.ripple.delayMs, 1, motion.ripple.ms);
      check.value = after(motion.check.delayMs, 0, motion.check.ms);
      // The line about the app comes in as the check is drawn, so it lands with the rest.
      tagline.value = after(motion.check.delayMs, 1, motion.check.ms);
      exit.value = after(fadeStart, 1, motion.fadeMs, Easing.in(Easing.cubic));
    }
    // With reduced motion, everything shows at once, so the screen stands still from the start.
    opacity.value = withDelay(
      reduceMotion ? motion.stillMs : fadeStart,
      withTiming(0, { duration: motion.fadeMs, easing: Easing.inOut(Easing.quad) }, (finished) => {
        if (finished === true) scheduleOnRN(launch, true);
      }),
    );
  }, [
    badge,
    check,
    exit,
    grow,
    launch,
    opacity,
    pop,
    reduceMotion,
    ripple,
    shine,
    spin,
    stamp,
    swing,
    tagline,
  ]);

  const coverStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));
  const markStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, pop.value * 3),
    transform: [
      { perspective: 900 },
      { rotateY: `${swing.value.toFixed(2)}deg` },
      { rotate: `${(motion.spin.degrees * (1 - spin.value)).toFixed(2)}deg` },
      {
        scale:
          (popScale * pop.value + (1 - popScale) * grow.value) *
          (1 - motion.stamp.depth * stamp.value) *
          (1 + 0.06 * exit.value),
      },
    ],
  }));
  const taglineStyle = useAnimatedStyle(() => ({
    opacity: tagline.value,
    transform: [{ translateY: 8 * (1 - tagline.value) }],
  }));
  const shadowProps = useAnimatedProps(() => ({ opacity: grow.value }));
  const shineProps = useAnimatedProps(() => ({ x: shineFrom + shineTravel * shine.value }));
  const rippleProps = useAnimatedProps(() => ({
    // The ripple grows to almost twice the badge and thins out as it fades.
    r: markBadge.r * (1 + 0.9 * ripple.value),
    strokeWidth: 2 + markBadge.r * 0.08 * (1 - ripple.value),
    opacity: ripple.value > 0 ? 0.7 * (1 - ripple.value) : 0,
  }));
  const ringProps = useAnimatedProps(() => ({ r: (badge.value * markBadge.ringR) / markBadge.r }));
  const badgeProps = useAnimatedProps(() => ({ r: badge.value }));
  const checkProps = useAnimatedProps(() => ({ strokeDashoffset: check.value }));

  return (
    <Animated.View
      testID="launch-screen"
      style={[styles.cover, coverStyle]}
      onTouchStart={() => {
        launch(true);
      }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {/* The status bar lies on the blue wave, where dark icons read best. */}
      <StatusBar style="dark" />
      <BrandWave
        width={width}
        height={layout.wave.height}
        colour={brandColours.wave}
        line={brandColours.contour}
      />
      <Animated.View
        style={[
          styles.mark,
          { top: layout.mark.top, left: layout.mark.left, width: markSize, height: markSize },
          markStyle,
        ]}
      >
        <Svg width={markSize} height={markSize} viewBox={markViewBox} testID="launch-mark">
          <Defs>
            <RadialGradient id="launch-shadow">
              <Stop offset="0" stopColor={brandColours.shadow} stopOpacity={0.22} />
              <Stop offset="1" stopColor={brandColours.shadow} stopOpacity={0} />
            </RadialGradient>
            <LinearGradient id="launch-shine" x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0" stopColor={brandColours.hologram.cyan} stopOpacity={0} />
              <Stop offset="0.28" stopColor={brandColours.hologram.cyan} stopOpacity={0.55} />
              <Stop offset="0.5" stopColor={brandColours.hologram.pink} stopOpacity={0.6} />
              <Stop offset="0.72" stopColor={brandColours.hologram.gold} stopOpacity={0.6} />
              <Stop offset="1" stopColor={brandColours.hologram.gold} stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <AnimatedEllipse
            cx={512}
            cy={735}
            rx={380}
            ry={90}
            fill="url(#launch-shadow)"
            animatedProps={shadowProps}
          />
          <MarkCard
            gloss={
              <G transform="translate(0 468) skewX(-22) translate(0 -468)">
                <AnimatedRect
                  transform="translate(0 140)"
                  width={240}
                  height={660}
                  fill="url(#launch-shine)"
                  animatedProps={shineProps}
                />
              </G>
            }
          />
          <AnimatedCircle
            cx={markBadge.cx}
            cy={markBadge.cy}
            fill="none"
            stroke={brandColours.ripple}
            animatedProps={rippleProps}
          />
          <AnimatedCircle
            cx={markBadge.cx}
            cy={markBadge.cy}
            fill={brandColours.badgeRing}
            animatedProps={ringProps}
          />
          <AnimatedCircle
            cx={markBadge.cx}
            cy={markBadge.cy}
            fill={brandColours.badge}
            animatedProps={badgeProps}
          />
          <AnimatedPath
            d={markBadge.check}
            stroke={brandColours.check}
            strokeWidth={markBadge.checkWidth}
            strokeDasharray={[markBadge.checkLength, markBadge.checkLength * 2]}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
            animatedProps={checkProps}
          />
        </Svg>
      </Animated.View>
      <View
        testID="brand-wordmark"
        style={[
          styles.wordmark,
          {
            top: layout.wordmark.top,
            left: layout.wordmark.left,
            width: layout.wordmark.width,
            height: layout.wordmark.height,
          },
        ]}
      >
        {wordmarkLetters.map((shape, index) => (
          <RisingLetter
            key={shape.x}
            shape={shape}
            wordmarkWidth={layout.wordmark.width}
            time={letterTime(index, wordmarkLetters.length)}
            reduceMotion={reduceMotion}
          />
        ))}
      </View>
      <SafeAreaView edges={['bottom']} style={styles.taglineArea}>
        <Animated.View style={taglineStyle}>
          <AppText variant="muted" style={styles.tagline} maxFontSizeMultiplier={2}>
            {t('launch.tagline')}
          </AppText>
        </Animated.View>
      </SafeAreaView>
    </Animated.View>
  );
}

/** A letter of the wordmark, which rises into its place at its time. */
function RisingLetter({
  shape,
  wordmarkWidth,
  time,
  reduceMotion,
}: {
  shape: WordmarkLetterShape;
  wordmarkWidth: number;
  time: { start: number; end: number };
  reduceMotion: boolean;
}) {
  const rise = useSharedValue(reduceMotion ? 1 : 0);
  const { start, end } = time;
  useEffect(() => {
    if (!reduceMotion) {
      rise.value = withDelay(
        start,
        withTiming(1, { duration: end - start, easing: Easing.out(Easing.back(1.6)) }),
      );
    }
  }, [end, reduceMotion, rise, start]);
  // The letter rises from below its place, grows a little past its size and settles.
  const riseBy = wordmarkHeight(wordmarkWidth) * letterRise;
  const style = useAnimatedStyle(() => ({
    opacity: Math.min(1, rise.value * 2),
    transform: [{ translateY: riseBy * (1 - rise.value) }, { scale: 0.6 + 0.4 * rise.value }],
  }));
  return (
    <Animated.View
      testID="wordmark-letter"
      style={[styles.letter, { left: letterPlace(shape, wordmarkWidth).left }, style]}
    >
      <WordmarkLetter shape={shape} width={wordmarkWidth} colour={brandColours.wordmark} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  cover: { ...StyleSheet.absoluteFill, backgroundColor: colours.background },
  mark: { position: 'absolute' },
  // A logo reads from left to right in every language.
  wordmark: { position: 'absolute', direction: 'ltr' },
  letter: { position: 'absolute', top: 0 },
  // The line about the app stands at the bottom, above the system's bar.
  taglineArea: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xl,
  },
  tagline: { textAlign: 'center' },
});
