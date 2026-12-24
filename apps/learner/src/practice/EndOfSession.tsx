// S44 The end of a practice session (D-175): what the session gave, and where
// its mistakes and minutes went. The card says the right answers and shows
// each answer in the order it came as right or wrong (SWR-APP-217); from the
// 20th answer before the session, a card shows the expected share before and
// after it (SWR-APP-218); and rows lead to Dina fel and Din plan
// (SWR-APP-219). A session of mistakes that leaves none says so
// (SWR-APP-220), and one that used up the free questions says so in a popup
// over the end (SWR-APP-264).
import { estimateLikelyScore, examShortfalls } from '@teoriproffs/core';
import {
  answerEvents,
  publishedQuestions,
  studiedActivities,
  submittedExamIds,
  type InstalledRelease,
} from '@teoriproffs/local-store';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useEffectEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';

import { useOffer } from '../access/useAccess';
import { BookBar, PartTag } from '../book/BookBar';
import { BookFooter } from '../book/BookFooter';
import { useCountWord } from '../book/stateWords';
import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { colours, meaningColours, pageMargin, partSizes, spacing } from '../design/tokens';
import { CardRow, Hairline, WhiteCard, whiteTrack } from '../design/WhiteCard';
import { PartDrawing } from '../home/PartDrawing';
import { mixColours, partColours } from '../home/parts';
import { usePlanToday } from '../home/planNext';
import { textIn } from '../i18n/contentText';
import { useLanguage } from '../i18n/LanguageProvider';
import { signed } from '../i18n/signed';
import { learnerAnswers } from '../newLearner/answers';
import { Flag } from '../plan/Flag';
import { planOfToday } from '../plan/planFacts';
import { sessionOf } from '../plan/planView';
import { useStore } from '../store/StoreProvider';

import { AnswerStrip, HeroCard } from './HeroCard';
import { openQuestionsOf, practiceQuestionsOf } from './offeredQuestions';
import { MistakesDrawing } from './PracticeDrawings';
import type { PracticeScope } from './session';
import { eventsBefore, sessionEndOf } from './sessionEnd';

const look = partColours.practice;

interface EndOfSessionProps {
  release: InstalledRelease;
  scope: PracticeScope;
  sessionId: string;
  /** The questions of the session, as it chose them at its start. */
  questions: readonly string[];
  onDone: () => void;
  onGoOn: () => void;
  onMistakes: () => void;
  onPlan: () => void;
  /** Called once when the session gave the last of the free questions its first answer (SWR-APP-264). */
  onUsedUp: () => void;
}

/** How long the result stands alone before the popup says that the free questions are used up, in ms. */
const usedUpPause = 900;

/** What the end reads from the device, once the session's study time is kept. */
function readEnd(
  db: ReturnType<typeof useStore>,
  release: InstalledRelease,
  offer: ReturnType<typeof useOffer>,
  { scope, sessionId, questions }: Pick<EndOfSessionProps, 'scope' | 'sessionId' | 'questions'>,
) {
  const packageId = release.package;
  const format = release.definition.examFormat;
  const published = publishedQuestions(db, packageId);
  const events = answerEvents(db, packageId);
  const end = sessionEndOf({
    scope,
    sessionId,
    questions,
    events,
    offered: practiceQuestionsOf(db, packageId, offer).map((question) => question.id),
    open: openQuestionsOf(db, packageId, offer).map((question) => question.id),
    published: published.map((question) => question.id),
    free: offer === 'free tier',
  });
  const studied = studiedActivities(db, packageId, '').find(
    (activity) => activity.activityId === sessionId,
  );
  let gain: { before: number; after: number } | undefined;
  if (end.showsGain && examShortfalls(published, format).length === 0) {
    const request = {
      questions: published,
      events,
      examSessionIds: submittedExamIds(db, packageId),
      format,
      now: Date.now(),
    };
    const shareOf = (estimate: ReturnType<typeof estimateLikelyScore>) =>
      end.gainArea === undefined
        ? estimate.expected / format.scored
        : (estimate.areas.find((area) => area.testArea === end.gainArea)?.expectedShare ?? 0);
    gain = {
      before: shareOf(estimateLikelyScore({ ...request, events: eventsBefore(events, sessionId) })),
      after: shareOf(estimateLikelyScore(request)),
    };
  }
  const plan = planOfToday(db, release, learnerAnswers.get(), new Date(), offer);
  return {
    end,
    minutes: Math.max(1, Math.round(studied?.minutes ?? 0)),
    gain,
    session: plan === undefined ? undefined : sessionOf(plan),
  };
}

