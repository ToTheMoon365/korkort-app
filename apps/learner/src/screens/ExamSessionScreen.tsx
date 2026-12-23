import { storedExam, storedQuestion, type StoredExam } from '@kortklar/local-store';
import {
  Redirect,
  useLocalSearchParams,
  useNavigation,
  usePreventRemove,
  useRouter,
} from 'expo-router';
import Flag from 'lucide-react-native/icons/flag';
import { useDeferredValue, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AccessibilityInfo,
  ScrollView,
  StyleSheet,
  View,
  type ScrollViewInstance,
} from 'react-native';

import { BookBar } from '../book/BookBar';
import { AppText } from '../design/AppText';
import { Fit, useFit } from '../design/fit';
import { examAnswerHaptic, examStepHaptic } from '../design/haptics';
import { Icon } from '../design/Icon';
import { MessageScreen } from '../design/MessageScreen';
import { RoundTool } from '../design/RoundTool';
import { ShortNote, useShortNote } from '../design/ShortNote';
import { colours, pageMargin, spacing } from '../design/tokens';
import { ExamClock } from '../exam/ExamClock';
import { examLook } from '../exam/examLook';
import { ExamOverview } from '../exam/ExamOverview';
import { useExamPage } from '../exam/examPages';
import { LeaveSheet, SubmitSheet } from '../exam/ExamSheets';
import { LevelHeading, LevelPage, useLevelMove, useReadyOverview } from '../exam/levels';
import { OverviewButton } from '../exam/OverviewButton';
import { QuestionHeading } from '../exam/QuestionHeading';
import { StepFooter } from '../exam/StepFooter';
import { useExamSession } from '../exam/useExamSession';
import { useLanguage } from '../i18n/LanguageProvider';
import { PartQuestion } from '../practice/PartQuestion';
import { LanguageButton, useQuestionLanguage } from '../practice/QuestionLanguageSwitch';
import { QuestionTop, topType } from '../practice/QuestionTop';
import { ReadAloudButton } from '../readAloud/ReadAloudButton';
import { readAloudTexts } from '../readAloud/texts';
import { useStore } from '../store/StoreProvider';
import { useStudyActivity } from '../studyTime/StudyClockProvider';

