import { LocaleProvider, Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { LockProvider } from '../src/access/LockProvider';
import { AccountProvider } from '../src/account/AccountProvider';
import { useTypeface } from '../src/design/fonts';
import { ExamPrompt } from '../src/exam/ExamPrompt';
import { homeStaysUnder } from '../src/home/homeFrame';
import { LanguageProvider, useLanguage } from '../src/i18n/LanguageProvider';
import { LaunchCover } from '../src/launch/LaunchCover';
import { StudyPackageProvider } from '../src/practice/StudyPackageProvider';
import { StartPrompts } from '../src/prompts/StartPrompts';
import { StoreProvider } from '../src/store/StoreProvider';
import { StudyClockProvider } from '../src/studyTime/StudyClockProvider';
import { SyncProvider } from '../src/sync/SyncProvider';
import { TelemetryProvider } from '../src/telemetry/TelemetryProvider';
import { UpdatesProvider } from '../src/updates/UpdatesProvider';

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

/** Whether a page was opened from the head of Home, which says so in its address. */
function isFromHome(params: object | undefined): boolean {
  return params !== undefined && 'from' in params && params.from === 'home';
}

/**
 * The screens follow the reading direction of the interface language: a new
 * screen slides in from the end edge, which is the left edge in Arabic
 * (SWR-APP-060, motion rule 10 in the tools landscape). The search of the
 * road signs fades in, because its field takes the place of the magnifier in
 * the bar of the page below (S18). Framsteg opened from the head of Home
 * makes its own way in, because it grows out of that head (C57), and on
 * Android it lets Home through, so that Home stays drawn under it.
 */
function Navigator() {
  const { direction } = useLanguage();
  return (
    <LocaleProvider direction={direction}>
      <StatusBar style="dark" />
      <Stack
        screenOptions={({ route }) => {
          const grows = route.name === 'progress' && isFromHome(route.params);
          return {
            headerShown: false,
            presentation: grows && homeStaysUnder ? 'transparentModal' : 'card',
            animation: grows
              ? 'none'
              : route.name === 'signs/search'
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
