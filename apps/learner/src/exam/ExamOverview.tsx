import type { StoredExam } from '@kortklar/local-store';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet } from 'react-native';

import { BookBar } from '../book/BookBar';
import { BookFooter } from '../book/BookFooter';
import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { colours, pageMargin, partSizes, spacing } from '../design/tokens';
import { QuestionTop, topType } from '../practice/QuestionTop';

import { AnswerSheet } from './AnswerSheet';
import { RemainingTime } from './RemainingTime';

interface ExamOverviewProps {
  exam: StoredExam;
  remainingMs: number;
  /** The place of the question that the learner came from, counted from 0. */
  current: number;
  /** The places of the questions without an answer that the learner can still answer, in their order. */
  toAnswer: readonly number[];
  onOpen: (index: number) => void;
  /** Goes back to the question. */
  onBack: () => void;
  /** Asks whether to submit the exam. */
  onSubmit: () => void;
}

/**
 * The overview of an exam in progress (S13, D-184): how many questions have
 * an answer, and the answer sheet, from which the learner goes to any
 * question (SWR-APP-019) and which shows the marked ones (SWR-APP-247). The
 * button is the next good step: the first question without an answer, with
 * Lämna in provet quiet over it, and Lämna in provet once none is left
 * (SWR-APP-248).
 */
export function ExamOverview({
  exam,
  remainingMs,
  current,
  toAnswer,
  onOpen,
  onBack,
  onSubmit,
}: ExamOverviewProps) {
  const { t } = useTranslation();
  const fit = useFit();
  const [scrolled, setScrolled] = useState(false);
  const total = exam.questionIds.length;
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
      <BookBar kind="back" onPress={onBack} scrolled={scrolled}>
        <QuestionTop
          heading={
            <>
              <AppText accessibilityRole="header" numberOfLines={1} style={topType.title}>
                {t('exam.overview')}
              </AppText>
              <RemainingTime remainingMs={remainingMs} />
            </>
          }
        />
      </BookBar>
      <ScrollView
        onScroll={(event) => {
          setScrolled(event.nativeEvent.contentOffset.y > 0);
        }}
        scrollEventThrottle={32}
        contentContainerStyle={{
          paddingHorizontal: pageMargin * fit,
          paddingTop: 14 * fit,
          paddingBottom: spacing.l * fit,
        }}
      >
        <AppText
          accessibilityRole="header"
          numberOfLines={1}
          adjustsFontSizeToFit
          style={styles.title}
          testID="answered-count"
        >
          {t('exam.during.answeredOf', { answered: total - left, total })}
        </AppText>
        <AppText style={[styles.subtitle, { marginTop: spacing.xs * fit }]} testID="overview-text">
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
        <BookFooter label={t('exam.submit')} onPress={onSubmit} testID="submit-exam" />
      ) : (
        <BookFooter
          label={t('exam.during.answerLeft', { count: toAnswer.length })}
          onPress={() => {
            onOpen(next);
          }}
          link={{ label: t('exam.submit'), onPress: onSubmit, testID: 'submit-exam' }}
          testID="answer-left"
        />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  title: {
    fontSize: partSizes.page,
    fontWeight: '600',
  },
  subtitle: {
    color: colours.mutedText,
  },
});
