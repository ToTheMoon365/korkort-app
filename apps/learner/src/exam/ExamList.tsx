import type { SubmittedExam } from '@teoriproffs/local-store';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { dateOf, dayAndMonth } from '../dates';
import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { FoldRow } from '../design/FoldRow';
import { PassBar } from '../design/PassBar';
import { colours, fontSizes, meaningColours } from '../design/tokens';
import { BarRow, WhiteCard, whiteTrack } from '../design/WhiteCard';
import { useLanguage } from '../i18n/LanguageProvider';

import { examLook } from './examLook';
import { examMinutes, foldList } from './exams';
import { VerdictMark } from './VerdictMark';

interface ExamListProps {
  /** The learner's exams, the newest first. */
  exams: readonly SubmittedExam[];
  /** The right answers that an exam needs now, which the legend of the tick names. */
  passMark: number;
  /** Whether the exams under the fold show. */
  open: boolean;
  onToggle: () => void;
  onExam: (examId: string) => void;
}

/**
 * Dina prov on Prov (S33, SWR-APP-242): each exam with its day, its minutes
 * and its score on a bar, whose ticks stand under each other, so that the bars
 * show the way towards the pass mark. A passed exam has a check beside its
 * score. From the fifth exam on, the list folds after the three newest.
 */
export function ExamList({ exams, passMark, open, onToggle, onExam }: ExamListProps) {
  const { t } = useTranslation();
  const { shown, folded } = foldList(exams);
  const row = (exam: SubmittedExam) => (
    <ExamRow
      key={exam.id}
      exam={exam}
      onPress={() => {
        onExam(exam.id);
      }}
    />
  );
  return (
    <WhiteCard
      title={t('exam.page.exams')}
      legend={{
        text: t('exam.page.passLegend', { passMark }),
        spoken: t('exam.page.passSpoken', { passMark }),
      }}
      padded
      testID="exam-list"
    >
      {shown.map(row)}
      {folded.length === 0 ? null : (
        <>
          {open ? (
            <Animated.View entering={FadeIn.duration(180)}>{folded.map(row)}</Animated.View>
          ) : null}
          <FoldRow
            open={open}
            more={t('exam.page.allExams', { number: exams.length })}
            fewer={t('exam.page.fewer')}
            onToggle={onToggle}
            testID="exam-list-fold"
          />
        </>
      )}
    </WhiteCard>
  );
}

function ExamRow({ exam, onPress }: { exam: SubmittedExam; onPress: () => void }) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const fit = useFit();
  const { correctScored: correct, scored, passMark, passed } = exam;
  const day = dayAndMonth(dateOf(new Date(exam.submittedAt)), language);
  const minutes = examMinutes(exam);
  return (
    <BarRow
      name={
        <View style={[styles.name, { gap: 8 * fit }]}>
          <AppText style={styles.day}>{day}</AppText>
          <AppText style={styles.minutes}>{t('plan.session.minutes', { minutes })}</AppText>
        </View>
      }
      meter={
        <>
          <PassBar
            share={correct / scored}
            pass={passMark / scored}
            style={styles.bar}
            testID={`exam-bar-${exam.id}`}
          />
          <View style={[styles.score, { minWidth: 82 * fit, gap: 5 * fit }]}>
            {passed ? <VerdictMark passed size={16} /> : null}
            <AppText
              style={[
                styles.scoreText,
                { color: (passed ? meaningColours.good : meaningColours.gap).ink },
              ]}
            >
              {t('exam.page.scoreOf', { correct, scored })}
            </AppText>
          </View>
        </>
      }
      spoken={t('exam.page.examSpoken', {
        day,
        outcome: t(passed ? 'exam.passed' : 'exam.failed'),
        correct,
        scored,
        minutes: t('exam.minutes', { count: minutes }),
      })}
      ink={examLook.ink}
      onPress={onPress}
      testID={`exam-row-${exam.id}`}
    />
  );
}

const styles = StyleSheet.create({
  name: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  day: {
    flexShrink: 1,
    fontSize: fontSizes.body,
    lineHeight: 22,
    fontWeight: '600',
  },
  minutes: {
    color: colours.mutedText,
    fontSize: 14,
    lineHeight: 20,
  },
  bar: {
    flex: 1,
    backgroundColor: whiteTrack,
  },
  score: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  scoreText: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '600',
  },
});
