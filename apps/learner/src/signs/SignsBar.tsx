// The bar at the top of the pages of Vägmärken: back, the part's tag, and on
// S18 the search at the end.
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { BookBar, PartTag } from '../book/BookBar';
import { partColours } from '../home/parts';
import { QuestionTop } from '../practice/QuestionTop';

const look = partColours.signs;

interface SignsBarProps {
  scrolled: boolean;
  onBack: () => void;
  /** The round tool at the end of the bar. */
  tool?: ReactNode;
}

export function SignsBar({ scrolled, onBack, tool }: SignsBarProps) {
  const { t } = useTranslation();
  return (
    <BookBar kind="back" scrolled={scrolled} onPress={onBack}>
      <QuestionTop
        heading={
          <View style={styles.tag}>
            <PartTag label={t('home.parts.signs')} pill={look.pill} ink={look.ink} />
          </View>
        }
        tools={tool}
      />
    </BookBar>
  );
}

const styles = StyleSheet.create({
  tag: {
    alignItems: 'flex-start',
  },
});
