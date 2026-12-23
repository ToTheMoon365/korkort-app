import { storedExam, storedQuestion, type StoredExam } from '@kortklar/local-store';
import { Redirect, useLocalSearchParams, usePreventRemove, useRouter } from 'expo-router';
import Flag from 'lucide-react-native/icons/flag';
import LayoutGrid from 'lucide-react-native/icons/layout-grid';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AccessibilityInfo,
  ScrollView,
  StyleSheet,
  View,
  type ScrollViewInstance,
} from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

import { BookBar } from '../book/BookBar';
import { BookFooter } from '../book/BookFooter';
import { AppText } from '../design/AppText';
import { Fit, useFit } from '../design/fit';
import { examAnswerHaptic, examSkipHaptic, selectionHaptic } from '../design/haptics';
import { Icon } from '../design/Icon';
import { MessageScreen } from '../design/MessageScreen';
import { RoundTool } from '../design/RoundTool';
import { ShortNote, useShortNote } from '../design/ShortNote';
import { colours, pageMargin, spacing } from '../design/tokens';
import { examLook } from '../exam/examLook';
import { ExamOverview } from '../exam/ExamOverview';
import { LeaveSheet, SubmitSheet } from '../exam/ExamSheets';
import { RemainingTime } from '../exam/RemainingTime';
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
 * time with the time left on every screen (SWR-APP-016), no sign of whether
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
  const session = useExamSession(initial);
  const { exam, ended, remainingMs } = session;
  const [questions] = useState(
    () => new Map(initial.questionIds.map((id) => [id, storedQuestion(db, initial.package, id)])),
  );
  const [index, setIndex] = useState(() => firstOpen(initial));
  const [overview, setOverview] = useState(false);
  const [sheet, setSheet] = useState<'leave' | 'submit'>();
  const scroll = useRef<ScrollViewInstance>(null);
  const [scrolled, setScrolled] = useState(false);
  const [barHeight, setBarHeight] = useState(0);
  const [notice, setNotice] = useState<string>();
  // What the learner just did with Markera, which a note under the bar says for a moment.
  const [note, showNote] = useShortNote();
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
    if (submitted) {
      // The result comes in place of the exam, so that Klar goes back to where the exam began.
      router.replace({ pathname: '/exam/result', params: { id: exam.id, fresh: '1' } });
    } else if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/exam');
    }
  }, [allowLeaving, ended, exam.id, router, submitted]);

  const total = exam.questionIds.length;
  const questionId = exam.questionIds[index] ?? '';
  const question = questions.get(questionId);
  const shown = useQuestionLanguage(question);
  const selected = exam.answers[questionId];
  const marked = exam.marked.includes(questionId);
  const toAnswer = exam.questionIds.flatMap((id, place) =>
    exam.answers[id] === undefined && questions.get(id) !== undefined ? [place] : [],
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

  function toggleMark() {
    session.mark(questionId, !marked);
    selectionHaptic();
    const text = t(marked ? 'exam.during.unmarked' : 'exam.during.marked');
    AccessibilityInfo.announceForAccessibility(text);
    showNote({ text, icon: Flag });
  }

  const last = index === total - 1;
  return (
    <View style={[styles.screen, { direction }]} testID="exam-session">
      {/* The overview comes in over the question, which screen readers then skip. */}
      <View
        accessibilityElementsHidden={overview}
        importantForAccessibility={overview ? 'no-hide-descendants' : 'auto'}
        style={styles.screen}
      >
        <View
          onLayout={(event) => {
            setBarHeight(event.nativeEvent.layout.height);
          }}
        >
          <BookBar
            kind="close"
            label={t('exam.during.close')}
            onPress={() => {
              setSheet('leave');
            }}
            scrolled={scrolled}
          >
            <QuestionTop
              heading={
                <>
                  <AppText
                    accessibilityRole="header"
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    style={topType.title}
                    testID="question-number"
                  >
                    {t('exam.questionOf', { number: index + 1, total })}
                  </AppText>
                  <RemainingTime remainingMs={remainingMs} />
                </>
              }
              tools={
                question === undefined ? undefined : (
                  <>
                    <LanguageButton question={shown} />
                    <RoundTool
                      role="togglebutton"
                      label={t('exam.during.mark')}
                      checked={marked}
                      fill={marked ? examLook.ink : undefined}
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
                      onNotice={setNotice}
                    />
                  </>
                )
              }
            />
          </BookBar>
        </View>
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
        <BookFooter
          pair={{
            first:
              index === 0
                ? undefined
                : {
                    label: t('exam.previous'),
                    onPress: () => {
                      go(index - 1);
                    },
                    testID: 'previous',
                  },
            last: {
              label: t('exam.overview'),
              icon: LayoutGrid,
              onPress: toOverview,
              testID: 'open-overview',
            },
          }}
          // Without an answer the button waits in white, so that no question is left by mistake.
          white={selected === undefined}
          label={t(
            last
              ? 'exam.during.toOverview'
              : selected === undefined
                ? 'exam.during.skip'
                : 'exam.next',
          )}
          onPress={() => {
            if (last) {
              toOverview();
              return;
            }
            if (selected === undefined) examSkipHaptic();
            go(index + 1);
          }}
          testID="next"
        />
        <ShortNote note={note} top={barHeight} ground={colours.text} testID="mark-note" />
      </View>
      {overview ? (
        <Animated.View
          entering={FadeIn.duration(180)}
          exiting={FadeOut.duration(140)}
          style={styles.over}
          testID="exam-overview"
        >
          <ExamOverview
            exam={exam}
            remainingMs={remainingMs}
            current={index}
            toAnswer={toAnswer}
            onOpen={go}
            onBack={() => {
              setOverview(false);
            }}
            onSubmit={() => {
              setSheet('submit');
            }}
          />
        </Animated.View>
      ) : null}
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
            remainingMs={remainingMs}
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
  over: {
    ...StyleSheet.absoluteFill,
    backgroundColor: colours.background,
  },
  notice: {
    color: colours.mutedText,
  },
});
