import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';

import { AppText } from '../design/AppText';

import { evenLines } from './stepLayout';

/**
 * Invisible copies of the titles of S02 and S03, which measure the wider of
 * the two in the language of the app. Both steps size the picture beside the
 * title by it, so that the envelope has the same size and place in both, and
 * the flow from one step to the other keeps it where it was. The questions of
 * S31 measure their titles in the same way, so that the ring with the
 * learner's card stands still from question to question.
 */
export function WidestTitle({
  onWidth,
  titles: others,
}: {
  onWidth: (width: number) => void;
  /** Other titles to measure instead of those of S02 and S03, such as the questions of S31. */
  titles?: readonly string[];
}) {
  const { t } = useTranslation();
  const titles = others ?? [t('signIn.title'), t('signIn.codeTitle')];
  const widths = useRef(titles.map(() => 0));
  return (
    <View
      style={styles.copies}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {titles.map((title, index) => (
        <AppText
          key={title}
          variant="display"
          style={styles.copy}
          onLayout={(event: LayoutChangeEvent) => {
            widths.current[index] = event.nativeEvent.layout.width;
            onWidth(Math.max(...widths.current));
          }}
          {...evenLines}
        >
          {title}
        </AppText>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  // As wide as the content, so that a copy wraps where the title would.
  copies: {
    position: 'absolute',
    top: 0,
    start: 0,
    end: 0,
    opacity: 0,
  },
  // As wide as its longest line, as the title.
  copy: {
    position: 'absolute',
    top: 0,
    start: 0,
  },
});
