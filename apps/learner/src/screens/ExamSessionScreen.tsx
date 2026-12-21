import { storedExam, storedQuestion, type StoredExam } from '@kortklar/local-store';
import { Redirect, useLocalSearchParams, usePreventRemove, useRouter } from 'expo-router';
import ArrowLeft from 'lucide-react-native/icons/arrow-left';
import LayoutGrid from 'lucide-react-native/icons/layout-grid';
import type { LucideIcon } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, View, type ScrollViewInstance } from 'react-native';

import { AppText } from '../design/AppText';
import { Button } from '../design/Button';
import { Icon } from '../design/Icon';
import { MessageScreen } from '../design/MessageScreen';
import { Screen } from '../design/Screen';
import { colours, minTouchSize, radius, spacing } from '../design/tokens';
import { ExamOverview } from '../exam/ExamOverview';
import { RemainingTime } from '../exam/RemainingTime';
import { useExamSession } from '../exam/useExamSession';
import { QuestionCard } from '../practice/QuestionCard';
import { QuestionLanguageSwitch, useQuestionLanguage } from '../practice/QuestionLanguageSwitch';
import { ReportButton } from '../report/ReportButton';
import { ReadAloudButton } from '../readAloud/ReadAloudButton';
import { readAloudTexts } from '../readAloud/texts';
import { useStore } from '../store/StoreProvider';
import { useStudyActivity } from '../studyTime/StudyClockProvider';

/**
 * An exam in progress (WP-008): one question at a time with the time left
 * on every screen (SWR-APP-016), no sign of whether an answer is correct
 * (SWR-APP-015), and an overview from which the learner goes to any question
 * (SWR-APP-019). The learner leaves the exam only by submitting it, or when
 * its time runs out (SWR-APP-017), and then sees the result.
 */
export function ExamSessionScreen() {
  const { t } = useTranslation();
  const db = useStore();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [exam] = useState(() => (typeof id === 'string' ? storedExam(db, id) : undefined));

  if (exam === undefined) {
    return <MessageScreen message={t('exam.notFound')} />;
  }
  if (exam.submittedAt !== undefined) {
    return <Redirect href={{ pathname: '/exam/result', params: { id: exam.id } }} />;
  }
  return <Session initial={exam} />;
}

/** The first question without an answer, where an exam continues after a restart. */
function firstOpen(exam: StoredExam): number {
  return Math.max(
    0,
    exam.questionIds.findIndex((questionId) => exam.answers[questionId] === undefined),
  );
}

