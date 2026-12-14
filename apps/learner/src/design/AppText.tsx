import { StyleSheet, Text, type TextProps, type TextStyle } from 'react-native';

import { useLanguage } from '../i18n/LanguageProvider';

import { colours, fontFamily, fontSizes, lineHeightFor } from './tokens';

/**
 * The text styles of the interface (design language, section 5): a display
 * title for the welcome screen only, a title per screen, headings of
 * sections, body text and muted secondary text.
 */
type Variant = 'display' | 'title' | 'heading' | 'body' | 'muted';

interface AppTextProps extends TextProps {
  variant?: Variant;
}

/**
 * A text of the interface, in the interface language. It is written in the
 * direction of that language, and it follows the system text size.
 */
export function AppText({ variant = 'body', style, ...props }: AppTextProps) {
  const { direction } = useLanguage();
  return (
    <Text
      style={[withLineHeight([styles[variant], style]), { writingDirection: direction }]}
      {...props}
    />
  );
}

/**
 * The style with the line height of its font size, unless it sets one, so
 * that a text whose size a screen changes keeps room for its letters.
 */
export function withLineHeight(style: TextProps['style']): TextStyle {
  const flat: TextStyle = StyleSheet.flatten(style) ?? {};
  return { ...flat, lineHeight: flat.lineHeight ?? lineHeightFor(flat.fontSize ?? fontSizes.body) };
}

const styles = StyleSheet.create({
  display: {
    color: colours.text,
    fontFamily,
    fontSize: fontSizes.display,
    fontWeight: '600',
  },
  title: {
    color: colours.text,
    fontFamily,
    fontSize: fontSizes.title,
    fontWeight: '600',
  },
  heading: {
    color: colours.text,
    fontFamily,
    fontSize: fontSizes.heading,
    fontWeight: '600',
  },
  body: {
    color: colours.text,
    fontFamily,
    fontSize: fontSizes.body,
  },
  muted: {
    color: colours.mutedText,
    fontFamily,
    fontSize: fontSizes.small,
  },
});
