import type { LocalizedText } from '@teoriproffs/content-schema';
import {
  examOutcome,
  installedRelease,
  latestChecks,
  momentsWithLessons,
  publishedMoments,
  questionOutcomes,
  storedExam,
  storedQuestion,
  type AreaOutcome,
} from '@teoriproffs/local-store';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AccessibilityInfo, ScrollView, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import type { Access } from '../access/access';
import { useExplainLock } from '../access/LockProvider';
import type { Offer } from '../access/offer';
import { useAccess, useOffer } from '../access/useAccess';
import { bookOf, type BookMoment } from '../book/book';
import { BookBar, PartTag } from '../book/BookBar';
import { BookFooter } from '../book/BookFooter';
import { AppText } from '../design/AppText';
import { ContentText } from '../design/ContentText';
import { Fit, useFit } from '../design/fit';
import { answerHaptic } from '../design/haptics';
import { MessageScreen } from '../design/MessageScreen';
import { PassBar } from '../design/PassBar';
import { ShareMeter } from '../design/ShareMeter';
import { colours, fontSizes, meaningColours, pageMargin, spacing } from '../design/tokens';
import { BarRow, CardRow, Hairline, WhiteCard } from '../design/WhiteCard';
import { BehindMistakes } from '../exam/BehindMistakes';
import { examLook } from '../exam/examLook';
import { useExamPage } from '../exam/examPages';
import {
  areaShare,
  examMinutes,
  examsOf,
  gainOf,
  missedQuestions,
  momentsBehind,
  readLeftToPractise,
  weakestFirst,
} from '../exam/exams';
import { SheetDrawing } from '../exam/SheetDrawing';
import { UnlockExam } from '../exam/UnlockExam';
import { VerdictMark } from '../exam/VerdictMark';
import { PartDrawing } from '../home/PartDrawing';
import { textIn } from '../i18n/contentText';
import { useLanguage } from '../i18n/LanguageProvider';
import { Flag } from '../plan/Flag';
import { HeroCard } from '../practice/HeroCard';
import { scopeParams } from '../practice/session';
import { useStore } from '../store/StoreProvider';

/** The motion of a fresh result: the bar runs to the score, and then the word comes in (S14). */
const motion = { waitMs: 200, runMs: 900, wordMs: 240 };

/**
 * S14 The result of an exam (D-184): in one word whether the learner passed
 * (SWR-APP-251), what they gained since the exam before (SWR-APP-252), the
 * score against the pass mark, the test areas with the weakest first
 * (SWR-APP-020, SWR-APP-212), the moments behind the mistakes with the way to
 * their lessons (SWR-APP-253), and the two ways through the answers
 * (SWR-APP-254). The button practises the missed questions that are left
 * (SWR-APP-245).
 */
export function ExamResultScreen() {
  const { t } = useTranslation();
  const db = useStore();
  const access = useAccess();
  const offer = useOffer();
  const { id, fresh } = useLocalSearchParams<{ id: string; fresh?: string }>();
  const [known] = useState(
    () => typeof id === 'string' && readResult(db, id, offer, access) !== undefined,
  );
  if (typeof id !== 'string' || !known) return <MessageScreen message={t('exam.notFound')} />;
  return (
    <Fit>
      <Result examId={id} fresh={fresh === '1'} access={access} offer={offer} />
    </Fit>
  );
}

/** What the result shows of a submitted exam, or undefined when the device has none with the ID. */
function readResult(db: ReturnType<typeof useStore>, examId: string, offer: Offer, access: Access) {
  const exam = storedExam(db, examId);
  const outcome = examOutcome(db, examId);
  const outcomes = questionOutcomes(db, examId);
  if (exam?.submittedAt === undefined || outcome === undefined || outcomes === undefined) {
    return undefined;
  }
  const { submittedAt, package: packageId } = exam;
  const release = installedRelease(db, packageId);
  const testAreas = release?.definition.testAreas ?? [];
  const missed = missedQuestions(outcomes);
  // Every moment of the book with a lesson, which is where the way from a mistake leads.
  const moments = bookOf({
    testAreas,
    moments: publishedMoments(db, packageId),
    withLessons: momentsWithLessons(db, packageId),
    checks: latestChecks(db, packageId),
    access,
  })
    .chapters.flatMap((chapter) => chapter.moments)
    .filter((item) => item.hasLesson);
  const behind = momentsBehind(
    missed,
    missed.flatMap((id) => storedQuestion(db, packageId, id) ?? []),
    moments.map((item) => item.moment),
  );
  return {
    outcome,
    minutes: examMinutes({
      tookMs: submittedAt - exam.startedAt,
      timeLimitMinutes: exam.timeLimitMinutes,
    }),
    limit: exam.timeLimitMinutes,
    timeRanOut: submittedAt >= exam.endsAt,
    gain: gainOf(examsOf(db, packageId, exam.free), examId),
    testAreas,
    areas: weakestFirst(
      outcome.areas,
      testAreas.map((area) => area.id),
    ),
    missed,
    behind: behind.flatMap(({ moment, missed: count }) => {
      const item = moments.find((candidate) => candidate.moment.id === moment.id);
      return item === undefined ? [] : [{ item, missed: count }];
    }),
    left: readLeftToPractise(db, { id: examId, package: packageId, submittedAt }, offer),
    // A free exam leads on to the whole one, as Prov does (SWR-APP-262).
    unlocks: exam.free && offer === 'free tier' ? release : undefined,
  };
}

