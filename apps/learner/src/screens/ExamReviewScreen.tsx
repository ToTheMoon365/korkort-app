import {
  installedRelease,
  sessionAnswers,
  storedExam,
  storedQuestion,
  type Database,
} from '@kortklar/local-store';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View, type ScrollViewInstance } from 'react-native';

import { CoachButton } from '../coach/CoachButton';
import { AppText } from '../design/AppText';
import { BackButton } from '../design/BackButton';
import { Button } from '../design/Button';
import { MessageScreen } from '../design/MessageScreen';
import { Screen } from '../design/Screen';
import { colours, spacing } from '../design/tokens';
import { Feedback } from '../practice/Feedback';
import { QuestionCard } from '../practice/QuestionCard';
import { QuestionLanguageSwitch, useQuestionLanguage } from '../practice/QuestionLanguageSwitch';
import { ReportButton } from '../report/ReportButton';
import { ReadAloudButton } from '../readAloud/ReadAloudButton';
import { readAloudTexts } from '../readAloud/texts';
import { useStore } from '../store/StoreProvider';
import { newActivityId, useStudyActivity } from '../studyTime/StudyClockProvider';

/**
 * Every question of a submitted exam with the learner's stored answer, if
 * any, or only the questions named, such as the mistakes that a step of Din
 * plan practises (SWR-APP-208), when any of them is in the exam.
 */
function reviewOf(
  db: Database,
  examId: string | string[] | undefined,
  only: string | string[] | undefined,
) {
  if (typeof examId !== 'string') return undefined;
  const exam = storedExam(db, examId);
  if (exam?.submittedAt === undefined) return undefined;
  const answers = new Map(sessionAnswers(db, examId).map((event) => [event.questionId, event]));
  const named = new Set(typeof only === 'string' && only !== '' ? only.split(',') : []);
  const shown = exam.questionIds.filter((id) => named.has(id));
  return {
    package: exam.package,
    items: (shown.length > 0 ? shown : exam.questionIds).map((id) => ({
      id,
      question: storedQuestion(db, exam.package, id),
      answer: answers.get(id),
    })),
    provisions: installedRelease(db, exam.package)?.provisions ?? [],
  };
}

/**
 * The review of a submitted exam (SWR-APP-021): every question in the order
 * of the exam, or only those named, with the learner's answer, the correct
 * answer, the explanation and the legal basis, as practice shows them after
 * an answer.
 */
export function ExamReviewScreen() {
  const { t } = useTranslation();
  const db = useStore();
  const router = useRouter();
  const { id, only } = useLocalSearchParams<{ id: string; only?: string }>();
  const [review] = useState(() => reviewOf(db, id, only));
  const [index, setIndex] = useState(0);
  const scroll = useRef<ScrollViewInstance>(null);
  const shown = useQuestionLanguage(review?.items[index]?.question);
  const [activityId] = useState(newActivityId);
  useStudyActivity(
    review === undefined
      ? undefined
      : { package: review.package, activity: 'review', id: activityId },
  );

  if (review === undefined) {
    return <MessageScreen message={t('exam.notFound')} />;
  }

  const { items, provisions } = review;
  const item = items[index];

  function go(to: number) {
    setIndex(to);
    scroll.current?.scrollTo({ y: 0, animated: false });
  }

  const question = item?.question;
  return (
    <Screen>
      <BackButton label={t('common.back')} />
      <ScrollView ref={scroll} contentContainerStyle={styles.content}>
        <AppText variant="muted" testID="question-number">
          {t('exam.questionOf', { number: index + 1, total: items.length })}
        </AppText>
        <QuestionLanguageSwitch question={shown} />
        {question === undefined ? (
          <AppText>{t('exam.missing')}</AppText>
        ) : (
          <>
            <QuestionCard
              question={question}
              language={shown.language}
              selected={undefined}
              answered={item?.answer?.answer}
              revealed
              onOpenImage={() => {
                router.push({
                  pathname: '/image',
                  params: { package: question.package, question: question.id },
                });
              }}
              onSelect={() => undefined}
            />
            <Feedback
              question={question}
              answer={item?.answer}
              language={shown.language}
              provisions={provisions}
              onOpenProvision={(provisionId) => {
                router.push({ pathname: '/practice/provision', params: { id: provisionId } });
              }}
            />
            <CoachButton question={question} language={shown.language} />
            <ReportButton question={question} language={shown.language} />
            <ReadAloudButton
              key={`${question.id}-${shown.language}`}
              {...readAloudTexts(question, shown.language, item?.answer?.answer)}
            />
          </>
        )}
      </ScrollView>
      <View style={styles.actions} testID="action-bar">
        <View style={styles.half}>
          <Button
            variant="secondary"
            label={t('exam.previous')}
            disabled={index === 0}
            onPress={() => {
              go(index - 1);
            }}
            testID="previous"
          />
        </View>
        <View style={styles.half}>
          <Button
            label={t('exam.next')}
            disabled={index === items.length - 1}
            onPress={() => {
              go(index + 1);
            }}
            testID="next"
          />
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.l,
    paddingTop: spacing.m,
    paddingBottom: spacing.l,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.m,
    paddingVertical: spacing.m,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colours.divider,
  },
  half: {
    flex: 1,
  },
});
