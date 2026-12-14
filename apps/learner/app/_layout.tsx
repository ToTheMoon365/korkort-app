import { LocaleProvider, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { AccountProvider } from '../src/account/AccountProvider';
import { useTypeface } from '../src/design/fonts';
import { LanguageProvider, useLanguage } from '../src/i18n/LanguageProvider';
import { StudyPackageProvider } from '../src/practice/StudyPackageProvider';
import { StartPrompts } from '../src/prompts/StartPrompts';
import { StoreProvider } from '../src/store/StoreProvider';
import { SyncProvider } from '../src/sync/SyncProvider';
import { TelemetryProvider } from '../src/telemetry/TelemetryProvider';
import { UpdatesProvider } from '../src/updates/UpdatesProvider';

/**
 * Gesture Handler needs its root view around every screen that has gestures,
 * such as the image zoom (ADR-011). The screens wait for the typeface, which
 * loads in a moment from the app itself (ADR-012).
 */
export default function RootLayout() {
  const typefaceReady = useTypeface();
  if (!typefaceReady) return null;
  return (
    <GestureHandlerRootView style={styles.root}>
      <UpdatesProvider>
        <StoreProvider>
          <TelemetryProvider>
            <StudyPackageProvider>
              <LanguageProvider>
                <AccountProvider>
                  <SyncProvider>
                    <Navigator />
                    <StartPrompts />
                  </SyncProvider>
                </AccountProvider>
              </LanguageProvider>
            </StudyPackageProvider>
          </TelemetryProvider>
        </StoreProvider>
      </UpdatesProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});

/**
 * The screens follow the reading direction of the interface language: a new
 * screen slides in from the end edge, which is the left edge in Arabic
 * (SWR-APP-060, motion rule 10 in the tools landscape).
 */
function Navigator() {
  const { direction } = useLanguage();
  return (
    <LocaleProvider direction={direction}>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerShown: false,
          animation: direction === 'rtl' ? 'slide_from_left' : 'slide_from_right',
        }}
      />
    </LocaleProvider>
  );
}
