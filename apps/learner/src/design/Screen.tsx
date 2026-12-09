import type { ReactNode } from 'react';
import { StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useLanguage } from '../i18n/LanguageProvider';

import { colours, spacing } from './tokens';

/**
 * The root of every screen. It lays the screen out in the reading direction
 * of the interface language, so that with Arabic every row, margin and edge
 * is mirrored (SWR-APP-060). Layouts use start and end, never left and right.
 */
export function Screen({ children }: { children: ReactNode }) {
  const { direction } = useLanguage();
  return (
    <SafeAreaView testID="screen" style={[styles.screen, { direction }]}>
      {children}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colours.background,
    paddingHorizontal: spacing.m,
  },
});
