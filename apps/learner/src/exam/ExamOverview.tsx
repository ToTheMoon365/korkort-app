import type { StoredExam } from '@kortklar/local-store';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet } from 'react-native';

import { BookFooter } from '../book/BookFooter';
import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { examPress } from '../design/haptics';
import { colours, pageMargin, spacing } from '../design/tokens';

import { AnswerSheet } from './AnswerSheet';

interface ExamOverviewProps {
  exam: StoredExam;
  /** The place of the question that the learner came from, counted from 0. */
  current: number;
  /** The places of the questions without an answer that the learner can still answer, in their order. */
  toAnswer: readonly number[];
  onOpen: (index: number) => void;
  /** Asks whether to submit the exam. */
  onSubmit: () => void;
  /** Tells whether the page has scrolled under the top of the screen. */
  onScrolled: (scrolled: boolean) => void;
}

/**
 * The page of the overview of an exam in progress (S13, D-184), under the bar
 * and the clock that it shares with the question: how many questions have no
 * answer, and the answer sheet, from which the learner goes to any question
 * (SWR-APP-019) and which shows the marked ones (SWR-APP-247). The button is
 * the next good step: the first question without an answer, with Lämna in
 * provet quiet over it, and Lämna in provet once none is left (SWR-APP-248).
 */
export function ExamOverview({
  exam,
  current,
  toAnswer,
  onOpen,
  onSubmit,
  onScrolled,
}: ExamOverviewProps) {
  const { t } = useTranslation();
  const fit = useFit();
  const left = exam.questionIds.filter((id) => exam.answers[id] === undefined).length;
  const marked = new Set(exam.marked);
  const [next] = toAnswer;

  function standing(): string {
    if (left === 0) {
      return marked.size === 0
        ? t('exam.during.everyAnswer')
        : t('exam.during.onlyMarked', { count: marked.size });
    }
    const open = t('exam.during.open', { count: left });
    return marked.size === 0
      ? t('exam.during.openOnly', { open })
      : t('exam.during.openAndMarked', {
          open,
          marked: t('exam.during.alsoMarked', { count: marked.size }),
        });
  }

  const submit = examPress(onSubmit);

  const questions = exam.questionIds.map((id, index) => {
    const answered = exam.answers[id] !== undefined;
    const question = t(answered ? 'exam.questionAnswered' : 'exam.questionOpen', {
      number: index + 1,
    });
    return {
      id,
      state: answered ? ('answered' as const) : ('open' as const),
      marked: marked.has(id),
      spoken: marked.has(id) ? t('exam.during.markedSpoken', { question }) : question,
    };
  });

  return (
    <>
      <ScrollView
        onScroll={(event) => {
          onScrolled(event.nativeEvent.contentOffset.y > 0);
        }}
        scrollEventThrottle={32}
        contentContainerStyle={{
          paddingHorizontal: pageMargin * fit,
          paddingTop: spacing.s * fit,
          paddingBottom: spacing.l * fit,
        }}
      >
        <AppText style={styles.text} testID="overview-text">
          {`${standing()}\n${t('exam.during.goTo')}`}
        </AppText>
        <AnswerSheet
          questions={questions}
          legend={[
            { state: 'answered', name: t('exam.during.legendAnswered') },
            { state: 'open', name: t('exam.during.legendOpen') },
            { state: 'marked', name: t('exam.during.legendMarked') },
          ]}
          current={current}
          onOpen={onOpen}
        />
      </ScrollView>
      {next === undefined ? (
        <BookFooter label={t('exam.submit')} onPress={submit} testID="submit-exam" />
      ) : (
        <BookFooter
          label={t('exam.during.answerLeft', { count: toAnswer.length })}
          onPress={examPress(() => {
            onOpen(next);
          })}
          link={{ label: t('exam.submit'), onPress: submit, testID: 'submit-exam' }}
          testID="answer-left"
        />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  text: {
    color: colours.mutedText,
  },
});