export function EndOfSession(props: EndOfSessionProps) {
  const { release, onDone, onGoOn, onMistakes, onPlan, onUsedUp } = props;
  const { t } = useTranslation();
  const { direction, language } = useLanguage();
  const db = useStore();
  const offer = useOffer();
  const fit = useFit();
  const countWord = useCountWord();
  const [facts, setFacts] = useState(() => readEnd(db, release, offer, props));
  // The session's study time is kept as its activity ends, after this first
  // rendering, so the end reads its facts again as it shows.
  const { scope, sessionId, questions } = props;
  useFocusEffect(
    useCallback(() => {
      setFacts(readEnd(db, release, offer, { scope, sessionId, questions }));
    }, [db, release, offer, scope, sessionId, questions]),
  );
  const planToday = usePlanToday(facts.session);
  const { end, minutes, gain } = facts;
  const usedUp = offer === 'free tier' && end.usedUp;
  const sayUsedUp = useEffectEvent(onUsedUp);
  useEffect(() => {
    if (!usedUp) return undefined;
    const timer = setTimeout(() => {
      sayUsedUp();
    }, usedUpPause);
    return () => {
      clearTimeout(timer);
    };
  }, [usedUp]);
  const format = release.definition.examFormat;
  const pass = format.passMark / format.scored;
  const areaName = (id: string) => {
    const area = release.definition.testAreas.find((candidate) => candidate.id === id);
    return area === undefined ? id : textIn(area.name, language).text;
  };

  const sub = {
    questions: t('practice.questionCount', { count: end.answers.length }),
    minutes: t('practice.sessionEnd.minutes', { count: minutes }),
  };
  const subtitle = end.noMistakesLeft
    ? t('practice.mistakesDone')
    : scope.kind === 'area'
      ? t('practice.sessionEnd.ofArea', { ...sub, area: areaName(scope.testArea) })
      : scope.kind === 'all'
        ? t('practice.sessionEnd.ofAll', sub)
        : scope.kind === 'mistakes'
          ? t('practice.sessionEnd.ofMistakes', sub)
          : scope.kind === 'saved'
            ? t('practice.sessionEnd.ofSaved', sub)
            : scope.kind === 'exam'
              ? t('practice.sessionEnd.ofExam', sub)
              : t('practice.sessionEnd.ofStep', sub);
  const wrong = end.answers.length - end.right;
  const line =
    end.inMistakes === 1
      ? t('practice.sessionEnd.inMistakesOne')
      : end.inMistakes > 1
        ? t('practice.sessionEnd.inMistakesMany', { word: countWord(end.inMistakes) })
        : wrong > 0
          ? t('practice.sessionEnd.cameBack')
          : t('practice.sessionEnd.allRight');
  const figure = t('practice.sessionEnd.figure', { right: end.right, total: end.answers.length });
  const mistakesLine =
    end.added === 0
      ? t('practice.questionCount', { count: end.mistakes })
      : t('practice.sessionEnd.mistakesRow', {
          questions: t('practice.questionCount', { count: end.mistakes }),
          added: t('practice.sessionEnd.added', { count: end.added }),
        });

  return (
    <View style={[styles.screen, { direction }]} testID="practice-end">
      <BookBar kind="close" onPress={onDone} scrolled={false}>
        <PartTag label={t('home.parts.practice')} pill={look.pill} ink={look.ink} />
      </BookBar>
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: pageMargin * fit,
          paddingTop: 14 * fit,
          paddingBottom: spacing.l * fit,
        }}
      >
        <AppText accessibilityRole="header" style={styles.title}>
          {end.noMistakesLeft ? t('practice.sessionEnd.noneLeft') : t('practice.sessionEnd.title')}
        </AppText>
        <AppText
          style={[styles.subtitle, { marginTop: spacing.xs * fit }]}
          testID="practice-end-sub"
        >
          {subtitle}
        </AppText>
        <HeroCard
          label={t('practice.sessionEnd.yourAnswers')}
          title={figure}
          art={<PartDrawing part="practice" size={56 * fit} />}
          meter={<AnswerStrip answers={end.answers} />}
          figure=""
          line={line}
          spoken={t('practice.sessionEnd.spoken', {
            right: end.right,
            total: end.answers.length,
            line,
          })}
          testID="practice-end-card"
        />
        {gain === undefined ? null : (
          <Gain
            name={
              end.gainArea === undefined
                ? t('practice.sessionEnd.allAreas')
                : areaName(end.gainArea)
            }
            before={gain.before}
            after={gain.after}
            pass={pass}
          />
        )}
        <WhiteCard>
          <CardRow
            ink={look.ink}
            art={<MistakesDrawing size={44 * fit} done={end.mistakes === 0} />}
            name={t('practice.mistakes')}
            line={
              end.mistakes === 0 ? (
                t('practice.noMistakes')
              ) : (
                <Flag
                  meaning="wrong"
                  bare
                  text={mistakesLine}
                  testID="practice-end-mistakes-flag"
                />
              )
            }
            spoken={mistakesLine}
            onPress={end.mistakes === 0 ? undefined : onMistakes}
            testID="practice-end-mistakes"
          />
          {planToday === undefined ? null : (
            <>
              <Hairline />
              <CardRow
                ink={look.ink}
                art={
                  <View style={[styles.art, { borderRadius: 12 * fit }]}>
                    <PartDrawing part="plan" size={44 * fit} share={planToday.today?.share ?? 0} />
                  </View>
                }
                name={t('home.parts.plan')}
                line={planToday.line}
                onPress={onPlan}
                testID="practice-end-plan"
              />
            </>
          )}
        </WhiteCard>
      </ScrollView>
      <BookFooter
        label={t('practice.sessionEnd.done')}
        onPress={onDone}
        link={{ label: t('practice.sessionEnd.goOn'), onPress: onGoOn, testID: 'practice-go-on' }}
        testID="practice-done"
      />
    </View>
  );
}