/**
 * An exam in progress in Prov's purple (S12, S13, D-184): one question at a
 * time under the clock of every screen (SWR-APP-016), no sign of whether
 * an answer is correct (SWR-APP-015), a flag on the questions to see again
 * (SWR-APP-247), and an overview from which the learner goes to any question
 * (SWR-APP-019). The exam ends when the learner submits it or its time runs
 * out (SWR-APP-017), and then its result shows, or when the learner ends it
 * without a result, which goes back to where it began (SWR-APP-249).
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
  return (
    <Fit>
      <Session initial={exam} />
    </Fit>
  );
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
  const { direction } = useLanguage();
  const fit = useFit();
  const db = useStore();
  const router = useRouter();
  const navigation = useNavigation();
  const session = useExamSession(initial);
  const { exam, ended } = session;
  useExamPage(exam.id);
  const [questions] = useState(
    () => new Map(initial.questionIds.map((id) => [id, storedQuestion(db, initial.package, id)])),
  );
  const [index, setIndex] = useState(() => firstOpen(initial));
  const [overview, setOverview] = useState(false);
  const [sheet, setSheet] = useState<'leave' | 'submit'>();
  const scroll = useRef<ScrollViewInstance>(null);
  const [scrolled, setScrolled] = useState(false);
  const [overviewScrolled, setOverviewScrolled] = useState(false);
  const [topHeight, setTopHeight] = useState(0);
  const [notice, setNotice] = useState<string>();
  // What the learner just did with Markera, which a note under the clock says for a moment.
  const [note, showNote] = useShortNote();
  // The overview lies beside the question, one level deeper. It stands ready
  // out of sight, and follows the answers when nothing else is going on.
  const move = useLevelMove(overview ? 1 : 0);
  const ready = useReadyOverview();
  const examInOverview = useDeferredValue(exam);
  const indexInOverview = useDeferredValue(index);
  const submitted = exam.submittedAt !== undefined;
  const done = submitted || ended;

  // The system's back action goes between a question and the overview, where
  // the learner submits, so that an exam is never left by mistake.
  const allowLeaving = usePreventRemove(!done, () => {
    setSheet(undefined);
    setOverview((shown) => !shown);
  });

  useEffect(() => {
    if (!submitted && !ended) return;
    allowLeaving();
    // The picture of a question lies over the exam while it is open. When the time runs out, it goes
    // first, so that Klar on the result does not lead back to an exam that is over.
    if (!navigation.isFocused()) {
      router.dismissTo({ pathname: '/exam/session', params: { id: exam.id } });
    }
    if (submitted) {
      // The result comes in place of the exam, so that Klar goes back to where the exam began.
      router.replace({ pathname: '/exam/result', params: { id: exam.id, fresh: '1' } });
    } else if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/exam');
    }
  }, [allowLeaving, ended, exam.id, navigation, router, submitted]);

  const total = exam.questionIds.length;
  const questionId = exam.questionIds[index] ?? '';
  const question = questions.get(questionId);
  const shown = useQuestionLanguage(question);
  const selected = exam.answers[questionId];
  const marked = exam.marked.includes(questionId);
  const toAnswer = examInOverview.questionIds.flatMap((id, place) =>
    examInOverview.answers[id] === undefined && questions.get(id) !== undefined ? [place] : [],
  );
  const answered = exam.questionIds.filter((id) => exam.answers[id] !== undefined).length;
  const endStudy = useStudyActivity({
    package: exam.package,
    activity: 'exam',
    id: exam.id,
    questions: answered,
  });

  function go(to: number) {
    setIndex(to);
    setOverview(false);
    setNotice(undefined);
    showNote(undefined);
    scroll.current?.scrollTo({ y: 0, animated: false });
    AccessibilityInfo.announceForAccessibility(t('exam.questionOf', { number: to + 1, total }));
  }

  function toOverview() {
    showNote(undefined);
    setOverview(true);
  }

  /** Says what a tool of the question has to say over the question, where the page then goes. */
  function tell(text: string | undefined) {
    setNotice(text);
    if (text !== undefined) scroll.current?.scrollTo({ y: 0, animated: false });
  }

  function toggleMark() {
    session.mark(questionId, !marked);
    const text = t(marked ? 'exam.during.unmarked' : 'exam.during.marked');
    AccessibilityInfo.announceForAccessibility(text);
    showNote({ text, icon: Flag });
  }

  const last = index === total - 1;
  const onQuestion = { move, depth: 0, shown: !overview };
  const onOverview = { move, depth: 1, shown: overview };
  return (
    <View style={[styles.screen, { direction }]} testID="exam-session">
      {/* The bar and the clock stand still, while the question and the overview change places under them. */}
      <View
        onLayout={(event) => {
          setTopHeight(event.nativeEvent.layout.height);
        }}
        style={[
          styles.top,
          { paddingBottom: spacing.xs * fit },
          (overview ? overviewScrolled : scrolled) && styles.scrolled,
        ]}
      >
        <BookBar
          kind={overview ? 'back' : 'close'}
          label={overview ? undefined : t('exam.during.close')}
          onPress={() => {
            examStepHaptic();
            if (overview) setOverview(false);
            else setSheet('leave');
          }}
          scrolled={false}
        >
          <View style={styles.headings}>
            <LevelHeading place={onOverview}>
              <QuestionTop
                heading={
                  <>
                    <AppText accessibilityRole="header" numberOfLines={1} style={topType.title}>
                      {t('exam.overview')}
                    </AppText>
                    <AppText
                      numberOfLines={1}
                      style={[topType.line, { color: examLook.ink }]}
                      testID="answered-count"
                    >
                      {t('exam.during.answeredOf', { answered, total })}
                    </AppText>
                  </>
                }
              />
            </LevelHeading>
            <LevelHeading place={onQuestion} over>
              <QuestionTop
                heading={<QuestionHeading number={index + 1} total={total} />}
                tools={
                  <>
                    {/* On the last question, the button at the bottom is the way. */}
                    {last ? null : <OverviewButton onPress={toOverview} />}
                    {question === undefined ? null : (
                      <>
                        <LanguageButton question={shown} haptic={examStepHaptic} onMissing={tell} />
                        <RoundTool
                          role="togglebutton"
                          label={t('exam.during.mark')}
                          checked={marked}
                          fill={marked ? examLook.ink : undefined}
                          haptic={examStepHaptic}
                          onPress={toggleMark}
                          testID="mark-question"
                        >
                          <Icon
                            icon={Flag}
                            colour={marked ? colours.surface : colours.text}
                            size={20}
                          />
                        </RoundTool>
                        <ReadAloudButton
                          key={`${question.id}-${shown.language}`}
                          {...readAloudTexts(question, shown.language)}
                          haptic={examStepHaptic}
                          onNotice={tell}
                        />
                      </>
                    )}
                  </>
                }
              />
            </LevelHeading>
          </View>
        </BookBar>
        <View style={{ marginTop: spacing.xs * fit }}>
          <ExamClock startedAt={exam.startedAt} endsAt={exam.endsAt} />
        </View>
      </View>
      <View style={styles.pages}>
        <LevelPage place={onQuestion}>
          <ScrollView
            ref={scroll}
            onScroll={(event) => {
              setScrolled(event.nativeEvent.contentOffset.y > 0);
            }}
            scrollEventThrottle={32}
            contentContainerStyle={{
              paddingHorizontal: pageMargin * fit,
              paddingBottom: spacing.l * fit,
            }}
          >
            {notice === undefined ? null : (
              <AppText
                accessibilityLiveRegion="polite"
                style={[styles.notice, { marginTop: spacing.s * fit }]}
                testID="read-aloud-notice"
              >
                {notice}
              </AppText>
            )}
            {question === undefined ? (
              <AppText style={{ marginTop: spacing.m * fit }}>{t('exam.missing')}</AppText>
            ) : (
              <PartQuestion
                question={question}
                language={shown.language}
                look={examLook}
                selected={selected}
                answered={undefined}
                onSelect={(optionId) => {
                  if (optionId !== selected) examAnswerHaptic();
                  session.answer(questionId, optionId);
                }}
                onOpenImage={() => {
                  router.push({
                    pathname: '/image',
                    params: { package: question.package, question: question.id },
                  });
                }}
              />
            )}
          </ScrollView>
          <StepFooter
            onPrevious={
              index === 0
                ? undefined
                : () => {
                    go(index - 1);
                  }
            }
            next={{
              // Without an answer the button waits in white, so that no question is left by mistake.
              skips: selected === undefined,
              label: t(
                last
                  ? 'exam.during.toOverview'
                  : selected === undefined
                    ? 'exam.during.skip'
                    : 'exam.next',
              ),
              onPress: () => {
                if (last) toOverview();
                else go(index + 1);
              },
              testID: 'next',
            }}
          />
        </LevelPage>
        {ready || overview ? (
          <LevelPage place={onOverview}>
            <ExamOverview
              exam={examInOverview}
              current={indexInOverview}
              toAnswer={toAnswer}
              onOpen={go}
              onSubmit={() => {
                setSheet('submit');
              }}
              onScrolled={setOverviewScrolled}
            />
          </LevelPage>
        ) : null}
      </View>
      <ShortNote note={note} top={topHeight} ground={colours.text} testID="mark-note" />
      {/* The sheets go at once when the exam ends, as the next page comes in. */}
      {done ? null : (
        <>
          <LeaveSheet
            open={sheet === 'leave'}
            onClose={() => {
              setSheet(undefined);
            }}
            onLeave={() => {
              // The time so far is kept first, and then counts as practice with the answers.
              endStudy();
              session.end();
            }}
          />
          <SubmitSheet
            open={sheet === 'submit'}
            onClose={() => {
              setSheet(undefined);
            }}
            onSubmit={session.submit}
            left={total - answered}
            endsAt={exam.endsAt}
          />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colours.background,
  },
  // The line shows once the page has scrolled under the top, and takes its room before that.
  top: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'transparent',
  },
  scrolled: {
    borderBottomColor: colours.divider,
  },
  headings: {
    flex: 1,
    flexDirection: 'row',
  },
  pages: {
    flex: 1,
  },
  notice: {
    color: colours.mutedText,
  },
});
