import { examShortfalls } from '@kortklar/core';
import { ongoingExam, type InstalledRelease, type SubmittedExam } from '@kortklar/local-store';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';

import { AccessGate } from '../access/AccessGate';
import { signInFor } from '../access/locks';
import type { Offer } from '../access/offer';
import { UnlockRow } from '../access/UnlockRow';
import { useAccess, useOffer } from '../access/useAccess';
import { BookBar, PartTag } from '../book/BookBar';
import { BookFooter } from '../book/BookFooter';
import { readConversations } from '../coach/conversations';
import { dateOf } from '../dates';
import { AppText } from '../design/AppText';
import { Fit, useFit } from '../design/fit';
import { MessageScreen } from '../design/MessageScreen';
import { PassBar } from '../design/PassBar';
import { colours, meaningColours, pageMargin, partSizes, spacing } from '../design/tokens';
import { CardRow, WhiteCard } from '../design/WhiteCard';
import { ExamList } from '../exam/ExamList';
import { examLook } from '../exam/examLook';
import { examOfferOf, examQuestionsOf, type ExamOffer } from '../exam/examOffer';
import { examMinutes, examsOf, readLeftToPractise } from '../exam/exams';
import { HowItGoes } from '../exam/HowItGoes';
import { RealTest } from '../exam/RealTest';
import { useExamStart } from '../exam/useExamStart';
import { VerdictMark } from '../exam/VerdictMark';
import { PartDrawing } from '../home/PartDrawing';
import { useLanguage } from '../i18n/LanguageProvider';
import { HeroCard } from '../practice/HeroCard';
import { CoachDrawing } from '../practice/PracticeDrawings';
import { scopeParams } from '../practice/session';
import { useStudyPackage } from '../practice/useStudyPackage';
import { useStore } from '../store/StoreProvider';

/**
 * S33 Prov (D-184): whether the learner would pass, when their real test is
 * and how their exams have gone. On top stands the latest exam against the
 * pass mark (SWR-APP-241), under it the day of the real test (SWR-APP-244)
 * and the exams (SWR-APP-242), or how an exam goes before the first one
 * (SWR-APP-243). The button opens the start of an exam (SWR-APP-246), and a
 * quiet link over it the practice of the latest exam's mistakes
 * (SWR-APP-245). Without access, the page has the free exam of the package's
 * free tier and the way to the whole one (SWR-APP-096).
 */
export function ExamScreen() {
  return (
    <AccessGate freeTier>
      <Fit>
        <Exam />
      </Fit>
    </AccessGate>
  );
}

function Exam() {
  const { t } = useTranslation();
  const release = useStudyPackage();
  const offer = useOffer();
  if (release === undefined) return <MessageScreen message={t('start.noContent')} />;
  // A sign-in from the lock leads back here, and the page then starts afresh with the whole exam (SWR-APP-152).
  return <ExamOfPackage key={offer} release={release} offer={offer} />;
}

/**
 * Goes on with the exam in progress in place of Prov, once. Expo's Redirect
 * would go again when the page draws again, which the exam takes for the
 * system's back action and answers with its overview.
 */
function ToExam({ id }: { id: string }) {
  const router = useRouter();
  useFocusEffect(
    useCallback(() => {
      router.replace({ pathname: '/exam/session', params: { id } });
    }, [id, router]),
  );
  return null;
}

/** What Prov reads from the device, again each time it comes into view. */
function readFacts(db: ReturnType<typeof useStore>, release: InstalledRelease, offer: Offer) {
  const exam = examOfferOf(release, offer);
  const exams = examsOf(db, release.package, exam.free);
  const latest = exams[0];
  return {
    exams,
    left:
      latest === undefined
        ? []
        : readLeftToPractise(db, { ...latest, package: release.package }, offer),
    ready: examShortfalls(examQuestionsOf(db, release, exam), exam.format).length === 0,
    conversations: readConversations(db, release.package).length,
    today: dateOf(new Date()),
  };
}

