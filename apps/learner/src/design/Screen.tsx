import { StatusBar } from 'expo-status-bar';
import type { ReactNode } from 'react';
import { StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useLanguage } from '../i18n/LanguageProvider';

import { colours, spacing } from './tokens';

interface ScreenProps {
  children: ReactNode;
  /**
   * The welcome screen looks like a blue information sign, with light text
   * in the status bar. Every other screen is plain.
   */
  tone?: 'plain' | 'sign';
}

/**
 * The root of every screen (C01). It lays the screen out in the reading
 * direction of the interface language, so that with Arabic every row,
 * margin and edge is mirrored (SWR-APP-060). Layouts use start and end, never
 * left and right. Each screen sets the status bar for its own background, so
 * that the screen on top always wins.
 */
export function Screen({ children, tone = 'plain' }: ScreenProps) {
  const { direction } = useLanguage();
  return (
    <SafeAreaView
      testID="screen"
      style={[styles.screen, tone === 'sign' && styles.sign, { direction }]}
    >
      <StatusBar style={tone === 'sign' ? 'light' : 'dark'} />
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
  sign: {
    backgroundColor: colours.sign,
  },
});