function Session({ initial }: { initial: StoredExam }) {
  const { t } = useTranslation();
  const db = useStore();
  const router = useRouter();
  const session = useExamSession(initial);
  const { exam } = session;
  const [questions] = useState(
    () => new Map(initial.questionIds.map((id) => [id, storedQuestion(db, initial.package, id)])),
  );
  const [index, setIndex] = useState(() => firstOpen(initial));
  const [view, setView] = useState<'question' | 'overview'>('question');
  const [confirming, setConfirming] = useState(false);
  const scroll = useRef<ScrollViewInstance>(null);
  const submitted = exam.submittedAt !== undefined;

  // The system's back action goes between a question and the overview, where
  // the learner submits, so that an exam is never left by mistake.
  const allowLeaving = usePreventRemove(!submitted, () => {
    setConfirming(false);
    setView((shown) => (shown === 'question' ? 'overview' : 'question'));
  });

  useEffect(() => {
    if (!submitted) return;
    allowLeaving();
    router.replace({ pathname: '/exam/result', params: { id: exam.id } });
  }, [allowLeaving, exam.id, router, submitted]);

  function go(to: number) {
    setIndex(to);
    setView('question');
    setConfirming(false);
    scroll.current?.scrollTo({ y: 0, animated: false });
  }

  const total = exam.questionIds.length;
  const questionId = exam.questionIds[index] ?? '';
  const question = questions.get(questionId);
  const shown = useQuestionLanguage(question);
  const answered = exam.questionIds.filter((id) => exam.answers[id] !== undefined).length;
  useStudyActivity({ package: exam.package, activity: 'exam', id: exam.id, questions: answered });

  return (
    <Screen>
      <View style={styles.bar} testID="exam-bar">
        {view === 'question' ? (
          <BarButton
            icon={LayoutGrid}
            label={t('exam.overview')}
            onPress={() => {
              setView('overview');
            }}
            testID="open-overview"
          />
        ) : (
          <BarButton
            icon={ArrowLeft}
            directional
            label={t('exam.toQuestion')}
            onPress={() => {
              setView('question');
              setConfirming(false);
            }}
            testID="close-overview"
          />
        )}
        <RemainingTime remainingMs={session.remainingMs} />
      </View>

      {view === 'question' ? (
        <>
          <ScrollView ref={scroll} contentContainerStyle={styles.content}>
            <AppText variant="muted" testID="question-number">
              {t('exam.questionOf', { number: index + 1, total })}
            </AppText>
            <QuestionLanguageSwitch question={shown} />
            {question === undefined ? (
              <AppText>{t('exam.missing')}</AppText>
            ) : (
              <>
                <QuestionCard
                  question={question}
                  language={shown.language}
                  selected={exam.answers[questionId]}
                  answered={undefined}
                  onOpenImage={() => {
                    router.push({
                      pathname: '/image',
                      params: { package: question.package, question: question.id },
                    });
                  }}
                  onSelect={(optionId) => {
                    session.answer(questionId, optionId);
                  }}
                />
                <ReportButton question={question} language={shown.language} />
                <ReadAloudButton
                  key={`${question.id}-${shown.language}`}
                  {...readAloudTexts(question, shown.language)}
                />
              </>
            )}
          </ScrollView>
          <View style={[styles.actions, styles.row]} testID="action-bar">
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
              {index < total - 1 ? (
                <Button
                  label={t('exam.next')}
                  onPress={() => {
                    go(index + 1);
                  }}
                  testID="next"
                />
              ) : (
                <Button
                  label={t('exam.overview')}
                  onPress={() => {
                    setView('overview');
                  }}
                  testID="last-to-overview"
                />
              )}
            </View>
          </View>
        </>
      ) : (
        <>
          <ScrollView contentContainerStyle={styles.content}>
            <AppText variant="title" accessibilityRole="header">
              {t('exam.overview')}
            </AppText>
            <AppText variant="muted" testID="answered-count">
              {t('exam.answeredOf', { answered, total })}
            </AppText>
            <ExamOverview
              questionIds={exam.questionIds}
              answers={exam.answers}
              current={index}
              onOpen={go}
            />
          </ScrollView>
          <View style={styles.actions} testID="action-bar">
            {confirming ? (
              <View style={styles.confirm} accessibilityLiveRegion="polite">
                <AppText accessibilityRole="header" style={styles.heading}>
                  {t('exam.confirmTitle')}
                </AppText>
                <AppText>
                  {answered === total
                    ? t('exam.allAnswered')
                    : t('exam.openCount', { open: total - answered })}
                </AppText>
                <Button
                  label={t('exam.confirm')}
                  onPress={session.submit}
                  testID="confirm-submit"
                />
                <Button
                  variant="secondary"
                  label={t('exam.continue')}
                  onPress={() => {
                    setConfirming(false);
                  }}
                />
              </View>
            ) : (
              <Button
                label={t('exam.submit')}
                onPress={() => {
                  setConfirming(true);
                }}
                testID="submit-exam"
              />
            )}
          </View>
        </>
      )}
    </Screen>
  );
}

interface BarButtonProps {
  icon: LucideIcon;
  directional?: boolean;
  label: string;
  onPress: () => void;
  testID: string;
}

function BarButton({ icon, directional = false, label, onPress, testID }: BarButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      testID={testID}
      style={({ pressed }) => [styles.barButton, pressed && styles.pressed]}
    >
      <Icon icon={icon} directional={directional} testID={`${testID}-icon`} />
      <AppText>{label}</AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  /** At a large text size, the parts of the bar wrap to a second line. */
  bar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.m,
    marginTop: spacing.s,
  },
  barButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.s,
    minHeight: minTouchSize,
    minWidth: minTouchSize,
    paddingEnd: spacing.m,
    borderRadius: radius,
  },
  pressed: {
    backgroundColor: colours.pressed,
  },
  content: {
    gap: spacing.m,
    paddingTop: spacing.m,
    paddingBottom: spacing.l,
  },
  actions: {
    paddingVertical: spacing.m,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colours.divider,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.m,
  },
  half: {
    flex: 1,
  },
  confirm: {
    gap: spacing.s,
  },
  heading: {
    fontWeight: '600',
  },
});
