import LayoutGrid from 'lucide-react-native/icons/layout-grid';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { PressGround } from '../design/PressGround';
import { minTouchSize, spacing } from '../design/tokens';
import { topType } from '../practice/QuestionTop';

import { examLook } from './examLook';

/**
 * How far the way to the overview takes touches over its words, up past the
 * title, and under them, in dp at a fit of 1. With the line itself, it is a
 * target of 48 dp.
 */
const reach = { over: 26, under: 5 };

interface QuestionHeadingProps {
  /** The question's place in the exam, such as Fråga 12 av 70. */
  title: string;
  /** What stands under it in small type: Översikt, or where the learner is. */
  line: string;
  /** What a tap does, for screen readers, when the line does not say it. */
  hint?: string;
  /** Opens the overview. Without it, another button of the page leads there, and the line is only read. */
  onOverview: (() => void) | undefined;
}

/**
 * What the top of a question says in an exam (S12) and in its review (S15):
 * its place in the exam, and under it the way to the overview, with the grid
 * that stands for the overview everywhere (D-187). A tap anywhere on the
 * heading opens it. No page has two ways there: on the last question, the
 * button at the bottom is the way, and the line says that it is the last.
 */
export function QuestionHeading({ title, line, hint, onOverview }: QuestionHeadingProps) {
  const fit = useFit();
  const words = (
    <AppText
      numberOfLines={1}
      style={[topType.line, styles.words, { color: examLook.ink }]}
      testID="question-line"
    >
      {line}
    </AppText>
  );
  return (
    <>
      <AppText
        accessibilityRole="header"
        numberOfLines={1}
        adjustsFontSizeToFit
        style={topType.title}
        testID="question-number"
      >
        {title}
      </AppText>
      {onOverview === undefined ? (
        words
      ) : (
        <Pressable
          accessibilityRole="button"
          accessibilityHint={hint}
          onPress={onOverview}
          style={{
            minHeight: minTouchSize * fit,
            marginTop: -reach.over * fit,
            paddingTop: reach.over * fit,
            marginBottom: -reach.under * fit,
            paddingBottom: reach.under * fit,
            marginStart: -spacing.s * fit,
            paddingStart: spacing.s * fit,
          }}
          testID="open-overview"
        >
          {({ pressed }) => (
            <View style={[styles.way, { gap: 5 * fit }]}>
              <PressGround pressed={pressed} start={-8} end={-8} top={-2} bottom={-3} radius={11} />
              <Icon icon={LayoutGrid} colour={examLook.ink} size={13} strokeWidth={2.4} />
              {words}
            </View>
          )}
        </Pressable>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  way: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    maxWidth: '100%',
  },
  words: {
    flexShrink: 1,
  },
});
