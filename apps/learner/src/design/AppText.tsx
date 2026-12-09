import { StyleSheet, Text, type TextProps } from 'react-native';

import { useLanguage } from '../i18n/LanguageProvider';

import { colours, fontSizes } from './tokens';

type Variant = 'display' | 'title' | 'body' | 'muted';

interface AppTextProps extends TextProps {
  variant?: Variant;
}

/**
 * A text of the interface, in the interface language. It is written in the
 * direction of that language, and it follows the system text size.
 */
export function AppText({ variant = 'body', style, ...props }: AppTextProps) {
  const { direction } = useLanguage();
  return <Text style={[styles[variant], { writingDirection: direction }, style]} {...props} />;
}

const styles = StyleSheet.create({
  display: {
    color: colours.text,
    fontSize: fontSizes.display,
    fontWeight: '700',
  },
  title: {
    color: colours.text,
    fontSize: fontSizes.title,
    fontWeight: '700',
  },
  body: {
    color: colours.text,
    fontSize: fontSizes.body,
  },
  muted: {
    color: colours.mutedText,
    fontSize: fontSizes.small,
  },
});
