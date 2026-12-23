import { estimateLikelyScore, examShortfalls, readinessData } from '@teoriproffs/core';
import {
  answerEvents,
  publishedQuestions,
  submittedExamIds,
  type InstalledRelease,
} from '@teoriproffs/local-store';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';

import { AccessGate } from '../access/AccessGate';
import { useExplainLock } from '../access/LockProvider';
import { UnlockRow } from '../access/UnlockRow';
import { useOffer } from '../access/useAccess';
import type { Offer } from '../access/offer';
import { BookBar, PartTag } from '../book/BookBar';
import { BookFooter } from '../book/BookFooter';
import { useCountWord } from '../book/stateWords';
import { readConversations } from '../coach/conversations';
import { AppText } from '../design/AppText';
import { ContentText } from '../design/ContentText';
import { Fit, useFit } from '../design/fit';
import { MessageScreen } from '../design/MessageScreen';
import { PassBar } from '../design/PassBar';
import { ShareMeter } from '../design/ShareMeter';
import {
  colours,
  fontSizes,
  meaningColours,
  pageMargin,
  partSizes,
  spacing,
} from '../design/tokens';
import { BarRow, CardRow, Hairline, WhiteCard } from '../design/WhiteCard';
import { examOfferOf, type ExamOffer } from '../exam/examOffer';
import { useExamStart } from '../exam/useExamStart';
import { PartDrawing } from '../home/PartDrawing';
import { partColours } from '../home/parts';
import { textIn } from '../i18n/contentText';
import type { Language } from '../i18n/languages';
import { useLanguage } from '../i18n/LanguageProvider';
import { Flag } from '../plan/Flag';
import { HeroCard, ProgressMeter, Segments } from '../practice/HeroCard';
import {
  countAnswered,
  countMistakes,
  countSaved,
  practiceQuestionsOf,
} from '../practice/offeredQuestions';
import {
  CoachDrawing,
  MistakesDrawing,
  MixedDrawing,
  SavedDrawing,
} from '../practice/PracticeDrawings';
import { practicePageOf, type PracticeArea, type PracticePage } from '../practice/practicePage';
import { useStartPractice } from '../practice/useStartPractice';
import { useStudyPackage } from '../practice/useStudyPackage';
import { useStore } from '../store/StoreProvider';
import { useSyncRevision } from '../sync/SyncProvider';

const look = partColours.practice;

/**
 * S43 Övning (D-175): where the learner practises many questions, sees their
 * strong and weak test areas and gets ready for an exam. On top stands what
 * the button starts (SWR-APP-213), under it the test areas against the pass
 * mark (SWR-APP-214), and the other ways to practise: Dina fel (SWR-APP-008),
 * the saved questions (SWR-APP-007) and questions from every area
 * (SWR-APP-001). The app chooses each question from the learner's answers
 * (SWR-APP-025). Without access, the page practises the free tier's
 * questions, with a way to all of them (SWR-APP-096).
 */
export function PracticeScreen() {
  return (
    <AccessGate what="practice" freeTier>
      <Fit>
        <Practice />
      </Fit>
    </AccessGate>
  );
}

function Practice() {
  const { t } = useTranslation();
  const release = useStudyPackage();
  const revision = useSyncRevision();
  if (release === undefined) return <MessageScreen message={t('start.noContent')} />;
  return <PracticeOfPackage key={revision} release={release} />;
}

/** What Övning reads from the device, again each time it comes into view. */
function readFacts(db: ReturnType<typeof useStore>, release: InstalledRelease, offer: Offer) {
  const packageId = release.package;
  const format = release.definition.examFormat;
  const questions = publishedQuestions(db, packageId);
  const offered = practiceQuestionsOf(db, packageId, offer);
  const request = {
    questions,
    events: answerEvents(db, packageId),
    examSessionIds: submittedExamIds(db, packageId),
    format,
    now: Date.now(),
  };
  const { answered } = readinessData(request);
  // The shares are those of the likely score, which stands for an exam that the package can assemble (SWR-APP-174).
  const estimate =
    examShortfalls(questions, format).length === 0 ? estimateLikelyScore(request).areas : undefined;
  return {
    page: practicePageOf({
      testAreas: release.definition.testAreas.map((area) => area.id),
      offered,
      answered,
      freeAnswered: offer === 'free tier' ? countAnswered(offered, request.events) : undefined,
      estimate,
      pass: format.passMark / format.scored,
    }),
    answered,
    all: questions.length,
    offered: offered.length,
    mistakes: countMistakes(db, packageId, offer),
    saved: countSaved(db, packageId, offer),
    conversations: readConversations(db, packageId).length,
  };
}

