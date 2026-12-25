import { useRef } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';

import { AppText } from '../design/AppText';

import { evenLines } from './stepLayout';

/**
 * Invisible copies of the titles of steps that follow each other, such as S02
 * and S03, which measure the widest of them in the language of the app. Each
 * step sizes the picture beside its title by it, so that the envelope has the
 * same size and place in all, and the flow from one step to the next keeps it
 * where it was. The questions of S31 do the same with the ring around the
 * learner's card.
 */
export function WidestTitle({
  onWidth,
  titles,
}: {
  onWidth: (width: number) => void;
  titles: readonly string[];
}) {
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
