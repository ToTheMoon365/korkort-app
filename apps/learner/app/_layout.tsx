import { LocaleProvider, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { LanguageProvider, useLanguage } from '../src/i18n/LanguageProvider';
import { StudyPackageProvider } from '../src/practice/StudyPackageProvider';
import { StoreProvider } from '../src/store/StoreProvider';

export default function RootLayout() {
  return (
    <StoreProvider>
      <StudyPackageProvider>
        <LanguageProvider>
          <Navigator />
        </LanguageProvider>
      </StudyPackageProvider>
    </StoreProvider>
  );
}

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
