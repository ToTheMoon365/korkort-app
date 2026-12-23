import { freeMoments, type MomentState } from '@kortklar/core';
import {
  latestChecks,
  lessonOf,
  publishedMoments,
  storedQuestion,
  type InstalledRelease,
} from '@kortklar/local-store';
import { Redirect, useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';

import { useExplainLock } from '../access/LockProvider';
import { momentLock, partLock, progressLock } from '../access/locks';
import { useAccess, useOffer } from '../access/useAccess';
import { checkOutcome, type CheckOutcome } from '../book/book';
import { BookBar } from '../book/BookBar';
import { BookFooter } from '../book/BookFooter';
import { StateDialog } from '../book/StateDialog';
import { dayAndMonth } from '../dates';
import { AppText } from '../design/AppText';
import { Fit, useFit } from '../design/fit';
import { Pressable } from '../design/Pressable';
import { colours, fontSizes, pageMargin, partSizes, spacing } from '../design/tokens';
import { useExamStart } from '../exam/useExamStart';
import { standingOf } from '../home/home';
import { planColours, type PartColours } from '../home/parts';
import { textIn } from '../i18n/contentText';
import { useLanguage } from '../i18n/LanguageProvider';
import { learnerAnswers } from '../newLearner/answers';
import { CalendarDrawing } from '../plan/CalendarDrawing';
import { DayLeaf } from '../plan/DayLeaf';
import { Flag } from '../plan/Flag';
import { PhaseCard } from '../plan/PhaseCard';
import { PlanPages, type PlanPage } from '../plan/PlanPages';
import { dayOfNumber, planOfToday, type PlanFacts } from '../plan/planFacts';
import {
  headOf,
  mistakesByArea,
  phaseOf,
  roadOf,
  sessionOf,
  type Head,
  type RoadMoment,
  type SessionRow,
} from '../plan/planView';
import { RoadCard } from '../plan/RoadCard';
import { SessionCard } from '../plan/SessionCard';
import { useStartStep } from '../plan/startStep';
import { StepSheet, type PlannedRow } from '../plan/StepSheet';
import { useStepText } from '../plan/stepText';
import { TestDaySheet } from '../plan/TestDaySheet';
import { weekOf } from '../plan/week';
import { WeekCard } from '../plan/WeekCard';
import { countMistakes, countSaved } from '../practice/offeredQuestions';
import { useStartPractice } from '../practice/useStartPractice';
import { useStudyPackage } from '../practice/useStudyPackage';
import { useStore } from '../store/StoreProvider';
import { useSyncRevision } from '../sync/SyncProvider';

/** The share of exams that a learner who is kortklar would pass, which the suggestion to book names (SWR-APP-171). */
const kortklarTimes = { times: 9, of: 10 };
/** The days back within which the pause names the weekday of the last study, and before them its date. */
const weekdayDays = 6;
const weekdayKeys = [
  'plan.pause.weekday0',
  'plan.pause.weekday1',
  'plan.pause.weekday2',
  'plan.pause.weekday3',
  'plan.pause.weekday4',
  'plan.pause.weekday5',
  'plan.pause.weekday6',
] as const;

/**
 * S32 Din plan (D-165 to D-168, WP-125): the learner's own way to the test,
 * which follows the learner's data and says what holds now. The page answers
 * in the order a learner asks: where do I stand, with the head and the phase,
 * what do I do today, with today's session, whose first step Börja at the
 * foot starts, what did I do this week, with Din vecka, and how far is the
 * way to the test, with the road, followed by the plan's own pages. A tap on
 * a step of the session opens it (D-170): a step to come its sheet, a new exam
 * its start (S11), a moment done what its state means, and an exam done its
 * review. A moment of the road that is not understood opens its sheet too, and
 * the day of the test beside the title its calendar (SWR-APP-256).
 */
export function PlanScreen() {
  const release = useStudyPackage();
  // A sync that brings answers from another device shows them at once (WP-026).
  const revision = useSyncRevision();
  if (release === undefined) return <Redirect href="/" />;
  return (
    <Fit>
      <Plan key={revision} release={release} />
    </Fit>
  );
}

function Plan({ release }: { release: InstalledRelease }) {
  const { t } = useTranslation();
  const { language, direction } = useLanguage();
  const router = useRouter();
  const db = useStore();
  const access = useAccess();
  const offer = useOffer();
  const explainLock = useExplainLock();
  const startPractice = useStartPractice(release.package);
  const fit = useFit();
  const packageId = release.package;
  const answers = useSyncExternalStore(learnerAnswers.subscribe, learnerAnswers.get);
  // A step taken anywhere changes the plan, so Din plan reads it again each
  // time it comes into view, in state and effects, not while rendering,
  // because the React Compiler may reuse a value computed while rendering.
  const [facts, setFacts] = useState(() => planOfToday(db, release, answers, new Date(), offer));
  // Din vecka, the number of weeks that it has stepped back, and its days.
  const [weeksBack, setWeeksBack] = useState(0);
  const [week, setWeek] = useState(() =>
    facts === undefined ? undefined : weekOf(db, packageId, facts.today, 0),
  );
  // Whether the row of the steps done today, Gjort idag, is open (D-169).
  const [doneOpen, setDoneOpen] = useState(false);
  // The questions of the pages Dina fel and Sparade frågor (SWR-APP-210).
  const [pageCounts, setPageCounts] = useState(() => ({
    mistakes: countMistakes(db, release.package, offer),
    saved: countSaved(db, release.package, offer),
  }));
  const read = useCallback(() => {
    const next = planOfToday(db, release, learnerAnswers.get(), new Date(), offer);
    setFacts(next);
    setPageCounts({
      mistakes: countMistakes(db, release.package, offer),
      saved: countSaved(db, release.package, offer),
    });
    // The steps done fold again, and Din vecka shows the last 7 days again,
    // when the page comes back into view.
    setDoneOpen(false);
    setWeeksBack(0);
    setWeek(next === undefined ? undefined : weekOf(db, release.package, next.today, 0));
  }, [db, release, offer]);
  useFocusEffect(read);
  const [moments] = useState(() => publishedMoments(db, packageId));
  const [scrolled, setScrolled] = useState(false);
  // Whether the calendar of the test date is open.
  const [picking, setPicking] = useState(false);
  // The step whose sheet is open, or going out, with the mistakes of the exam by test area (D-170).
  const [sheet, setSheet] = useState<
    { row: PlannedRow; open: boolean; mistakes: { area: string; count: number }[] } | undefined
  >(undefined);
  // The moment done whose state the dialog explains, with what its latest check showed.
  const [explained, setExplained] = useState<
    { moment: string; state: MomentState; outcome: CheckOutcome } | undefined
  >(undefined);

  // Starts a step of the plan where the app has it, as Home's Börja does (D-172).
  const examStart = useExamStart(release);
  const start = useStartStep(release, facts?.examInProgress, examStart.open);
  const words = useStepText(
    facts ?? { moments: [], latestExamDay: undefined, today: 0, free: undefined },
    release.definition.examFormat.questions,
  );

  function back() {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }

  if (facts === undefined) {
    return (
      <View style={[styles.screen, { direction }]} testID="plan">
        <BookBar kind="back" scrolled={false} onPress={back}>
          <PlanTag green={planColours(0)} />
        </BookBar>
        <View style={[styles.empty, { padding: pageMargin * fit }]}>
          <AppText variant="muted" style={styles.centred}>
            {t('plan.empty')}
          </AppText>
        </View>
      </View>
    );
  }

  const green = planColours(facts.share);
  const head = headOf(facts);
  const session = sessionOf(facts);
  const phase = phaseOf(facts);
  const suggest = facts.plan.kortklar && facts.testDay === undefined;
  const free = freeMoments(moments);
  const practiceLock = partLock(access, offer);
  const { latestExamId } = facts;
  const testAreas = release.definition.testAreas;
  const areaName = (id: string) => {
    const area = testAreas.find((candidate) => candidate.id === id);
    return area === undefined ? id : textIn(area.name, language).text;
  };
  const explainedMoment =
    explained === undefined ? undefined : moments.find((moment) => moment.id === explained.moment);
  const road = roadOf(facts);
  const pages = pagesOf();
  const now = session.rows.find((row): row is PlannedRow => row.kind === 'planned' && row.first);
  const startLabel = session.startLocked
    ? 'lock.open'
    : session.finished
      ? 'plan.oneMore'
      : facts.examInProgress === undefined
        ? 'home.start'
        : 'exam.continue';

  /** The note under a step that comes after the step of now, which the learner may still choose (D-170). */
  function noteOf(row: PlannedRow): string | undefined {
    if (now === undefined || row.first) return undefined;
    return t('plan.sheet.later', { now: words.planned(now.step, now.minutes).name });
  }

  /** Steps Din vecka 7 days back, or forward (SWR-APP-200). */
  function stepWeek(weeks: 1 | -1) {
    if (facts === undefined) return;
    const back = Math.max(0, weeksBack + weeks);
    setWeeksBack(back);
    setWeek(weekOf(db, packageId, facts.today, back));
  }

  /** Opens a step of today's session on a tap (D-170), or says why it is locked (SWR-APP-262). */
  function openRow(row: SessionRow) {
    if (row.kind === 'planned') {
      const { step } = row;
      if (row.locked || (step.kind === 'exam' && facts?.examInProgress === undefined)) {
        // Every new exam has the same start (SWR-APP-246).
        start(step, noteOf(row));
        return;
      }
      const areaOf = new Map<string, string>();
      if (step.kind === 'mistakes') {
        for (const id of step.questions) {
          const area = storedQuestion(db, packageId, id)?.testArea;
          if (area !== undefined) areaOf.set(id, area);
        }
      }
      const mistakes =
        step.kind === 'mistakes'
          ? mistakesByArea(
              step.questions,
              areaOf,
              testAreas.map((area) => area.id),
            )
          : [];
      setSheet({ row, open: true, mistakes });
      return;
    }
    const { done } = row;
    if (done.kind === 'check') {
      setExplained({
        moment: done.moment,
        state: done.state,
        outcome: checkOutcome(
          latestChecks(db, packageId).get(done.moment),
          lessonOf(db, packageId, done.moment)?.check ?? [],
        ),
      });
      return;
    }
    router.push({ pathname: '/exam/review', params: { id: done.id } });
  }

  /** Opens the sheet of a moment of the road that is not understood (SWR-APP-206), or says why it is locked. */
  function openRoadMoment(moment: RoadMoment) {
    if (moment.locked) {
      start(moment.step);
      return;
    }
    const first = session.start?.kind === 'moment' && session.start.moment === moment.step.moment;
    setSheet({
      row: { kind: 'planned', step: moment.step, minutes: moment.minutes, first, locked: false },
      open: true,
      mistakes: [],
    });
  }

  /** The plan's own pages, each with what it holds (SWR-APP-210). */
  function pagesOf(): PlanPage[] {
    if (facts === undefined) return [];
    const standing = standingOf(
      facts.plan.answered,
      () => facts.plan.likely,
      release.definition.examFormat,
      offer === 'free tier',
    );
    const progressLine =
      standing.kind === 'score'
        ? t('plan.tiles.score', { expected: standing.expected, scored: standing.scored })
        : standing.kind === 'first'
          ? t(standing.answered === 0 ? 'plan.tiles.first' : 'plan.tiles.firstLeft', {
              count: standing.left,
            })
          : t('plan.tiles.noScore');
    const questions = (count: number) =>
      count === 0 ? t('plan.tiles.none') : t('practice.questionCount', { count });
    const practise = (kind: 'mistakes' | 'saved', count: number) =>
      count === 0
        ? undefined
        : () => {
            if (practiceLock === 'open') startPractice({ kind });
            else explainLock({ what: 'practice', target: { pathname: '/practice' } });
          };
    return [
      {
        name: t('plan.tiles.moments'),
        line: t('plan.tiles.momentsLine', {
          moments: facts.moments.length,
          count: new Set(facts.moments.map((moment) => moment.testArea)).size,
        }),
        onPress: () => {
          router.push('/book');
        },
        testID: 'plan-page-moments',
      },
      {
        name: t('plan.tiles.progress'),
        line: progressLine,
        onPress: () => {
          if (progressLock(access) === 'open') router.push('/progress');
          else explainLock({ what: 'progress', target: { pathname: '/progress' } });
        },
        testID: 'plan-page-progress',
      },
      {
        name: t('plan.tiles.mistakes'),
        line: questions(pageCounts.mistakes),
        wrong: pageCounts.mistakes > 0,
        onPress: practise('mistakes', pageCounts.mistakes),
        testID: 'plan-page-mistakes',
      },
      {
        name: t('plan.tiles.saved'),
        line: questions(pageCounts.saved),
        onPress: practise('saved', pageCounts.saved),
        testID: 'plan-page-saved',
      },
    ];
  }

  /** Opens a moment's lesson or check, from the dialog of its state. */
  function openMoment(moment: string, pathname: '/book/lesson' | '/book/check') {
    const target = { pathname, params: { moment } };
    if (momentLock(access, free.has(moment)) === 'open') router.push(target);
    else explainLock({ what: 'moment', target });
  }

  return (
    <View style={[styles.screen, { direction }]} testID="plan">
      <BookBar kind="back" scrolled={scrolled} onPress={back}>
        <PlanTag green={green} />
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
        <PlanHead
          head={head}
          facts={facts}
          green={green}
          onTestDay={() => {
            setPicking(true);
          }}
        />
        {suggest ? (
          <BookSuggestion
            green={green}
            onPress={() => {
              setPicking(true);
            }}
          />
        ) : null}
        <PhaseCard index={phase.index} share={phase.share} green={green} />
        <SessionCard
          session={session}
          facts={facts}
          examQuestions={release.definition.examFormat.questions}
          doneOpen={doneOpen}
          onToggleDone={() => {
            setDoneOpen((open) => !open);
          }}
          onOpen={openRow}
        />
        {week === undefined ? null : (
          <WeekCard
            week={week}
            goal={facts.testDay === facts.today ? undefined : facts.plan.goal.minutes}
            today={facts.today}
            goalColour={green.ink}
            onStep={stepWeek}
          />
        )}
        {road === undefined ? null : (
          <RoadCard
            road={road}
            facts={facts}
            green={green}
            examQuestions={release.definition.examFormat.questions}
            areaName={areaName}
            onOpen={openRoadMoment}
          />
        )}
        <PlanPages pages={pages} />
      </ScrollView>
      <BookFooter
        label={t(startLabel)}
        disabled={session.start === undefined}
        onPress={() => {
          if (session.start !== undefined) start(session.start);
        }}
        testID="plan-start"
      />
      <TestDaySheet
        open={picking}
        onClose={() => {
          setPicking(false);
        }}
        onChange={read}
      />
      {examStart.sheet}
      <StepSheet
        row={sheet?.row}
        open={sheet?.open ?? false}
        facts={facts}
        examQuestions={release.definition.examFormat.questions}
        areaName={areaName}
        mistakes={sheet?.mistakes ?? []}
        note={sheet === undefined ? undefined : noteOf(sheet.row)}
        onStart={() => {
          if (sheet === undefined) return;
          // The sheet goes at once, as the next screen comes in.
          setSheet(undefined);
          start(sheet.row.step);
        }}
        onQuestions={
          sheet?.row.step.kind !== 'mistakes' || latestExamId === undefined
            ? undefined
            : () => {
                const step = sheet.row.step;
                if (step.kind !== 'mistakes') return;
                setSheet(undefined);
                router.push({
                  pathname: '/exam/review',
                  params: { id: latestExamId, only: step.questions.join(',') },
                });
              }
        }
        onClose={() => {
          setSheet((shown) => shown && { ...shown, open: false });
        }}
      />
      {explained === undefined || explainedMoment === undefined ? null : (
        <StateDialog
          state={explained.state}
          name={explainedMoment.name}
          outcome={explained.outcome}
          onClosed={() => {
            setExplained(undefined);
          }}
          onLesson={() => {
            setExplained(undefined);
            openMoment(explained.moment, '/book/lesson');
          }}
          onCheck={() => {
            setExplained(undefined);
            openMoment(explained.moment, '/book/check');
          }}
        />
      )}
    </View>
  );
}

/**
 * The head (SWR-APP-194): the title on one line, the line of facts under it,
 * and Paus when the plan is paused. Until the test day, the day of a planned
 * test stands beside them on the leaf of a calendar, which opens the calendar
 * of the test date (SWR-APP-256).
 */
function PlanHead({
  head,
  facts,
  green,
  onTestDay,
}: {
  head: Head;
  facts: PlanFacts;
  green: PartColours;
  onTestDay: () => void;
}) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const fit = useFit();
  const date = (day: number) => dayAndMonth(dayOfNumber(day), language);
  const since = head.kortklarSince === undefined ? undefined : date(head.kortklarSince);
  const title = (() => {
    switch (head.title) {
      case 'test day':
        return t('plan.title.testDay');
      case 'kortklar':
        return t('plan.title.kortklar');
      case 'date':
        return t('plan.title.date', { date: date(facts.testDay ?? facts.today) });
      case 'none':
        return t('plan.title.none');
    }
  })();
  const line = (() => {
    switch (head.title) {
      case 'test day':
        return since === undefined ? undefined : t('plan.line.sinceTestDay', { date: since });
      case 'kortklar':
        if (since === undefined) return undefined;
        return head.daysLeft === undefined
          ? t('plan.line.sinceNoDate', { date: since })
          : t('plan.line.sinceDays', { date: since, count: head.daysLeft });
      case 'date':
        return t('plan.line.days', { count: head.daysLeft ?? 0 });
      case 'none':
        return t('plan.line.none');
    }
  })();
  const pause = head.pause;
  const last =
    pause === undefined
      ? undefined
      : pause.daysAgo <= weekdayDays
        ? t(
            weekdayKeys[new Date(pause.lastStudyDay * 86_400_000).getUTCDay()] ??
              'plan.pause.weekday0',
          )
        : t('plan.pause.date', { date: date(pause.lastStudyDay) });
  const testDay =
    facts.testDay !== undefined && facts.testDay > facts.today
      ? dayOfNumber(facts.testDay)
      : undefined;
  return (
    <View testID="plan-head">
      <View style={[styles.head, { gap: 12 * fit }]}>
        <View style={styles.headTexts}>
          <AppText
            accessibilityRole="header"
            style={styles.title}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.6}
            testID="plan-title"
          >
            {title}
          </AppText>
          {line === undefined ? null : (
            <AppText style={[styles.line, { marginTop: 4 * fit }]} testID="plan-line">
              {line}
            </AppText>
          )}
        </View>
        {testDay === undefined ? null : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${t('newLearner.testLabel')}, ${dayAndMonth(testDay, language)}`}
            accessibilityHint={t('calendar.open')}
            onPress={onTestDay}
            style={({ pressed }) => [
              styles.leaf,
              {
                width: 52 * fit,
                height: 52 * fit,
                marginTop: 2 * fit,
                borderRadius: 14 * fit,
              },
              pressed && styles.leafPressed,
            ]}
            testID="plan-test-day"
          >
            <DayLeaf day={testDay} size={52 * fit} colours={green} />
          </Pressable>
        )}
      </View>
      {pause === undefined || last === undefined ? null : (
        <View style={[styles.pause, { gap: 10 * fit, marginTop: 10 * fit }]} testID="plan-pause">
          <Flag meaning="quiet" text={t('plan.pause.name')} large />
          <AppText style={[styles.pauseText, { paddingTop: 3 * fit }]}>
            {`${last}\n${t('plan.pause.session', { minutes: pause.minutes })}`}
          </AppText>
        </View>
      )}
    </View>
  );
}

/** The tag of Din plan beside the back button, in the plan's green, as on every page of a part. */
function PlanTag({ green }: { green: PartColours }) {
  const { t } = useTranslation();
  const fit = useFit();
  return (
    <View
      style={[
        styles.tag,
        {
          backgroundColor: green.pill,
          height: 28 * fit,
          borderRadius: 14 * fit,
          paddingHorizontal: 12 * fit,
        },
      ]}
      testID="part-tag"
    >
      <AppText style={[styles.tagText, { color: green.ink }]}>{t('home.parts.plan')}</AppText>
    </View>
  );
}

/**
 * The suggestion to book the test (SWR-APP-196), for a learner without a test
 * date who is kortklar: a white card with the plan's calendar, which names no
 * day of its own and opens the calendar of the test date.
 */
function BookSuggestion({ green, onPress }: { green: PartColours; onPress: () => void }) {
  const { t } = useTranslation();
  const fit = useFit();
  return (
    <View
      style={[
        styles.card,
        styles.suggest,
        {
          marginTop: 16 * fit,
          borderRadius: 24 * fit,
          gap: 14 * fit,
          paddingTop: 14 * fit,
          paddingHorizontal: 16 * fit,
          paddingBottom: 16 * fit,
        },
      ]}
      testID="plan-book"
    >
      <View style={[styles.art, { width: 44 * fit, height: 44 * fit, borderRadius: 12 * fit }]}>
        <CalendarDrawing size={44 * fit} colours={green} />
      </View>
      <View style={styles.suggestTexts}>
        <AppText style={styles.suggestTitle}>{t('plan.book.title')}</AppText>
        <AppText style={[styles.suggestText, { marginTop: 2 * fit }]}>
          {t('plan.book.text', kortklarTimes)}
        </AppText>
        <Pressable
          accessibilityRole="button"
          onPress={onPress}
          style={({ pressed }) => [
            styles.outline,
            {
              minHeight: 44 * fit,
              marginTop: 10 * fit,
              paddingHorizontal: 16 * fit,
              borderRadius: 12 * fit,
            },
            pressed && styles.pressed,
          ]}
          testID="plan-book-date"
        >
          <AppText style={styles.outlineText}>{t('plan.book.button')}</AppText>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colours.background,
  },
  empty: {
    flex: 1,
    justifyContent: 'center',
  },
  centred: {
    textAlign: 'center',
  },
  tag: {
    justifyContent: 'center',
  },
  tagText: {
    fontSize: fontSizes.small,
    fontWeight: '600',
  },
  title: {
    fontSize: partSizes.page,
    fontWeight: '600',
    color: colours.text,
  },
  line: {
    fontSize: fontSizes.body,
    color: colours.mutedText,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  headTexts: {
    flex: 1,
    minWidth: 0,
  },
  leaf: {
    boxShadow: '0 1px 2px rgba(30, 42, 59, 0.08), 0 4px 12px rgba(30, 42, 59, 0.1)',
  },
  leafPressed: {
    opacity: 0.8,
  },
  pause: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  pauseText: {
    flex: 1,
    fontSize: partSizes.moment,
    color: colours.text,
  },
  card: {
    backgroundColor: colours.surface,
    boxShadow: '0 1px 2px rgba(30, 42, 59, 0.05), 0 8px 22px rgba(30, 42, 59, 0.07)',
  },
  suggest: {
    flexDirection: 'row',
  },
  art: {
    overflow: 'hidden',
  },
  suggestTexts: {
    flex: 1,
  },
  suggestTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: colours.text,
  },
  suggestText: {
    fontSize: partSizes.moment,
    color: colours.text,
  },
  outline: {
    alignSelf: 'flex-start',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: colours.accent,
  },
  pressed: {
    backgroundColor: colours.pressed,
  },
  outlineText: {
    fontSize: partSizes.moment,
    fontWeight: '600',
    color: colours.accent,
  },
});