function PracticeOfPackage({ release }: { release: InstalledRelease }) {
  const { t } = useTranslation();
  const { direction, language } = useLanguage();
  const router = useRouter();
  const db = useStore();
  const offer = useOffer();
  const explainLock = useExplainLock();
  const fit = useFit();
  const countWord = useCountWord();
  const examStart = useExamStart(release);
  const start = useStartPractice(release.package);
  const format = release.definition.examFormat;
  const pass = format.passMark / format.scored;
  const exam = examOfferOf(release, offer);

  // The answers change in a session, so the facts are read again each time
  // Övning comes into view. They are read in state and effects, not while
  // rendering, because the React Compiler may reuse a value computed while
  // rendering. useFocusEffect needs a stable callback.
  const [facts, setFacts] = useState(() => readFacts(db, release, offer));
  useFocusEffect(
    useCallback(() => {
      setFacts(readFacts(db, release, offer));
    }, [db, release, offer]),
  );
  const [scrolled, setScrolled] = useState(false);
  const { page } = facts;

  return (
    <View style={[styles.screen, { direction }]} testID="practice">
      <BookBar
        kind="back"
        scrolled={scrolled}
        onPress={() => {
          if (router.canGoBack()) router.back();
          else router.replace('/');
        }}
      >
        <PartTag label={t('home.parts.practice')} pill={look.pill} ink={look.ink} />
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
        <AppText accessibilityRole="header" style={styles.title}>
          {t('practice.page.title')}
        </AppText>
        <AppText style={[styles.subtitle, { marginTop: spacing.xs * fit }]}>
          {t('practice.page.subtitle', {
            questions: t('practice.questionCount', { count: facts.all }),
            areas: t('practice.page.areaCount', {
              count: release.definition.testAreas.length,
              word: countWord(release.definition.testAreas.length),
            }),
          })}
        </AppText>
        <Card page={page} answered={facts.answered} pass={pass} exam={exam} release={release} />
        {offer === 'free tier' ? (
          <UnlockRow
            title={t('practice.page.unlockAll', { number: facts.all })}
            line={t('practice.page.freeQuestions', { count: facts.offered })}
            look={look}
            onPress={() => {
              explainLock({ what: 'practice', target: { pathname: '/practice' } });
            }}
            testID="practice-unlock"
          />
        ) : null}
        <WhiteCard
          title={t('practice.page.areas')}
          legend={
            page.card.kind === 'first' || page.card.kind === 'free' || page.card.kind === 'mixed'
              ? undefined
              : {
                  text: t('practice.page.passLegend', { percent: Math.round(100 * pass) }),
                  spoken: t('common.passLine', { percent: Math.round(100 * pass) }),
                }
          }
          padded
        >
          {page.areas.map((area) => (
            <AreaRow
              key={area.id}
              area={area}
              pass={pass}
              release={release}
              onPress={() => {
                start({ kind: 'area', testArea: area.id });
              }}
            />
          ))}
        </WhiteCard>
        <WhiteCard title={t('practice.page.moreWays')}>
          <CardRow
            ink={look.ink}
            art={<MistakesDrawing size={44 * fit} />}
            name={t('practice.mistakes')}
            line={
              facts.mistakes > 0 ? (
                <Flag
                  meaning="wrong"
                  text={t('practice.questionCount', { count: facts.mistakes })}
                  bare
                  testID="practice-mistakes-flag"
                />
              ) : (
                t('practice.noMistakes')
              )
            }
            spoken={
              facts.mistakes > 0
                ? t('practice.questionCount', { count: facts.mistakes })
                : t('practice.noMistakes')
            }
            onPress={
              facts.mistakes > 0
                ? () => {
                    start({ kind: 'mistakes' });
                  }
                : undefined
            }
            testID="practice-mistakes"
          />
          <Hairline />
          <CardRow
            ink={look.ink}
            art={<SavedDrawing size={44 * fit} />}
            name={t('practice.savedScope')}
            line={
              facts.saved > 0
                ? t('practice.questionCount', { count: facts.saved })
                : t('practice.noSaved')
            }
            onPress={
              facts.saved > 0
                ? () => {
                    start({ kind: 'saved' });
                  }
                : undefined
            }
            testID="practice-saved"
          />
          <Hairline />
          <CardRow
            ink={look.ink}
            art={<MixedDrawing size={44 * fit} />}
            name={t('practice.page.mixed')}
            line={t('practice.page.mixedLine', { count: facts.offered })}
            onPress={
              facts.offered > 0
                ? () => {
                    start({ kind: 'all' });
                  }
                : undefined
            }
            testID="practice-mixed"
          />
          <Hairline />
          <CardRow
            ink={look.ink}
            art={<CoachDrawing size={44 * fit} />}
            name={t('coach.conversations.title')}
            line={
              facts.conversations > 0
                ? t('coach.conversations.count', { count: facts.conversations })
                : t('coach.conversations.none')
            }
            onPress={
              facts.conversations > 0
                ? () => {
                    router.push({ pathname: '/coach/conversations', params: { part: 'practice' } });
                  }
                : undefined
            }
            testID="practice-coach"
          />
        </WhiteCard>
      </ScrollView>
      {page.start === 'exam' ? (
        <BookFooter
          label={t(exam.free ? 'exam.page.startFree' : 'exam.page.start')}
          onPress={() => {
            examStart.open();
          }}
          testID="practice-exam"
        />
      ) : (
        <BookFooter
          label={
            page.start.kind === 'area'
              ? t('practice.page.practiseArea', {
                  area: areaName(release, page.start.testArea, language).text,
                })
              : t(
                  page.card.kind === 'free'
                    ? 'practice.page.practiseFree'
                    : 'practice.page.practiseMixed',
                )
          }
          disabled={facts.offered === 0}
          onPress={() => {
            if (page.start !== 'exam') start(page.start);
          }}
          testID="practice-start"
        />
      )}
      {examStart.sheet}
    </View>
  );
}