/**
 * The expected share before and after the session, on its bar against the
 * pass mark (SWR-APP-218), with the stretch that is missing up to it
 * (SWR-APP-255). A session of questions that the learner has had may leave it
 * as it was, and then the card says one share and not two alike.
 */
function Gain({
  name,
  before,
  after,
  pass,
}: {
  name: string;
  before: number;
  after: number;
  pass: number;
}) {
  const { t } = useTranslation();
  const { direction } = useLanguage();
  const fit = useFit();
  const percent = (share: number) => Math.round(100 * share);
  const points = percent(after) - percent(before);
  const words = { area: name, before: percent(before), after: percent(after), pass: percent(pass) };
  const same = { ...words, share: words.after };
  const meaning = after >= pass ? meaningColours.good : meaningColours.gap;
  const bar = 10 * fit;
  const width = (share: number) =>
    `${String(Math.min(100, Math.max(0, percent(share))))}%` as const;
  const part = (share: number, colour: string, testID?: string) => (
    <View
      style={[styles.fill, { width: width(share), borderRadius: bar / 2, backgroundColor: colour }]}
      testID={testID}
    />
  );
  return (
    <WhiteCard
      title={name}
      legend={{
        text: t('practice.page.passLegend', { percent: percent(pass) }),
        spoken: t('common.passLine', { percent: percent(pass) }),
      }}
      padded
    >
      <View
        accessible
        accessibilityLabel={
          points === 0
            ? t('practice.sessionEnd.sameSpoken', same)
            : t('practice.sessionEnd.gainSpoken', words)
        }
        style={{ paddingBottom: 4 * fit }}
        testID="practice-end-gain"
      >
        <View style={[styles.gainLine, { gap: 8 * fit }]}>
          <AppText style={styles.gainText} testID="practice-end-gain-line">
            {points === 0
              ? t('practice.sessionEnd.same', same)
              : t('practice.sessionEnd.gain', words)}
          </AppText>
          <AppText
            style={[
              styles.points,
              { color: points > 0 ? meaningColours.good.ink : colours.mutedText },
            ]}
            testID="practice-end-gain-points"
          >
            {signed(points, direction)}
          </AppText>
        </View>
        <View style={[styles.track, { height: bar, borderRadius: bar / 2, marginTop: 10 * fit }]}>
          {after > 0 && after < pass
            ? part(pass, colours.passGap, 'practice-end-gain-missing')
            : null}
          {before > after ? part(before, mixColours(meaning.mark, '#ffffff', 0.7)) : null}
          {part(after, meaning.mark, 'practice-end-gain-after')}
          {before < after ? part(before, mixColours(meaning.mark, '#ffffff', 0.5)) : null}
          <View
            style={[
              styles.pass,
              {
                start: width(pass),
                top: -bar / 2,
                width: 2 * fit,
                height: 2 * bar,
                marginStart: -fit,
              },
            ]}
          />
        </View>
      </View>
    </WhiteCard>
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
  gainLine: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  gainText: {
    flex: 1,
    fontWeight: '600',
  },
  points: {
    fontWeight: '600',
  },
  track: {
    backgroundColor: whiteTrack,
    boxShadow: 'inset 0 1px 2px rgba(30, 42, 59, 0.08)',
  },
  fill: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    start: 0,
  },
  pass: {
    position: 'absolute',
    backgroundColor: colours.text,
    opacity: 0.6,
  },
  art: {
    overflow: 'hidden',
  },
});
