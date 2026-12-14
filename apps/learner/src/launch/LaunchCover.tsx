// The launch screen (S29, SWR-APP-150). From the first frame of a cold
// start, the native splash screen of expo-splash-screen shows the licence
// card of the brand mark on brand blue (app.json). When the app has rendered,
// this cover takes its place with the same card at the same size, so the
// learner sees no jump. The green badge pops up on the card, the check draws
// itself on the badge, and the cover fades into the first screen, which has
// rendered below it from the start: the app is ready. A tap skips it, and
// with reduced motion the check shows at once and the cover only fades
// (motion rules 6 and 8 in the tools landscape).
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { createContext, use, useEffect, useState, type ReactNode } from 'react';
import { StyleSheet, useColorScheme } from 'react-native';
import Animated, {
  Easing,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import { MarkCard, markBadge, markViewBox } from '../design/BrandMark';
import { brandColours, launchColours } from '../design/tokens';

/**
 * The width and height of the mark in dp. app.json gives the native splash
 * screen the same imageWidth, and assets/launch-mark.png draws the same card
 * in the same box. The card reaches 0.39 of the width from the centre, 78 dp,
 * inside the circle of 96 dp that Android 12 and later show of the image.
 */
export const markSize = 200;

/** The badge pops up and settles, the check draws itself, and the cover fades: 0.67 s in all. */
const motion = {
  badge: { ms: 280 },
  check: { delayMs: 120, ms: 260 },
  fade: { delayMs: 470, ms: 200 },
} as const;

/** The check is hidden while its dash lies before its start, round cap and all. */
const checkHidden = markBadge.checkLength + markBadge.checkWidth;

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const AnimatedPath = Animated.createAnimatedComponent(Path);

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
  const colours = launchColours[useColorScheme() === 'dark' ? 'dark' : 'light'];
  const reduceMotion = useReducedMotion();
  const badgeRadius = useSharedValue(reduceMotion ? markBadge.r : 0);
  const checkOffset = useSharedValue(reduceMotion ? 0 : checkHidden);
  const opacity = useSharedValue(1);

  useEffect(() => {
    // The cover shows what the native splash screen shows, so that can go now.
    SplashScreen.hide();
    if (!reduceMotion) {
      badgeRadius.value = withTiming(markBadge.r, {
        duration: motion.badge.ms,
        easing: Easing.out(Easing.back(1.7)),
      });
      checkOffset.value = withDelay(
        motion.check.delayMs,
        withTiming(0, { duration: motion.check.ms, easing: Easing.out(Easing.cubic) }),
      );
    }
    opacity.value = withDelay(
      reduceMotion ? 0 : motion.fade.delayMs,
      withTiming(0, { duration: motion.fade.ms }, (finished) => {
        if (finished === true) scheduleOnRN(launch, true);
      }),
    );
  }, [badgeRadius, checkOffset, launch, opacity, reduceMotion]);

  const coverStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));
  const badgeProps = useAnimatedProps(() => ({ r: badgeRadius.value }));
  const checkProps = useAnimatedProps(() => ({ strokeDashoffset: checkOffset.value }));

  return (
    <Animated.View
      testID="launch-screen"
      style={[
        StyleSheet.absoluteFill,
        styles.cover,
        { backgroundColor: colours.background },
        coverStyle,
      ]}
      onTouchStart={() => {
        launch(true);
      }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <StatusBar style="light" />
      <Svg width={markSize} height={markSize} viewBox={markViewBox} testID="launch-mark">
        <MarkCard />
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
  );
}

const styles = StyleSheet.create({
  cover: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
