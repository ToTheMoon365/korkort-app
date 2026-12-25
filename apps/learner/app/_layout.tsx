import { LocaleProvider, Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { LockProvider } from '../src/access/LockProvider';
import { AccountProvider } from '../src/account/AccountProvider';
import { useTypeface } from '../src/design/fonts';
import { ExamPrompt } from '../src/exam/ExamPrompt';
import { pageStaysUnder } from '../src/home/homeFrame';
import { LanguageProvider, useLanguage } from '../src/i18n/LanguageProvider';
import { LaunchCover } from '../src/launch/LaunchCover';
import { StudyPackageProvider } from '../src/practice/StudyPackageProvider';
import { StartPrompts } from '../src/prompts/StartPrompts';
import { StoreProvider } from '../src/store/StoreProvider';
import { StudyClockProvider } from '../src/studyTime/StudyClockProvider';
import { SyncProvider } from '../src/sync/SyncProvider';
import { TelemetryProvider } from '../src/telemetry/TelemetryProvider';
import { UpdatesProvider } from '../src/updates/UpdatesProvider';

// A tester moves the day of a development build (SWR-APP-342), and nothing may
// read the time before that. No release contains it (SWR-APP-335).
if (__DEV__) {
  /* eslint-disable @typescript-eslint/no-require-imports -- an import would put it into every build */
  const { startTester } = require('../src/tester/start') as typeof import('../src/tester/start');
  /* eslint-enable @typescript-eslint/no-require-imports */
  startTester();
}

// The native splash screen stays until the launch screen has rendered and
// hides it (S29). It fades out in 0.2 s, so the brand wave of the launch
// screen shows softly on the same background. Android always fades it, and
// iOS fades it with this option.
void SplashScreen.preventAutoHideAsync();
SplashScreen.setOptions({ duration: 200, fade: true });

/**
 * Gesture Handler needs its root view around every screen that has gestures,
 * such as the image zoom (ADR-011). The launch screen covers the app until
 * its first screen shows (SWR-APP-150). The language comes before it, so
 * that its line about the app is in the interface language from the first
 * frame. The typeface comes first of all: until it has loaded from the app
 * itself, the native splash screen stays, so that no text changes its font
 * (ADR-012).
 */
export default function RootLayout() {
  const typefaceReady = useTypeface();
  if (!typefaceReady) return null;
  return (
    <GestureHandlerRootView style={styles.root}>
      <LanguageProvider>
        <LaunchCover>
          <UpdatesProvider>
            <StoreProvider>
              <TelemetryProvider>
                <StudyPackageProvider>
                  <AccountProvider>
                    <SyncProvider>
                      <StudyClockProvider>
                        <LockProvider>
                          <Navigator />
                        </LockProvider>
                        <ExamPrompt />
                        <StartPrompts />
                      </StudyClockProvider>
                    </SyncProvider>
                  </AccountProvider>
                </StudyPackageProvider>
              </TelemetryProvider>
            </StoreProvider>
          </UpdatesProvider>
        </LaunchCover>
      </LanguageProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});

/** The pages that grow out of the head of Home (C57). */
const growing: ReadonlySet<string> = new Set(['progress', 'settings']);

/** Whether a page was opened from another, which says so in its address. */
function isFrom(page: 'home' | 'settings', params: object | undefined): boolean {
  return params !== undefined && 'from' in params && params.from === page;
}

/** Whether a page fades in over the one below, whose bar stands still in it. */
function fades(name: string, params: object | undefined): boolean {
  return (
    name === 'signs/search' ||
    name === 'open-source' ||
    (name === 'legal' && isFrom('settings', params))
  );
}

/**
 * The screens follow the reading direction of the interface language: a new
 * screen slides in from the end edge, which is the left edge in Arabic
 * (SWR-APP-060, motion rule 10 in the tools landscape). The search of the
 * road signs fades in, because its field takes the place of the magnifier in
 * the bar of the page below (S18), and so do the texts at the foot of the
 * settings, which have the same slim bar (S26, S27). Framsteg and the settings
 * opened from the head of Home make their own way in, because they grow out of
 * that head (C57). On Android all of these let the page below through, so that
 * it stays drawn under them.
 */
function Navigator() {
  const { direction } = useLanguage();
  return (
    <LocaleProvider direction={direction}>
      <StatusBar style="dark" />
      <Stack
        screenOptions={({ route }) => {
          const grows = growing.has(route.name) && isFrom('home', route.params);
          const fadesIn = fades(route.name, route.params);
          return {
            headerShown: false,
            presentation: (grows || fadesIn) && pageStaysUnder ? 'transparentModal' : 'card',
            animation: grows
              ? 'none'
              : fadesIn
                ? 'fade'
                : direction === 'rtl'
                  ? 'slide_from_left'
                  : 'slide_from_right',
          };
        }}
      />
    </LocaleProvider>
  );
}
