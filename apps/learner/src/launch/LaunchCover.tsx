// The launch screen (S29, SWR-APP-150). From the first frame of a cold
// start, the native splash screen of expo-splash-screen shows the app's milk
// background (app.json). When the app has rendered, this cover takes its
// place on the same background with the blue brand wave, which stands
// still, as the native splash screen fades out. Then the brand moment plays
// (D-131, D-132): the licence card pops up small, grows and spins into
// place, a hologram shimmer sweeps over it, the green badge is stamped on
// with a ripple, the check draws itself, the wordmark rises in, and the
// cover fades into the first screen, which has rendered below it from the
// start on the same background. The mark and the wordmark stand on the
// background, never on the wave. A tap skips it, and with reduced motion
// everything shows at once and the cover only fades (motion rules 6 and 8
// in the tools landscape). The app has only its light appearance until
// WP-052, so the cover has only that too, and the background never changes.
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { createContext, use, useEffect, useState, type ReactNode } from 'react';
import { StyleSheet, useWindowDimensions } from 'react-native';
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

import { MarkCard, markBadge, markViewBox } from '../design/BrandMark';
import { BrandWave, waveLayout } from '../design/BrandWave';
import { BrandWordmark, wordmarkHeight } from '../design/BrandWordmark';
import { brandColours, colours } from '../design/tokens';

/** The timeline of the brand moment in ms, 3.3 s in all, which the PO asked for (D-132). */
const motion = {
  pop: { delayMs: 200, ms: 400 },
  grow: { delayMs: 600, ms: 750 },
  spin: { delayMs: 200, ms: 1300, degrees: -150 },
  tilt: { delayMs: 600, degrees: 14, upMs: 350, downMs: 450 },
  shine: { delayMs: 1200, ms: 750 },
  badge: { delayMs: 1800, ms: 400 },
  ripple: { delayMs: 1830, ms: 720 },
  check: { delayMs: 1950, ms: 400 },
  wordmark: { delayMs: 2100, ms: 500 },
  exit: { delayMs: 2900, ms: 400 },
  /** With reduced motion, the whole mark shows this long before the cover fades. */
  stillMs: 1200,
} as const;

/** The card pops up at this share of its full size, then grows. */
const popScale = 0.4;
/** The check is hidden while its dash lies before its start, round cap and all. */
const checkHidden = markBadge.checkLength + markBadge.checkWidth;
/** The hologram band crosses the card from its start to its end, in the card's coordinates. */
const shineFrom = -330;
const shineTravel = 1320;
/** The wordmark's width, as a share of the mark's size. */
const wordmarkShare = 0.56;

/** Where the launch screen places the wave, the mark and the wordmark on a screen, in dp. */
export function launchLayout(width: number, height: number) {
  const wave = waveLayout(width, height);
  // The mark stands in the middle of the background below the wave, and the wordmark below it.
  const below = height - wave.bottom;
  const markSize = Math.min(330, width * 0.85, below * 0.6);
  const markCentre = wave.bottom + below * 0.42;
  const wordmarkWidth = markSize * wordmarkShare;
  return {
    wave,
    mark: { top: markCentre - markSize / 2, left: (width - markSize) / 2, size: markSize },
    wordmark: {
      top: markCentre + markSize * 0.42,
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
  const layout = launchLayout(width, height);
  const markSize = layout.mark.size;

  const pop = useSharedValue(reduceMotion ? 1 : 0);
  const grow = useSharedValue(reduceMotion ? 1 : 0);
  const spin = useSharedValue(reduceMotion ? 1 : 0);
  const tilt = useSharedValue(0);
  const shine = useSharedValue(0);
  const badge = useSharedValue(reduceMotion ? markBadge.r : 0);
  const ripple = useSharedValue(0);
  const check = useSharedValue(reduceMotion ? 0 : checkHidden);
  const rise = useSharedValue(reduceMotion ? 1 : 0);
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
      tilt.value = withDelay(
        motion.tilt.delayMs,
        withSequence(
          withTiming(motion.tilt.degrees, {
            duration: motion.tilt.upMs,
            easing: Easing.out(Easing.quad),
          }),
          withTiming(0, { duration: motion.tilt.downMs, easing: Easing.inOut(Easing.cubic) }),
        ),
      );
      shine.value = after(motion.shine.delayMs, 1, motion.shine.ms, Easing.inOut(Easing.cubic));
      badge.value = after(
        motion.badge.delayMs,
        markBadge.r,
        motion.badge.ms,
        Easing.out(Easing.back(1.7)),
      );
      ripple.value = after(motion.ripple.delayMs, 1, motion.ripple.ms);
      check.value = after(motion.check.delayMs, 0, motion.check.ms);
      rise.value = after(motion.wordmark.delayMs, 1, motion.wordmark.ms);
      exit.value = after(motion.exit.delayMs, 1, motion.exit.ms, Easing.in(Easing.cubic));
    }
    opacity.value = withDelay(
      reduceMotion ? motion.stillMs : motion.exit.delayMs,
      withTiming(0, { duration: motion.exit.ms, easing: Easing.inOut(Easing.quad) }, (finished) => {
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
    rise,
    shine,
    spin,
    tilt,
  ]);

  const coverStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));
  const markStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, pop.value * 3),
    transform: [
      { perspective: 900 },
      { rotateY: `${tilt.value.toFixed(2)}deg` },
      { rotate: `${(motion.spin.degrees * (1 - spin.value)).toFixed(2)}deg` },
      { scale: (popScale * pop.value + (1 - popScale) * grow.value) * (1 + 0.06 * exit.value) },
    ],
  }));
  const wordmarkStyle = useAnimatedStyle(() => ({
    opacity: rise.value,
    transform: [{ translateY: 12 * (1 - rise.value) }],
  }));
  const shadowProps = useAnimatedProps(() => ({ opacity: grow.value }));
  const shineProps = useAnimatedProps(() => ({ x: shineFrom + shineTravel * shine.value }));
  const rippleProps = useAnimatedProps(() => ({
    r: markBadge.r + 140 * ripple.value,
    strokeWidth: 2 + 12 * (1 - ripple.value),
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
      <Animated.View style={[styles.wordmark, { top: layout.wordmark.top }, wordmarkStyle]}>
        <BrandWordmark width={layout.wordmark.width} colour={brandColours.wordmark} />
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  cover: { ...StyleSheet.absoluteFill, backgroundColor: colours.background },
  mark: { position: 'absolute' },
  wordmark: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
});