function ExamOfPackage({ release, offer }: { release: InstalledRelease; offer: Offer }) {
  const { t } = useTranslation();
  const { direction } = useLanguage();
  const router = useRouter();
  const db = useStore();
  const access = useAccess();
  const fit = useFit();
  const start = useExamStart(release);
  const exam = examOfferOf(release, offer);
  const { format } = exam;
  const whole = release.definition.examFormat;
  const [ongoing] = useState(() => ongoingExam(db));

  // The exams, the answers and the conversations change on other pages, so the
  // facts are read again each time Prov comes into view. They are read in
  // state and effects, not while rendering, because the React Compiler may
  // reuse a value computed while rendering. useFocusEffect needs a stable
  // callback.
  const [facts, setFacts] = useState(() => readFacts(db, release, offer));
  // Dina prov is folded again when the learner has been on another page.
  const [allExams, setAllExams] = useState(false);
  useFocusEffect(
    useCallback(() => {
      setFacts(readFacts(db, release, offer));
      return () => {
        setAllExams(false);
      };
    }, [db, release, offer, setAllExams]),
  );
  const [scrolled, setScrolled] = useState(false);

  // The device holds an exam in progress, so the learner continues it.
  if (ongoing !== undefined) return <ToExam id={ongoing.id} />;

  return (
    <View style={[styles.screen, { direction }]} testID="exam-page">
      <BookBar
        kind="back"
        scrolled={scrolled}
        onPress={() => {
          if (router.canGoBack()) router.back();
          else router.replace('/');
        }}
      >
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
        <AppText
          accessibilityRole="header"
          numberOfLines={1}
          adjustsFontSizeToFit
          style={styles.title}
        >
          {t('exam.page.title')}
        </AppText>
        <AppText style={[styles.subtitle, { marginTop: spacing.xs * fit }]} testID="exam-format">
          {t(exam.free ? 'exam.page.free' : 'exam.page.whole', {
            questions: format.questions,
            minutes: format.timeLimitMinutes,
            passMark: format.passMark,
            scored: format.scored,
          })}
        </AppText>
        <TopCard latest={facts.exams[0]} exam={exam} ready={facts.ready} />
        {exam.free ? (
          <UnlockRow
            title={t(access === 'signed out' ? 'exam.page.signIn' : 'exam.page.unlock')}
            line={t('home.doors.exam', {
              questions: whole.questions,
              minutes: whole.timeLimitMinutes,
            })}
            look={examLook}
            onPress={() => {
              router.push(access === 'signed out' ? signInFor({ pathname: '/exam' }) : '/purchase');
            }}
            testID="exam-unlock"
          />
        ) : (
          <RealTest today={facts.today} />
        )}
        {facts.exams.length === 0 ? (
          <HowItGoes questions={format.questions} />
        ) : (
          <ExamList
            exams={facts.exams}
            passMark={format.passMark}
            open={allExams}
            onToggle={() => {
              setAllExams(!allExams);
            }}
            onExam={(id) => {
              router.push({ pathname: '/exam/result', params: { id } });
            }}
          />
        )}
        {facts.conversations === 0 ? null : (
          <WhiteCard>
            <CardRow
              ink={examLook.ink}
              art={<CoachDrawing size={44 * fit} colours={examLook} />}
              name={t('coach.conversations.title')}
              line={t('coach.conversations.count', { count: facts.conversations })}
              onPress={() => {
                router.push({ pathname: '/coach/conversations', params: { part: 'exam' } });
              }}
              testID="exam-coach"
            />
          </WhiteCard>
        )}
      </ScrollView>
      <BookFooter
        label={t(exam.free ? 'exam.page.startFree' : 'exam.page.start')}
        disabled={!facts.ready}
        onPress={() => {
          start.open();
        }}
        link={
          facts.left.length === 0
            ? undefined
            : {
                label: t('exam.page.practise', { count: facts.left.length }),
                onPress: () => {
                  router.push({
                    pathname: '/practice/session',
                    params: scopeParams({ kind: 'exam', questions: facts.left }),
                  });
                },
                testID: 'exam-practise',
              }
        }
        testID="exam-page-start"
      />
      {start.sheet}
    </View>
  );
}

/** The card on top: the latest exam against the pass mark, or the first exam as where to begin (SWR-APP-241). */
function TopCard({
  latest,
  exam,
  ready,
}: {
  latest: SubmittedExam | undefined;
  exam: ExamOffer;
  ready: boolean;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  const art = <PartDrawing part="exam" size={56 * fit} />;
  if (latest === undefined) {
    const { scored, passMark } = exam.format;
    const label = t('practice.page.startHere');
    const title = t(exam.free ? 'exam.page.freeExam' : 'exam.page.first');
    const line = ready
      ? t(exam.free ? 'exam.page.freeLine' : 'exam.page.firstLine')
      : t('exam.tooFewQuestions');
    return (
      <HeroCard
        look={examLook}
        label={label}
        title={title}
        art={art}
        meter={<PassBar share={0} pass={passMark / scored} height={10} style={styles.whiteBar} />}
        figure={t('exam.page.scoreOf', { correct: 0, scored })}
        line={line}
        spoken={`${label}: ${title}. ${line}`}
        testID="exam-card"
      />
    );
  }
  const { correctScored: correct, scored, passMark, passed } = latest;
  const { ink } = passed ? meaningColours.good : meaningColours.gap;
  const label = t('exam.page.latest');
  const title = t(passed ? 'exam.passed' : 'exam.failed');
  const line = ready
    ? t('exam.page.passLine', {
        passMark,
        minutes: examMinutes(latest),
        limit: latest.timeLimitMinutes,
      })
    : t('exam.tooFewQuestions');
  return (
    <HeroCard
      look={examLook}
      label={label}
      title={title}
      titleMark={<VerdictMark passed={passed} size={22} />}
      titleColour={ink}
      art={art}
      meter={
        <PassBar
          share={correct / scored}
          pass={passMark / scored}
          height={10}
          style={styles.whiteBar}
          testID="exam-card-bar"
        />
      }
      figure={t('exam.page.scoreOf', { correct, scored })}
      figureColour={ink}
      line={line}
      spoken={`${label}: ${title}. ${t('exam.result.rightOf', { correct, scored })}. ${line}`}
      testID="exam-card"
    />
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colours.background,
  },
  title: {
    fontSize: partSizes.page,
    fontWeight: '600',
  },
  subtitle: {
    color: colours.mutedText,
  },
  whiteBar: {
    backgroundColor: colours.surface,
  },
});
