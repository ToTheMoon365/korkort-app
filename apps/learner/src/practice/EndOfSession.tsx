// S44 The end of a practice session (D-175): what the session gave, and where
// its mistakes and minutes went. The card says the right answers and shows
// each answer in the order it came as right or wrong (SWR-APP-217); from the
// 20th answer before the session, a card shows the expected share before and
// after it (SWR-APP-218); and rows lead to Mina fel and Din plan
// (SWR-APP-219). A session of mistakes that leaves none says so
// (SWR-APP-220).
import { estimateLikelyScore, examShortfalls } from '@kortklar/core';
import {
  answerEvents,
  publishedQuestions,
  studiedActivities,
  submittedExamIds,
  type InstalledRelease,
} from '@kortklar/local-store';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { useOffer } from '../access/useAccess';
import { BookBar, PartTag } from '../book/BookBar';
import { BookFooter } from '../book/BookFooter';
import { useCountWord } from '../book/stateWords';
import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import {
  colours,
  meaningColours,
  minTouchSize,
  pageMargin,
  partSizes,
  spacing,
} from '../design/tokens';
import { PartDrawing } from '../home/PartDrawing';
import { mixColours, partColours } from '../home/parts';
import { usePlanToday } from '../home/planNext';
import { textIn } from '../i18n/contentText';
import { useLanguage } from '../i18n/LanguageProvider';
import { learnerAnswers } from '../newLearner/answers';
import { Flag } from '../plan/Flag';
import { planOfToday } from '../plan/planFacts';
import { sessionOf } from '../plan/planView';
import { useStore } from '../store/StoreProvider';

import { AnswerStrip, HeroCard } from './HeroCard';
import { practiceQuestionsOf } from './offeredQuestions';
import { MistakesDrawing } from './PracticeDrawings';
import type { PracticeScope } from './session';
import { eventsBefore, sessionEndOf } from './sessionEnd';

const look = partColours.practice;
const cardShadow = '0 1px 2px rgba(30, 42, 59, 0.05), 0 8px 22px rgba(30, 42, 59, 0.07)';
const whiteTrack = '#efe9df';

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
}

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
    published: published.map((question) => question.id),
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
  const plan = planOfToday(db, release, learnerAnswers.get(), new Date());
  return {
    end,
    minutes: Math.max(1, Math.round(studied?.minutes ?? 0)),
    gain,
    session: plan === undefined ? undefined : sessionOf(plan),
  };
}

