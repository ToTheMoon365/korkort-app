import { estimateLikelyScore, examShortfalls, readinessData } from '@kortklar/core';
import {
  answerEvents,
  publishedQuestions,
  submittedExamIds,
  type InstalledRelease,
} from '@kortklar/local-store';
import { useFocusEffect, useRouter } from 'expo-router';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import Lock from 'lucide-react-native/icons/lock';
import { useCallback, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { AccessGate } from '../access/AccessGate';
import { signInFor } from '../access/locks';
import { useAccess, useOffer } from '../access/useAccess';
import type { Offer } from '../access/offer';
import { BookBar, PartTag } from '../book/BookBar';
import { BookFooter } from '../book/BookFooter';
import { useCountWord } from '../book/stateWords';
import { readConversations } from '../coach/conversations';
import { AppText } from '../design/AppText';
import { ContentText } from '../design/ContentText';
import { Fit, useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { MessageScreen } from '../design/MessageScreen';
import { PassBar } from '../design/PassBar';
import {
  colours,
  fontSizes,
  meaningColours,
  minTouchSize,
  pageMargin,
  partSizes,
  spacing,
} from '../design/tokens';
import { PartDrawing } from '../home/PartDrawing';
import { partColours } from '../home/parts';
import { textIn } from '../i18n/contentText';
import { useLanguage } from '../i18n/LanguageProvider';
import { Flag } from '../plan/Flag';
import { HeroCard, ProgressMeter, Segments } from '../practice/HeroCard';
import { countMistakes, countSaved, practiceQuestionsOf } from '../practice/offeredQuestions';
import {
  CoachDrawing,
  MistakesDrawing,
  MixedDrawing,
  SavedDrawing,
} from '../practice/PracticeDrawings';
import { practicePageOf, type PracticeArea, type PracticePage } from '../practice/practicePage';
import { scopeParams, type PracticeScope } from '../practice/session';
import { useStudyPackage } from '../practice/useStudyPackage';
import { useStore } from '../store/StoreProvider';

const look = partColours.practice;
/** The soft shadow of a white card on the milk white (practice.css). */
const cardShadow = '0 1px 2px rgba(30, 42, 59, 0.05), 0 8px 22px rgba(30, 42, 59, 0.07)';
/** The track of a bar on a white card. */
const whiteTrack = '#efe9df';

/**
 * S43 Övning (D-175): where the learner practises many questions, sees their
 * strong and weak test areas and gets ready for an exam. On top stands what
 * Börja öva starts (SWR-APP-213), under it the test areas against the pass
 * mark (SWR-APP-214), and the other ways to practise: Mina fel (SWR-APP-008),
 * the saved questions (SWR-APP-007) and questions from every area
 * (SWR-APP-001). The app chooses each question from the learner's answers
 * (SWR-APP-025). Without access, the page practises the free tier's
 * questions, with a way to all of them (SWR-APP-096).
 */
export function PracticeScreen() {
  return (
    <AccessGate freeTier>
      <Fit>
        <Practice />
      </Fit>
    </AccessGate>
  );
}

function Practice() {
  const { t } = useTranslation();
  const release = useStudyPackage();
  if (release === undefined) return <MessageScreen message={t('start.noContent')} />;
  return <PracticeOfPackage release={release} />;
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
  const { direction } = useLanguage();
  const router = useRouter();
  const db = useStore();
  const offer = useOffer();
  const access = useAccess();
  const fit = useFit();
  const countWord = useCountWord();
  const format = release.definition.examFormat;
  const pass = format.passMark / format.scored;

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

  function start(scope: PracticeScope) {
    router.push({ pathname: '/practice/session', params: scopeParams(scope) });
  }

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
        <Card page={page} answered={facts.answered} pass={pass} release={release} />
        {offer === 'free tier' ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${t(
              access === 'signed out' ? 'practice.page.signInForAll' : 'practice.page.unlockAll',
              { number: facts.all },
            )}, ${t('practice.page.freeQuestions', { count: facts.offered })}`}
            onPress={() => {
              router.push(
                access === 'signed out' ? signInFor({ pathname: '/practice' }) : '/purchase',
              );
            }}
            style={({ pressed }) => [
              styles.unlock,
              {
                minHeight: 60 * fit,
                marginTop: 12 * fit,
                borderRadius: 16 * fit,
                paddingStart: 10 * fit,
                paddingEnd: 12 * fit,
                gap: 12 * fit,
              },
              pressed && styles.pressed,
            ]}
            testID="practice-unlock"
          >
            <View
              style={[
                styles.lockRound,
                { width: 40 * fit, height: 40 * fit, borderRadius: 11 * fit },
              ]}
            >
              <Icon icon={Lock} colour={look.ink} size={18} />
            </View>
            <View style={styles.rowText}>
              <AppText style={styles.strong}>
                {t(
                  access === 'signed out'
                    ? 'practice.page.signInForAll'
                    : 'practice.page.unlockAll',
                  {
                    number: facts.all,
                  },
                )}
              </AppText>
              <AppText variant="muted">
                {t('practice.page.freeQuestions', { count: facts.offered })}
              </AppText>
            </View>
            <Icon icon={ChevronRight} directional colour={look.ink} size={20} />
          </Pressable>
        ) : null}
        <WhiteCard
          title={t('practice.page.areas')}
          legend={page.card.kind === 'first' || page.card.kind === 'mixed' ? undefined : pass}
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
          <WayRow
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
          <WayRow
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
          <WayRow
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
          <WayRow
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
          label={t('practice.page.takeExam')}
          onPress={() => {
            router.push('/exam');
          }}
          testID="practice-exam"
        />
      ) : (
        <BookFooter
          label={t('practice.page.start')}
          disabled={facts.offered === 0}
          onPress={() => {
            if (page.start !== 'exam') start(page.start);
          }}
          testID="practice-start"
        />
      )}
    </View>
  );
}

/** The card on top: what Börja öva starts, and why (SWR-APP-213). */
function Card({
  page,
  answered,
  pass,
  release,
}: {
  page: PracticePage;
  answered: number;
  pass: number;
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
      const area = release.definition.testAreas.find((candidate) => candidate.id === card.testArea);
      const name =
        area === undefined ? { text: card.testArea, language } : textIn(area.name, language);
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
        questions: release.definition.examFormat.questions,
        minutes: release.definition.examFormat.timeLimitMinutes,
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

/** A white card with its head inside: its name, and for the bars the legend of the pass mark's tick. */
function WhiteCard({
  title,
  legend,
  padded = false,
  children,
}: {
  title: string;
  /** The pass mark's share, whose tick the legend explains. */
  legend?: number;
  /** Whether the rows stand inside the card's padding, as the bars do, or reach its edges, as the rows do. */
  padded?: boolean;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  return (
    <View
      style={[
        styles.white,
        {
          marginTop: 12 * fit,
          borderRadius: 24 * fit,
          paddingTop: 2 * fit,
          paddingBottom: (padded ? 10 : 6) * fit,
          paddingHorizontal: padded ? 16 * fit : 0,
        },
      ]}
    >
      <View
        style={[
          styles.head,
          { minHeight: 48 * fit, gap: 12 * fit, paddingHorizontal: padded ? 0 : 16 * fit },
        ]}
      >
        <AppText accessibilityRole="header" style={styles.headText}>
          {title}
        </AppText>
        {legend === undefined ? null : (
          <View
            style={[styles.legend, { gap: 7 * fit }]}
            accessible
            accessibilityLabel={t('common.passLine', { percent: Math.round(100 * legend) })}
          >
            <View style={[styles.tick, { width: 2 * fit, height: 14 * fit, borderRadius: fit }]} />
            <AppText style={styles.legendText}>
              {t('practice.page.passLegend', { percent: Math.round(100 * legend) })}
            </AppText>
          </View>
        )}
      </View>
      {children}
    </View>
  );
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
  const fit = useFit();
  const content = release.definition.testAreas.find((candidate) => candidate.id === area.id);
  const name = content === undefined ? { text: area.id, language } : textIn(content.name, language);
  const open = area.questions > 0;
  const percent = area.share === undefined ? undefined : Math.round(100 * area.share);
  const spoken =
    percent === undefined
      ? `${name.text}, ${t('practice.questionCount', { count: area.questions })}`
      : t('practice.page.areaSpoken', { area: name.text, percent, pass: Math.round(100 * pass) });
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={spoken}
      accessibilityState={{ disabled: !open }}
      disabled={!open}
      onPress={onPress}
      style={({ pressed }) => [
        {
          minHeight: minTouchSize * fit,
          paddingTop: 7 * fit,
          paddingBottom: 9 * fit,
          borderRadius: 12 * fit,
        },
        pressed && styles.pressed,
      ]}
      testID={`practice-area-${area.id}`}
    >
      <View style={[styles.areaLine, { gap: 8 * fit }]}>
        <ContentText
          language={name.language}
          style={[styles.areaName, !open && styles.muted]}
          numberOfLines={1}
        >
          {name.text}
        </ContentText>
        {open ? <Icon icon={ChevronRight} directional colour={look.ink} size={18} /> : null}
      </View>
      <View style={[styles.areaMeter, { gap: 12 * fit, minHeight: 20 * fit, marginTop: 7 * fit }]}>
        {area.share === undefined ? (
          <AppText style={styles.count}>
            {t('practice.questionCount', { count: area.questions })}
          </AppText>
        ) : (
          <>
            <PassBar
              share={area.share}
              pass={pass}
              style={[styles.areaBar, { backgroundColor: whiteTrack }]}
              testID={`practice-area-bar-${area.id}`}
            />
            <AppText
              style={[
                styles.areaPercent,
                { minWidth: 42 * fit },
                { color: (area.share >= pass ? meaningColours.good : meaningColours.gap).ink },
              ]}
            >
              {t('practice.page.percent', { percent })}
            </AppText>
          </>
        )}
      </View>
    </Pressable>
  );
}

/** A way to practise of Fler sätt att öva, with its drawing, which rounds its own corners for its mark. One without questions is grey and cannot be chosen. */
function WayRow({
  art,
  name,
  line,
  spoken,
  onPress,
  testID,
}: {
  art: ReactNode;
  name: string;
  line: ReactNode;
  /** What screen readers hear after the name, when the line is not a text. */
  spoken?: string;
  onPress: (() => void) | undefined;
  testID: string;
}) {
  const fit = useFit();
  const open = onPress !== undefined;
  const lineText = typeof line === 'string' ? line : spoken;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={lineText === undefined ? name : `${name}, ${lineText}`}
      accessibilityState={{ disabled: !open }}
      disabled={!open}
      onPress={onPress}
      style={({ pressed }) => [
        styles.way,
        { minHeight: 66 * fit, gap: 14 * fit, paddingStart: 12 * fit, paddingEnd: 14 * fit },
        pressed && styles.pressed,
      ]}
      testID={testID}
    >
      {art}
      <View style={styles.rowText}>
        <AppText style={[styles.wayName, !open && styles.muted]}>{name}</AppText>
        {typeof line === 'string' ? (
          <AppText style={styles.wayLine} numberOfLines={1}>
            {line}
          </AppText>
        ) : (
          line
        )}
      </View>
      {open ? <Icon icon={ChevronRight} directional colour={look.ink} size={20} /> : null}
    </Pressable>
  );
}

/** The hairline between two rows, from the text's start to the card's end. */
function Hairline() {
  const fit = useFit();
  return (
    <View style={[styles.hairline, { marginStart: 70 * fit, marginEnd: 14 * fit, height: fit }]} />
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
  unlock: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colours.surface,
    boxShadow: cardShadow,
  },
  lockRound: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: look.pill,
  },
  rowText: {
    flex: 1,
    minWidth: 0,
  },
  strong: {
    fontWeight: '600',
  },
  pressed: {
    backgroundColor: colours.pressed,
  },
  white: {
    backgroundColor: colours.surface,
    boxShadow: cardShadow,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headText: {
    flexShrink: 1,
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '600',
  },
  legend: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  tick: {
    backgroundColor: colours.text,
    opacity: 0.6,
  },
  legendText: {
    color: colours.mutedText,
    fontSize: 13,
    lineHeight: 18,
  },
  areaLine: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  areaName: {
    flex: 1,
    minWidth: 0,
    fontSize: fontSizes.body,
    lineHeight: 22,
    fontWeight: '600',
  },
  muted: {
    color: colours.mutedText,
  },
  areaMeter: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  areaBar: {
    flex: 1,
  },
  areaPercent: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '600',
    textAlign: 'right',
  },
  count: {
    color: colours.mutedText,
    fontSize: 14,
    lineHeight: 20,
  },
  way: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  wayName: {
    fontSize: fontSizes.body,
    lineHeight: 22,
    fontWeight: '600',
  },
  wayLine: {
    color: colours.mutedText,
    fontSize: 14,
    lineHeight: 20,
  },
  hairline: {
    backgroundColor: '#f0ebe3',
  },
});