/** The name of a test area in the learner's language, or its ID when the package does not know it. */
function areaName(release: InstalledRelease, id: string, language: Language) {
  const area = release.definition.testAreas.find((candidate) => candidate.id === id);
  return area === undefined ? { text: id, language } : textIn(area.name, language);
}

/** The card on top: what the page's button starts, and why (SWR-APP-213). */
function Card({
  page,
  answered,
  pass,
  exam,
  release,
}: {
  page: PracticePage;
  answered: number;
  pass: number;
  exam: ExamOffer;
  release: InstalledRelease;
}) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const fit = useFit();
  const { card } = page;
  const passPercent = Math.round(100 * pass);
  const practiceArt = <PartDrawing part="practice" size={56 * fit} />;
  switch (card.kind) {
    case 'first': {
      const figure = t('practice.page.ofCount', { done: card.answered, total: card.of });
      const line = t('practice.page.firstLine', { number: card.of });
      return (
        <HeroCard
          label={t('practice.page.startHere')}
          title={t('practice.page.mixed')}
          art={practiceArt}
          meter={<ProgressMeter share={card.answered / card.of} />}
          figure={figure}
          line={line}
          spoken={`${t('practice.page.startHere')}: ${t('practice.page.mixed')}. ${t('practice.page.answersSpoken', { done: card.answered, total: card.of })}. ${line}`}
          testID="practice-card"
        />
      );
    }
    case 'free': {
      const done = card.answered === card.of;
      const label = t(card.answered === 0 ? 'practice.page.startHere' : 'practice.page.next');
      const line = t(done ? 'lock.practiceUsedUp.text' : 'practice.page.freeLine');
      return (
        <HeroCard
          label={label}
          title={t('practice.page.freeTitle')}
          art={practiceArt}
          meter={<ProgressMeter share={card.answered / card.of} />}
          figure={t('practice.page.ofCount', { done: card.answered, total: card.of })}
          line={line}
          spoken={`${label}: ${t('practice.page.freeTitle')}. ${t('practice.page.answersSpoken', { done: card.answered, total: card.of })}. ${line}`}
          testID="practice-card"
        />
      );
    }
    case 'mixed': {
      const line = t('practice.page.mixedNoEstimate');
      return (
        <HeroCard
          label={t('practice.page.next')}
          title={t('practice.page.mixed')}
          art={practiceArt}
          meter={<ProgressMeter share={1} />}
          figure={t('practice.page.answers', { number: answered })}
          line={line}
          spoken={`${t('practice.page.next')}: ${t('practice.page.mixed')}. ${t('practice.page.answers', { number: answered })}. ${line}`}
          testID="practice-card"
        />
      );
    }
    case 'weakest': {
      const name = areaName(release, card.testArea, language);
      const percent = Math.round(100 * card.share);
      const meaning = card.share >= pass ? meaningColours.good : meaningColours.gap;
      const line = t('practice.page.weakestLine', { pass: passPercent });
      return (
        <HeroCard
          label={t('practice.page.next')}
          title={name.text}
          titleLanguage={name.language}
          art={practiceArt}
          meter={
            <PassBar
              share={card.share}
              pass={pass}
              height={10}
              style={styles.whiteBar}
              testID="practice-card-bar"
            />
          }
          figure={t('practice.page.percent', { percent })}
          figureColour={meaning.ink}
          line={line}
          spoken={`${t('practice.page.next')}: ${name.text}. ${t('practice.page.shareSpoken', { percent })}. ${line}`}
          testID="practice-card"
        />
      );
    }
    case 'ready': {
      const line = t('practice.page.readyLine', {
        questions: exam.format.questions,
        minutes: exam.format.timeLimitMinutes,
      });
      return (
        <HeroCard
          label={t('practice.page.next')}
          title={t('practice.page.ready')}
          art={<PartDrawing part="exam" size={56 * fit} />}
          meter={<Segments done={card.areas} total={card.areas} />}
          figure={t('practice.page.ofCount', { done: card.areas, total: card.areas })}
          figureColour={meaningColours.good.ink}
          line={line}
          spoken={`${t('practice.page.next')}: ${t('practice.page.ready')}. ${t('practice.page.readySpoken', { done: card.areas, total: card.areas })}. ${line}`}
          testID="practice-card"
        />
      );
    }
  }
}