export function EndOfSession(props: EndOfSessionProps) {
  const { release, onDone, onGoOn, onMistakes, onPlan } = props;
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
        <View
          style={[
            styles.white,
            { marginTop: 12 * fit, borderRadius: 24 * fit, paddingVertical: 6 * fit },
          ]}
        >
          <Row
            art={<MistakesDrawing size={44 * fit} done={end.mistakes === 0} />}
            name={t('practice.mistakes')}
            line={
              end.mistakes === 0 ? (
                t('practice.noMistakes')
              ) : (
                <Flag
                  meaning="wrong"
                  bare
                  text={
                    end.added === 0
                      ? t('practice.questionCount', { count: end.mistakes })
                      : t('practice.sessionEnd.mistakesRow', {
                          questions: t('practice.questionCount', { count: end.mistakes }),
                          added: t('practice.sessionEnd.added', { count: end.added }),
                        })
                  }
                  testID="practice-end-mistakes-flag"
                />
              )
            }
            spoken={
              end.mistakes === 0
                ? t('practice.noMistakes')
                : end.added === 0
                  ? t('practice.questionCount', { count: end.mistakes })
                  : t('practice.sessionEnd.mistakesRow', {
                      questions: t('practice.questionCount', { count: end.mistakes }),
                      added: t('practice.sessionEnd.added', { count: end.added }),
                    })
            }
            onPress={end.mistakes === 0 ? undefined : onMistakes}
            testID="practice-end-mistakes"
          />
          {planToday === undefined ? null : (
            <>
              <View
                style={[
                  styles.hairline,
                  { marginStart: 70 * fit, marginEnd: 14 * fit, height: fit },
                ]}
              />
              <Row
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
        </View>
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

/** The expected share before and after the session, on its bar against the pass mark (SWR-APP-218). */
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
  const fit = useFit();
  const percent = (share: number) => Math.round(100 * share);
  const points = percent(after) - percent(before);
  const meaning = after >= pass ? meaningColours.good : meaningColours.gap;
  const bar = 10 * fit;
  const width = (share: number) =>
    `${String(Math.min(100, Math.max(0, percent(share))))}%` as const;
  return (
    <View
      accessible
      accessibilityLabel={t('practice.sessionEnd.gainSpoken', {
        area: name,
        before: percent(before),
        after: percent(after),
        pass: percent(pass),
      })}
      style={[
        styles.white,
        {
          marginTop: 12 * fit,
          borderRadius: 24 * fit,
          paddingTop: 2 * fit,
          paddingBottom: 14 * fit,
          paddingHorizontal: 16 * fit,
        },
      ]}
      testID="practice-end-gain"
    >
      <View style={[styles.head, { minHeight: 48 * fit, gap: 12 * fit }]}>
        <AppText style={styles.headText}>{name}</AppText>
        <View style={[styles.legend, { gap: 7 * fit }]}>
          <View style={[styles.tick, { width: 2 * fit, height: 14 * fit, borderRadius: fit }]} />
          <AppText style={styles.legendText}>
            {t('practice.page.passLegend', { percent: percent(pass) })}
          </AppText>
        </View>
      </View>
      <View style={[styles.gainLine, { gap: 8 * fit }]}>
        <AppText style={styles.gainText} testID="practice-end-gain-line">
          {t('practice.sessionEnd.gain', { before: percent(before), after: percent(after) })}
        </AppText>
        <AppText
          style={[
            styles.points,
            { color: points > 0 ? meaningColours.good.ink : colours.mutedText },
          ]}
          testID="practice-end-gain-points"
        >
          {points > 0 ? `+${String(points)}` : points < 0 ? `−${String(-points)}` : '±0'}
        </AppText>
      </View>
      <View
        style={[
          styles.track,
          { height: bar, borderRadius: bar / 2, marginTop: 10 * fit, backgroundColor: whiteTrack },
        ]}
      >
        {before > after ? (
          <View
            style={[
              styles.fill,
              { width: width(before), borderRadius: bar / 2 },
              { backgroundColor: mixColours(meaning.mark, '#ffffff', 0.7) },
            ]}
          />
        ) : null}
        <View
          style={[
            styles.fill,
            { width: width(after), borderRadius: bar / 2, backgroundColor: meaning.mark },
          ]}
          testID="practice-end-gain-after"
        />
        {before < after ? (
          <View
            style={[
              styles.fill,
              { width: width(before), borderRadius: bar / 2 },
              { backgroundColor: mixColours(meaning.mark, '#ffffff', 0.5) },
            ]}
          />
        ) : null}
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
  );
}

function Row({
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
        styles.row,
        {
          minHeight: Math.max(66, minTouchSize) * fit,
          gap: 14 * fit,
          paddingStart: 12 * fit,
          paddingEnd: 14 * fit,
        },
        pressed && styles.pressed,
      ]}
      testID={testID}
    >
      {art}
      <View style={styles.rowText}>
        <AppText style={[styles.rowName, !open && styles.muted]}>{name}</AppText>
        {typeof line === 'string' ? (
          <AppText style={styles.rowLine} numberOfLines={1}>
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
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  pressed: {
    backgroundColor: colours.pressed,
  },
  art: {
    overflow: 'hidden',
  },
  rowText: {
    flex: 1,
    minWidth: 0,
  },
  rowName: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '600',
  },
  muted: {
    color: colours.mutedText,
  },
  rowLine: {
    color: colours.mutedText,
    fontSize: 14,
    lineHeight: 20,
  },
  hairline: {
    backgroundColor: '#f0ebe3',
  },
});