/** Runs the bar to the score and tells when it has come to rest. A worklet at the top, so that the React Compiler leaves it. */
function runToScore(arrived: () => void): number {
  const finish = (finished?: boolean) => {
    'worklet';
    if (finished === true) scheduleOnRN(arrived);
  };
  return withDelay(
    motion.waitMs,
    withTiming(1, { duration: motion.runMs, easing: Easing.out(Easing.cubic) }, finish),
  );
}

interface ResultProps {
  examId: string;
  /** Whether the exam was submitted just now, so that the score runs in. */
  fresh: boolean;
  access: Access;
  offer: Offer;
}

function Result({ examId, fresh, access, offer }: ResultProps) {
  const { t } = useTranslation();
  const { direction } = useLanguage();
  const router = useRouter();
  const db = useStore();
  const explainLock = useExplainLock();
  const fit = useFit();
  // The practice of the mistakes and the checks of the moments change what is
  // left to do, so the facts are read again each time the result comes into
  // view. They are read in state and effects, not while rendering, because
  // the React Compiler may reuse a value computed while rendering.
  // useFocusEffect needs a stable callback.
  const [facts, setFacts] = useState(() => readResult(db, examId, offer, access));
  useExamPage(examId);
  useFocusEffect(
    useCallback(() => {
      setFacts(readResult(db, examId, offer, access));
    }, [db, examId, offer, access]),
  );
  const [scrolled, setScrolled] = useState(false);
  const word = facts === undefined ? '' : t(facts.outcome.passed ? 'exam.passed' : 'exam.failed');
  const { run, coming } = useVerdict({
    fresh,
    passed: facts?.outcome.passed === true,
    spoken:
      facts === undefined
        ? ''
        : `${word}. ${t('exam.result.rightOf', {
            correct: facts.outcome.correctScored,
            scored: facts.outcome.scored,
          })}.`,
  });

  /** Back to where the exam began, or where the learner opened its result. */
  function done() {
    if (router.canGoBack()) router.back();
    else router.replace('/exam');
  }

  if (facts === undefined) return <MessageScreen message={t('exam.notFound')} />;
  const { outcome, missed, left } = facts;
  const { correctScored: correct, scored, passMark, passed } = outcome;
  const { ink } = passed ? meaningColours.good : meaningColours.gap;
  const under = facts.timeRanOut
    ? t('exam.result.timeRanOut')
    : [
        ...(passed ? [t('exam.result.wellDone')] : []),
        ...(facts.gain > 0 ? [t('exam.result.better', { count: facts.gain })] : []),
      ].join(' ');
  const count = t('practice.questionCount', { count: missed.length });

  return (
    <View style={[styles.screen, { direction }]} testID="exam-result">
      <BookBar kind="close" onPress={done} scrolled={scrolled}>
        <PartTag label={t('home.parts.exam')} pill={examLook.pill} ink={examLook.ink} />
      </BookBar>
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: pageMargin * fit,
          paddingTop: 14 * fit,
          paddingBottom: spacing.l * fit,
        }}
        onScroll={(event) => {
          setScrolled(event.nativeEvent.contentOffset.y > 0);
        }}
        scrollEventThrottle={32}
      >
        <Animated.View style={coming}>
          <View style={[styles.verdict, { gap: 10 * fit }]}>
            <VerdictMark passed={passed} size={32} />
            <AppText accessibilityRole="header" style={[styles.word, { color: ink }]}>
              {word}
            </AppText>
          </View>
          {under === '' ? null : (
            <AppText
              style={[styles.under, { marginTop: spacing.xs * fit }]}
              testID="exam-result-under"
            >
              {under}
            </AppText>
          )}
        </Animated.View>
        <ScoreCard
          correct={correct}
          scored={scored}
          passMark={passMark}
          minutes={facts.minutes}
          limit={facts.limit}
          run={fresh ? run : undefined}
        />
        {facts.unlocks === undefined ? null : <UnlockExam release={facts.unlocks} />}
        <Areas areas={facts.areas} testAreas={facts.testAreas} pass={passMark / scored} />
        {facts.behind.length === 0 ? null : (
          <BehindMistakes
            moments={facts.behind}
            onOpen={(item: BookMoment) => {
              const lesson = {
                pathname: '/book/lesson' as const,
                params: { moment: item.moment.id },
              };
              if (item.lock !== 'locked') router.push(lesson);
              else explainLock({ what: 'moment', target: lesson });
            }}
          />
        )}
        <WhiteCard title={t('exam.result.goThrough')}>
          {missed.length === 0 ? null : (
            <>
              <CardRow
                ink={examLook.ink}
                art={<SheetDrawing size={44 * fit} wrong />}
                name={t('exam.result.wrongAnswers')}
                line={<Flag meaning="wrong" bare text={count} />}
                spoken={count}
                onPress={() => {
                  router.push({
                    pathname: '/exam/review',
                    params: { id: examId, only: missed.join(',') },
                  });
                }}
                testID="review-wrong"
              />
              <Hairline />
            </>
          )}
          <CardRow
            ink={examLook.ink}
            art={<SheetDrawing size={44 * fit} wrong={false} />}
            name={t('exam.result.allQuestions')}
            line={t('exam.result.allLine')}
            onPress={() => {
              router.push({ pathname: '/exam/review', params: { id: examId } });
            }}
            testID="review-all"
          />
        </WhiteCard>
      </ScrollView>
      {left.length === 0 ? (
        <BookFooter label={t('exam.done')} onPress={done} testID="exam-done" />
      ) : (
        <BookFooter
          label={t('exam.page.practise', { count: left.length })}
          onPress={() => {
            router.push({
              pathname: '/practice/session',
              params: scopeParams({ kind: 'exam', questions: left }),
            });
          }}
          link={{ label: t('exam.done'), onPress: done, testID: 'exam-done' }}
          testID="exam-result-practise"
        />
      )}
    </View>
  );
}

