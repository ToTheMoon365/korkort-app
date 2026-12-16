import { StyleSheet, Text, type StyleProp, type TextProps, type TextStyle } from 'react-native';

import { useLanguage } from '../i18n/LanguageProvider';
import type { Direction } from '../i18n/languages';

import { colours, fontFamily, fontSizes, lineHeightFor } from './tokens';

/**
 * The text styles of the type scale (design language): a display title, a
 * title per screen, the text of a question, body text, the label of a button
 * or a field, and small text in the muted colour.
 */
type Variant = 'display' | 'title' | 'question' | 'body' | 'label' | 'muted';

interface AppTextProps extends TextProps {
  variant?: Variant;
}

/**
 * A text of the interface, in the interface language. It is written in the
 * direction of that language, and it follows the system text size.
 */
export function AppText({ variant = 'body', style, ...props }: AppTextProps) {
  const { direction } = useLanguage();
  return <Text style={textStyle([styles[variant], style], direction)} {...props} />;
}

/**
 * A text style written in a direction, with the line height of its font size
 * in that script unless the style sets one. A text whose size a screen
 * changes so keeps room for its letters, also in Arabic.
 */
export function textStyle(style: StyleProp<TextStyle>, direction: Direction): TextStyle {
  const flat: TextStyle = StyleSheet.flatten(style) ?? {};
  return {
    writingDirection: direction,
    ...flat,
    lineHeight: flat.lineHeight ?? lineHeightFor(flat.fontSize ?? fontSizes.body, direction),
  };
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
  question: {
    color: colours.text,
    fontFamily,
    fontSize: fontSizes.question,
  },
  body: {
    color: colours.text,
    fontFamily,
    fontSize: fontSizes.body,
  },
  label: {
    color: colours.text,
    fontFamily,
    fontSize: fontSizes.body,
    fontWeight: '600',
  },
  muted: {
    color: colours.mutedText,
    fontFamily,
    fontSize: fontSizes.small,
  },
});
