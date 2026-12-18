import { StyleSheet, Text, type TextProps } from 'react-native';

import { directionOf, type Language } from '../i18n/languages';

import { textStyle } from './AppText';
import { useFit } from './fit';
import { colours, fontFamily, fontSizes } from './tokens';

interface ContentTextProps extends TextProps {
  /** The language that the text is written in. */
  language: Language;
}

/**
 * A text in a given language, which may differ from the interface language,
 * such as a question that the learner has switched to another language.
 * Arabic text is laid out and written from right to left, so that it is
 * right-aligned also when the interface reads from left to right
 * (SWR-APP-061), and it gets the taller lines of Arabic. Screen readers on
 * iOS read it with a voice for its language.
 */
export function ContentText({ language, style, ...props }: ContentTextProps) {
  const direction = directionOf(language);
  const fit = useFit();
  return (
    <Text
      accessibilityLanguage={language}
      style={textStyle([styles.text, { direction }, style], direction, fit)}
      {...props}
    />
  );
}

const styles = StyleSheet.create({
  text: {
    color: colours.text,
    fontFamily,
    fontSize: fontSizes.body,
  },
});
