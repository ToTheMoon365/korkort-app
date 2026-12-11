import Check from 'lucide-react-native/icons/check';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '../design/AppText';
import { Icon } from '../design/Icon';
import { colours, minTouchSize, radius, spacing } from '../design/tokens';

interface ExamOverviewProps {
  questionIds: readonly string[];
  /** The learner's answers so far, by question ID. */
  answers: Readonly<Partial<Record<string, string>>>;
  /** The position of the question that the learner came from, counted from 0. */
  current: number;
  onOpen: (index: number) => void;
}

/**
 * Every question of the exam by its number, so that the learner can go to
 * any question and change its answer (SWR-APP-019). An answered question
 * has a check mark as well as a filled background, so that colour is not the
 * only sign (WCAG 1.4.1), and a screen reader says whether it is answered.
 */
export function ExamOverview({ questionIds, answers, current, onOpen }: ExamOverviewProps) {
  const { t } = useTranslation();
  return (
    <View style={styles.grid}>
      {questionIds.map((id, index) => {
        const answered = answers[id] !== undefined;
        const number = index + 1;
        return (
          <Pressable
            key={id}
            accessibilityRole="button"
            accessibilityLabel={t(answered ? 'exam.questionAnswered' : 'exam.questionOpen', {
              number,
            })}
            onPress={() => {
              onOpen(index);
            }}
            testID={`overview-${String(number)}`}
            style={({ pressed }) => [
              styles.cell,
              answered ? styles.answered : styles.open,
              index === current && styles.current,
              pressed && styles.pressed,
            ]}
          >
            <AppText style={[styles.number, answered && styles.answeredNumber]}>
              {String(number)}
            </AppText>
            {answered && <Icon icon={Check} colour={colours.onAccent} />}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.s,
  },
  cell: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    minWidth: 64,
    minHeight: minTouchSize,
    paddingHorizontal: spacing.xs,
    borderRadius: radius,
    borderWidth: 2,
  },
  open: {
    borderColor: colours.divider,
    backgroundColor: colours.background,
  },
  answered: {
    borderColor: colours.accent,
    backgroundColor: colours.accent,
  },
  current: {
    borderColor: colours.text,
  },
  pressed: {
    opacity: 0.85,
  },
  number: {
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  answeredNumber: {
    color: colours.onAccent,
  },
});