/**
 * The motion of the result. When the exam was submitted just now, the bar
 * runs to the score, and then the word comes in with the haptic of a right
 * answer for a passed exam, and screen readers hear it. With reduced motion
 * everything stands still at once, and so does an exam opened from Dina prov.
 */
function useVerdict({
  fresh,
  passed,
  spoken,
}: {
  fresh: boolean;
  passed: boolean;
  spoken: string;
}) {
  const moves = !useReducedMotion() && fresh;
  const run = useSharedValue(moves ? 0 : 1);
  const word = useSharedValue(moves ? 0 : 1);
  useEffect(() => {
    if (!fresh) return;
    const say = () => {
      if (passed) answerHaptic(true);
      AccessibilityInfo.announceForAccessibility(spoken);
    };
    if (!moves) {
      say();
      return;
    }
    run.set(
      runToScore(() => {
        word.set(withTiming(1, { duration: motion.wordMs }));
        say();
      }),
    );
  }, [fresh, moves, passed, run, spoken, word]);
  const coming = useAnimatedStyle(() => ({ opacity: word.get() }));
  return { run, coming };
}

/** Ditt resultat: the right answers that count, on their bar against the pass mark, and the time that the exam took. */
function ScoreCard({
  correct,
  scored,
  passMark,
  minutes,
  limit,
  run,
}: {
  correct: number;
  scored: number;
  passMark: number;
  minutes: number;
  limit: number;
  run: SharedValue<number> | undefined;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  const label = t('exam.result.yours');
  const title = t('exam.result.rightOf', { correct, scored });
  const line = t('exam.page.passLine', { passMark, minutes, limit });
  return (
    <HeroCard
      look={examLook}
      label={label}
      title={title}
      art={<PartDrawing part="exam" size={56 * fit} />}
      meter={
        <PassBar
          share={correct / scored}
          pass={passMark / scored}
          height={10}
          style={styles.whiteBar}
          run={run}
          testID="exam-result-bar"
        />
      }
      figure=""
      line={line}
      spoken={`${label}: ${title}. ${line}`}
      testID="exam-result-card"
    />
  );
}

/** Dina områden: each test area's share of right answers against the pass mark, the weakest first. */
function Areas({
  areas,
  testAreas,
  pass,
}: {
  areas: readonly AreaOutcome[];
  testAreas: readonly { id: string; name: LocalizedText }[];
  pass: number;
}) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const passPercent = Math.round(100 * pass);
  return (
    <WhiteCard
      title={t('practice.page.areas')}
      legend={{
        text: t('practice.page.passLegend', { percent: passPercent }),
        spoken: t('common.passLine', { percent: passPercent }),
      }}
      padded
      testID="exam-areas"
    >
      {areas.map((area) => {
        const known = testAreas.find((candidate) => candidate.id === area.testArea);
        const name =
          known === undefined ? { text: area.testArea, language } : textIn(known.name, language);
        const share = areaShare(area);
        return (
          <BarRow
            key={area.testArea}
            name={
              <ContentText language={name.language} style={styles.areaName}>
                {name.text}
              </ContentText>
            }
            meter={
              <ShareMeter share={share} pass={pass} testID={`exam-area-bar-${area.testArea}`} />
            }
            spoken={t('practice.page.areaSpoken', {
              area: name.text,
              percent: Math.round(100 * share),
              pass: passPercent,
            })}
            testID={`exam-area-${area.testArea}`}
          />
        );
      })}
    </WhiteCard>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colours.background,
  },
  verdict: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  word: {
    flexShrink: 1,
    fontSize: 28,
    lineHeight: 36,
    fontWeight: '600',
  },
  under: {
    color: colours.mutedText,
  },
  whiteBar: {
    backgroundColor: colours.surface,
  },
  areaName: {
    fontSize: fontSizes.body,
    lineHeight: 22,
    fontWeight: '600',
  },
});