/** A test area of Dina områden: its share on its bar against the pass mark, or before it its questions. */
function AreaRow({
  area,
  pass,
  release,
  onPress,
}: {
  area: PracticeArea;
  pass: number;
  release: InstalledRelease;
  onPress: () => void;
}) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const name = areaName(release, area.id, language);
  const open = area.questions > 0;
  const percent = area.share === undefined ? undefined : Math.round(100 * area.share);
  const spoken =
    percent === undefined
      ? `${name.text}, ${t('practice.questionCount', { count: area.questions })}`
      : t('practice.page.areaSpoken', { area: name.text, percent, pass: Math.round(100 * pass) });
  return (
    <BarRow
      name={
        <ContentText
          language={name.language}
          style={[styles.areaName, !open && styles.muted]}
          numberOfLines={1}
        >
          {name.text}
        </ContentText>
      }
      meter={
        area.share === undefined ? (
          <AppText style={styles.count}>
            {t('practice.questionCount', { count: area.questions })}
          </AppText>
        ) : (
          <ShareMeter share={area.share} pass={pass} testID={`practice-area-bar-${area.id}`} />
        )
      }
      spoken={spoken}
      ink={look.ink}
      onPress={onPress}
      disabled={!open}
      testID={`practice-area-${area.id}`}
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
  areaName: {
    fontSize: fontSizes.body,
    lineHeight: 22,
    fontWeight: '600',
  },
  muted: {
    color: colours.mutedText,
  },
  count: {
    color: colours.mutedText,
    fontSize: 14,
    lineHeight: 20,
  },
});
