// The launch screen (S29, SWR-APP-150). From the first frame of a cold start, the native splash
// screen of expo-splash-screen shows the app's milk white (app.json). When the app has rendered,
// this cover takes its place in the same colour, which fills the whole screen, as the native
// splash screen fades out. Then the logo is drawn in the middle of the screen (D-198): the check
// in one sweep, whose road unrolls towards the horizon while its lines stream towards the viewer,
// and a brush that paints the name below it. The finished logo stands still for 2 s, and then the
// cover fades into the first screen, which has rendered below it from the start on the same
// colour. A short line at the bottom says what the app is for, in the interface language. A tap
// skips it all, and with reduced motion the finished logo shows at once and only fades (motion
// rules 6 and 8 in the tools landscape). The app has only its light appearance until WP-052, so
// the cover has only that too.
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { createContext, use, useEffect, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, useWindowDimensions } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { AppText } from '../design/AppText';
import { colours, spacing } from '../design/tokens';

import { LaunchLogo } from './LaunchLogo';
import { coverAt, launchTimes, sizeAt, taglineAt } from './launchMotion';

/** How wide the logo is on a screen, in dp. */
export function launchLogoWidth(width: number, height: number): number {
  return Math.min(width * 0.76, height * 0.6, 460);
}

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
  // The one clock of the launch screen, in ms. With reduced motion, it starts when the logo is done.
  const start = reduceMotion ? launchTimes.still : 0;
  const clock = useSharedValue<number>(start);

  useEffect(() => {
    // The cover has the colour of the native splash screen, which now fades out over it.
    SplashScreen.hide();
    const end = launchTimes.fade.to;
    clock.value = withTiming(
      end,
      { duration: end - start, easing: Easing.linear },
      (finished?: boolean) => {
        'worklet';
        if (finished === true) scheduleOnRN(launch, true);
      },
    );
  }, [clock, launch, start]);

  const coverStyle = useAnimatedStyle(() => ({ opacity: coverAt(clock.value) }));
  const logoStyle = useAnimatedStyle(() => ({ transform: [{ scale: sizeAt(clock.value) }] }));
  const taglineStyle = useAnimatedStyle(() => {
    const shown = taglineAt(clock.value);
    return { opacity: shown, transform: [{ translateY: 8 * (1 - shown) }] };
  });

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
      <StatusBar style="dark" />
      <Animated.View testID="launch-logo" style={logoStyle}>
        <LaunchLogo clock={clock} width={launchLogoWidth(width, height)} />
      </Animated.View>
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

const styles = StyleSheet.create({
  // The logo stands in the middle of the whole screen. The line at the bottom does not move it.
  cover: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colours.background,
  },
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
