import { unevenRules } from '@teoriproffs/core';
import {
  latestChecks,
  lessonOf,
  momentsWithLessons,
  publishedMoments,
  type InstalledRelease,
} from '@teoriproffs/local-store';
import { useFocusEffect, useIsFocused, useNavigation, useRouter } from 'expo-router';
import Settings from 'lucide-react-native/icons/settings';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentType,
} from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, useWindowDimensions, View, type LayoutRectangle } from 'react-native';
import Animated, {
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AccessNotice } from '../access/AccessGate';
import { FreeVersionPrompt } from '../access/FreeVersionPrompt';
import { useExplainLock } from '../access/LockProvider';
import { partLock, progressLock, type Lock } from '../access/locks';
import type { Offer } from '../access/offer';
import { useAccess, useOffer } from '../access/useAccess';
import { bookOf, checkMinutes, readingMinutes } from '../book/book';
import { AppText } from '../design/AppText';
import { Button } from '../design/Button';
import { Fit, useFit } from '../design/fit';
import { LinkRow } from '../design/LinkRow';
import { Screen } from '../design/Screen';
import { colours, pageMargin, radius, spacing } from '../design/tokens';
import { examOfferOf } from '../exam/examOffer';
import { examsOf } from '../exam/exams';
import { useExamStart } from '../exam/useExamStart';
import { FirstResult } from '../home/FirstResult';
import { Gone } from '../home/Gone';
import {
  likelyScoreFrom,
  nextStepOf,
  planShare,
  ringShare,
  testDayOf,
  toReadAgain,
  type NextStep as Step,
} from '../home/home';
import { leastHeadHeight } from '../home/headField';
import {
  enterHome,
  homeGone,
  homeOpens,
  pageStaysUnder,
  openInPlace,
  sheetGone,
  showHome,
  wordsGone,
  type GrownPage,
} from '../home/homeFrame';
import { footSheet } from '../home/HomeFoot';
import { HomeHead, type HomeHeadOnScreen } from '../home/HomeHead';
import { NextStep } from '../home/NextStep';
import { doorTarget, parts, planColours, type Part } from '../home/parts';
import { PartRows, type PartRow } from '../home/PartRows';
import { PlanCard } from '../home/PlanCard';
import { usePlanNext, usePlanToday } from '../home/planNext';
import { readStudied, standingFrom } from '../home/standing';
import { textIn } from '../i18n/contentText';
import { useLanguage } from '../i18n/LanguageProvider';
import { useLaunched } from '../launch/LaunchCover';
import { learnerAnswers, type LearnerAnswers } from '../newLearner/answers';
import { keepFirstResultSeen, readKeptPlan } from '../plan/keptPlan';
import { planOfToday } from '../plan/planFacts';
import { sessionOf } from '../plan/planView';
import { useStartStep } from '../plan/startStep';
import { useStudyPackage } from '../practice/useStudyPackage';
import { LastDaysPrompt } from '../purchase/LastDaysPrompt';
import { readSignFacts, signStanding } from '../signs/signFacts';
import { useStore } from '../store/StoreProvider';
import { useSyncRevision } from '../sync/SyncProvider';
import { UpdateNotice } from '../updates/UpdateNotice';

/**
 * The tag beside the gear that says what a tester has changed (C67,
 * SWR-APP-346), which only a development build has: Metro drops a require in a
 * __DEV__ branch from a production build.
 */
let TestTag: ComponentType | undefined;
if (__DEV__) {
  /* eslint-disable @typescript-eslint/no-require-imports -- an import would put the tag into every build */
  const { TestTag: Tag } = require('../tester/TestTag') as typeof import('../tester/TestTag');
  TestTag = Tag;
  /* eslint-enable @typescript-eslint/no-require-imports */
}

/**
 * Home (S01) as a hub (D-148, D-157, D-163): the head in the wave's blue with
 * where the learner stands (C36), Din plan as a wide card and a row for each
 * of the other parts in one white card (C37), and the plan's next step over
 * Börja in a white sheet at the foot (C38), over which the doors pass. A door
 * whose part has no page yet opens S42 (D-161).
 */
export function StartScreen() {
  const { t } = useTranslation();
  const release = useStudyPackage();
  // A sync that brings answers from another device shows them at once
  // (WP-026), and so does an exam whose time ran out in the background (D-188).
  const revision = useSyncRevision();

  if (release === undefined) {
    return (
      <Screen>
        <View style={styles.empty}>
          <AppText variant="muted" style={styles.centred}>
            {t('start.noContent')}
          </AppText>
        </View>
        <LinkRow href="/settings" icon={Settings} label={t('start.settings')} testID="settings" />
      </Screen>
    );
  }
  return (
    <Fit>
      <Hub key={revision} release={release} />
    </Fit>
  );
}

/** What Home reads from the device, again each time it comes into view. */
function readFacts(
  db: ReturnType<typeof useStore>,
  release: InstalledRelease,
  answers: LearnerAnswers,
  offer: Offer,
) {
  const packageId = release.package;
  const studied = readStudied(db, release);
  const { questions, events } = studied;
  const checks = latestChecks(db, packageId);
  // The plan of today, whose step of now Börja starts, as Din plan's does (D-172).
  const plan = planOfToday(db, release, answers, new Date(Date.now()), offer);
  const standing = standingFrom(studied, offer === 'free tier');
  // The first result comes once, from the 20th answer (SWR-APP-182).
  const firstDue =
    standing.kind === 'score' && plan !== undefined && !readKeptPlan(answers.account).firstResult;
  return {
    started: events.length > 0 || checks.size > 0,
    checks,
    plan,
    standing,
    firstResult: firstDue ? { uneven: unevenRules(questions, events) } : undefined,
    // The road signs that the learner may study, for the door of Vägmärken (SWR-APP-284).
    signs: signStanding(readSignFacts(db, release, offer)),
    // The latest exam, whose outcome Prov's door says (SWR-APP-251).
    latestExam: examsOf(db, packageId, examOfferOf(release, offer).free)[0],
  };
}

function Hub({ release }: { release: InstalledRelease }) {
  const { t } = useTranslation();
  const { direction, language } = useLanguage();
  const router = useRouter();
  const navigation = useNavigation();
  const db = useStore();
  const access = useAccess();
  const explainLock = useExplainLock();
  // The whole package with access, its free tier without access (SWR-APP-096), or nothing.
  const offer = useOffer();
  const fit = useFit();
  const insets = useSafeAreaInsets();
  // How far Home has scrolled, which shrinks the head into a bar (C36), and
  // the head's height at rest, which the doors begin under.
  const scroll = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((event) => {
    scroll.set(event.contentOffset.y);
  });
  const [headHeight, setHeadHeight] = useState(insets.top + leastHeadHeight * fit);
  // The foot's height, so that Home scrolls its last door to 16 dp over the foot (C38).
  const [footHeight, setFootHeight] = useState(0);
  const packageId = release.package;
  const answers = useSyncExternalStore(learnerAnswers.subscribe, learnerAnswers.get);

  const [moments] = useState(() => publishedMoments(db, packageId));
  const [withLessons] = useState(() => momentsWithLessons(db, packageId));
  // What went out for another page comes in as Home comes into view, before it reads its figures.
  const leaving = useRef(false);
  useFocusEffect(
    useCallback(() => {
      leaving.current = false;
      enterHome();
    }, []),
  );

  // A session, an exam or a check changes where the learner stands, so Home
  // reads it again each time it comes into view, in state and effects, not
  // while rendering, because the React Compiler may reuse a value computed
  // while rendering.
  const [facts, setFacts] = useState(() => readFacts(db, release, answers, offer));
  useFocusEffect(
    useCallback(() => {
      setFacts(readFacts(db, release, answers, offer));
    }, [db, release, answers, offer]),
  );

  // Framsteg and the settings grow out of the head and go back into it, so Home
  // tells how it stands, and its own words and drawings go out and come in (C57).
  const { width } = useWindowDimensions();
  const reduceMotion = useReducedMotion();
  const head = useRef<HomeHeadOnScreen>(null);
  const cards = useRef<{ plan?: LayoutRectangle; doors?: LayoutRectangle }>({});
  const button = useRef<LayoutRectangle>(undefined);
  useEffect(() =>
    showHome({
      frame: () => {
        const stands = head.current?.frame();
        if (stands === undefined) return undefined;
        const { plan, doors } = cards.current;
        const top = headHeight - scroll.get();
        return {
          ...stands,
          width,
          cards: [plan, doors]
            .filter((card) => card !== undefined)
            .map((card) => ({ top: top + card.y, height: card.height })),
          foot: {
            height: footHeight,
            button:
              button.current === undefined || offer === 'nothing'
                ? undefined
                : { top: button.current.y, height: button.current.height },
          },
        };
      },
      refresh: () => {
        setFacts(readFacts(db, release, answers, offer));
      },
    }),
  );
  const sheetStyle = useAnimatedStyle(() => ({
    opacity: 1 - sheetGone(homeGone.get(), homeOpens.get()),
  }));
  const stepStyle = useAnimatedStyle(() => ({ opacity: 1 - wordsGone(homeGone.get()) }));
  // Framsteg has the same notice at the foot, and the settings have none.
  const noticeStyle = useAnimatedStyle(() => ({
    opacity: homeOpens.get() === 'settings' ? 1 - wordsGone(homeGone.get()) : 1,
  }));

  /** Opens a page that grows out of the head (C57), or as any other with reduced motion. */
  function openFromHead(page: GrownPage) {
    const pathname = `/${page}` as const;
    if (reduceMotion) router.push(pathname);
    else if (!leaving.current) {
      // A second tap while Home goes out opens nothing more.
      leaving.current = true;
      const grown = { pathname, params: { from: 'home' } } as const;
      if (pageStaysUnder) router.push(grown);
      else {
        openInPlace(
          page,
          () => {
            router.prefetch(grown);
          },
          () => {
            if (navigation.isFocused()) router.push(grown);
          },
        );
      }
    }
  }

  const book = bookOf({
    testAreas: release.definition.testAreas,
    moments,
    withLessons,
    checks: facts.checks,
    access,
  });
  const share = planShare(book);
  const ring = ringShare(facts.standing);
  // The plan's green deepens with how far the plan has come and how ready the learner is (home.js).
  const green = planColours((share + ring) / 2);
  const next = nextStepOf({ level: answers.level, started: facts.started, book });
  // The step of now of today's session, its reason and today's minutes (D-172).
  const session = facts.plan === undefined ? undefined : sessionOf(facts.plan);
  const planNext = usePlanNext(release, facts.plan, session, facts.started);
  const planToday = usePlanToday(session);
  // Every exam has the same start, over the page where it begins (SWR-APP-246).
  const examStart = useExamStart(release);
  const startStep = useStartStep(release, facts.plan?.examInProgress, examStart.open);
  // Här står du shows while Home is in view, until the learner closes it (C44).
  const launched = useLaunched();
  const focused = useIsFocused();
  const [firstClosed, setFirstClosed] = useState(false);
  const examFormat = examOfferOf(release, offer).format;

  /** Opens a part, or says in a popup why it is locked (SWR-APP-262). */
  function openPart(part: Part) {
    if (locks[part] === 'open') router.push(doorTarget(part));
    else if (part === 'signs' || part === 'practice' || part === 'exam') {
      explainLock({ what: part, target: { pathname: `/${part}` } });
    }
  }

  const locks: Readonly<Record<Part, Lock>> = {
    plan: 'open',
    book: access === 'checking' ? 'hidden' : 'open',
    signs: partLock(access, offer),
    practice: partLock(access, offer),
    exam: partLock(access, offer),
    sim: 'open',
    drive: 'open',
  };

  function lineOf(part: Part): string {
    switch (part) {
      case 'plan': {
        const understood = book.chapters.reduce((sum, chapter) => sum + chapter.understood, 0);
        return understood === 0
          ? t('home.doors.planStart', { count: book.momentCount })
          : t('home.doors.planProgress', { understood, count: book.momentCount });
      }
      case 'book': {
        // The moments to read again follow in their flag (flagOf).
        const understood = book.chapters.reduce((sum, chapter) => sum + chapter.understood, 0);
        if (understood > 0) return t('home.doors.bookUnderstood', { count: understood });
        return toReadAgain(book) === 0 ? t('book.heading') : '';
      }
      case 'practice': {
        // Övning names the test area where the learner is weakest now (D-163).
        const weakest = facts.standing.kind === 'score' ? facts.standing.weakest : undefined;
        const area = release.definition.testAreas.find(({ id }) => id === weakest);
        return area === undefined
          ? t('home.doors.practiceStart')
          : t('home.doors.practiceWeakest', { area: textIn(area.name, language).text });
      }
      case 'exam':
        // After an exam its outcome follows (outcomeOf).
        return facts.latestExam === undefined
          ? t('home.doors.exam', {
              questions: examFormat.questions,
              minutes: examFormat.timeLimitMinutes,
            })
          : t('home.doors.examLatest', { outcome: '' });
      case 'sim':
        return t('home.doors.sim');
      case 'signs': {
        // The signs to practise again follow in their flag (flagOf).
        const { known, started, missed, total } = facts.signs;
        if (known === 0) {
          if (started > 0) return t('home.doors.signsStarted', { count: started });
          return missed > 0 ? '' : t('home.doors.signs');
        }
        return missed > 0
          ? t('home.doors.signsKnown', { known, total })
          : t('home.doors.signsProgress', { known, count: total });
      }
      case 'drive':
        return t('home.doors.drive');
    }
  }

  // Without a plan, such as in the preview of the drafts, Home keeps the step of the book.
  const step: StepView =
    planNext === undefined
      ? stepView(next)
      : {
          label: planNext.label,
          title: planNext.title,
          meta: planNext.meta,
          locked: planNext.locked,
          why: planNext.why,
          bring: planNext.bring,
          start: () => {
            startStep(planNext.step);
          },
        };
  function stepView(step: Step): StepView {
    switch (step.kind) {
      case 'lesson': {
        const { moment } = step.moment;
        const lesson = lessonOf(db, packageId, moment.id);
        const questions = lesson?.check.length ?? 0;
        return {
          title: textIn(moment.name, language).text,
          ...(lesson === undefined
            ? {}
            : {
                meta: t('home.next.lessonMeta', {
                  count: questions,
                  minutes: readingMinutes(lesson) + checkMinutes(questions),
                }),
              }),
          why: t(`home.next.${step.reason}`),
          start: () => {
            router.push({ pathname: '/book/lesson', params: { moment: moment.id } });
          },
        };
      }
      case 'practice':
        return {
          title: t('home.next.practiceTitle'),
          why: t(
            step.reason === 'level'
              ? 'home.next.practiceLevel'
              : step.reason === 'more'
                ? 'home.next.practiceMore'
                : 'home.next.practiceAll',
          ),
          start: () => {
            router.push({ pathname: '/practice/session', params: { scope: 'all' } });
          },
        };
      case 'exam':
        return {
          title: t('home.next.examTitle'),
          meta: t('home.next.examMeta', {
            count: examFormat.questions,
            minutes: examFormat.timeLimitMinutes,
          }),
          why: t('home.next.exam'),
          start: () => {
            examStart.open();
          },
        };
    }
  }

  // The foot of Framsteg round the button, which stands still (footRoom).
  const underButton = {
    top: -spacing.s * fit,
    left: -pageMargin * fit,
    right: -pageMargin * fit,
    bottom: -(insets.bottom + spacing.m * fit),
  };

  const progress = progressLock(access);
  const shown = parts.filter((part) => locks[part] !== 'hidden');
  /**
   * The flag after the line of a door (C42): the moments to read again on
   * Teorikunskap's (D-173), and the signs to practise again on Vägmärken's
   * (D-196).
   */
  function flagOf(part: Part): PartRow['flag'] {
    if (part === 'signs' && facts.signs.missed > 0) {
      return { meaning: 'wrong', text: t('home.doors.signsAgain', { count: facts.signs.missed }) };
    }
    const again = part === 'book' ? toReadAgain(book) : 0;
    return again === 0
      ? undefined
      : { meaning: 'gap', text: t('home.doors.bookReadAgain', { count: again }) };
  }
  /** The word that ends the line of Prov's door once the learner has taken an exam (SWR-APP-251). */
  function outcomeOf(part: Part): PartRow['outcome'] {
    if (part !== 'exam' || facts.latestExam === undefined) return undefined;
    return facts.latestExam.passed
      ? { meaning: 'good', word: t('home.doors.examPassed') }
      : { meaning: 'gap', word: t('home.doors.examFailed') };
  }
  function labelOf(part: Part, name: string, line: string, flag?: string): string {
    return locks[part] === 'locked'
      ? t('access.lockedWholeWay', { name })
      : [name, line, flag].filter((words) => words !== undefined && words !== '').join(', ');
  }
  const rows = shown.flatMap((part): PartRow[] => {
    if (part === 'plan') return [];
    const name = t(`home.parts.${part}`);
    const line = lineOf(part);
    const flag = flagOf(part);
    const outcome = outcomeOf(part);
    return [
      {
        part,
        name,
        line,
        outcome,
        flag,
        locked: locks[part] === 'locked',
        label: labelOf(part, name, `${line}${outcome?.word ?? ''}`, flag?.text),
        onPress: () => {
          openPart(part);
        },
      },
    ];
  });

  return (
    <View style={[styles.hub, { direction }]} testID="home">
      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        contentContainerStyle={{ paddingTop: headHeight, paddingBottom: footHeight + 16 * fit }}
        scrollIndicatorInsets={{ top: headHeight, bottom: footHeight }}
        testID="home-scroll"
      >
        <View style={{ paddingHorizontal: pageMargin * fit, gap: 12 * fit }}>
          <UpdateNotice over={<Gone colour={colours.background} style={styles.overNotice} />} />
          {shown.includes('plan') ? (
            <View
              onLayout={(event) => {
                cards.current.plan = event.nativeEvent.layout;
              }}
            >
              <PlanCard
                name={t('home.parts.plan')}
                line={planToday?.line ?? lineOf('plan')}
                today={planToday?.today}
                share={share}
                green={green}
                locked={locks.plan === 'locked'}
                label={labelOf('plan', t('home.parts.plan'), planToday?.line ?? lineOf('plan'))}
                onPress={() => {
                  openPart('plan');
                }}
              />
            </View>
          ) : null}
          <View
            onLayout={(event) => {
              cards.current.doors = event.nativeEvent.layout;
            }}
          >
            <PartRows rows={rows} />
          </View>
        </View>
      </Animated.ScrollView>
      {/* The head lies over the top of Home and shrinks into a bar as the doors pass under it. */}
      <HomeHead
        ref={head}
        name={answers.name}
        picture={answers.picture}
        test={answers.test}
        testDay={testDayOf(answers.test)}
        standing={facts.standing}
        ring={ring}
        scroll={scroll}
        onHeight={setHeadHeight}
        openHint={
          progress === 'open'
            ? t('home.openProgress')
            : t('access.lockedAccount', { name: t('start.progress') })
        }
        onOpen={() => {
          if (progress === 'open') openFromHead('progress');
          else explainLock({ what: 'progress', target: { pathname: '/progress' } });
        }}
        onSettings={() => {
          openFromHead('settings');
        }}
        tag={TestTag === undefined ? undefined : <TestTag />}
      />
      {facts.firstResult !== undefined &&
      facts.standing.kind === 'score' &&
      facts.plan !== undefined ? (
        <FirstResult
          open={launched && focused && !firstClosed}
          onClose={() => {
            keepFirstResultSeen(answers.account);
            setFirstClosed(true);
          }}
          answers={likelyScoreFrom}
          score={facts.standing}
          areas={facts.plan.plan.likely.areas.map((area) => {
            const named = release.definition.testAreas.find(({ id }) => id === area.testArea);
            return {
              id: area.testArea,
              name: named === undefined ? area.testArea : textIn(named.name, language).text,
              share: area.expectedShare,
            };
          })}
          uneven={facts.firstResult.uneven}
          goal={facts.plan.plan.goal.minutes}
        />
      ) : null}
      <FreeVersionPrompt release={release} open={launched && focused && offer === 'free tier'} />
      <LastDaysPrompt release={release} open={launched && focused} />
      {examStart.sheet}
      {/* The foot: a white sheet on the bottom edge, over which the doors pass (C38). */}
      <View
        style={[
          styles.foot,
          {
            paddingTop: 18 * fit,
            paddingHorizontal: pageMargin * fit,
            paddingBottom: insets.bottom + spacing.m * fit,
          },
        ]}
        onLayout={(event) => {
          setFootHeight(event.nativeEvent.layout.height);
        }}
        testID="action-bar"
      >
        <Animated.View style={[footSheet(fit), sheetStyle]} />
        {offer === 'nothing' ? (
          <View>
            <Gone sheet colour={colours.background} style={underButton} />
            <Animated.View style={noticeStyle}>
              <AccessNotice access={access} />
            </Animated.View>
          </View>
        ) : (
          // The next step and Börja stand at the foot, with Börja at the bottom (D-162).
          <>
            <Animated.View style={stepStyle}>
              <NextStep
                label={step.label}
                title={step.title}
                meta={step.meta}
                locked={step.locked}
                why={step.why}
                ink={green.ink}
                bring={step.bring}
              />
            </Animated.View>
            <View
              style={{ marginTop: 14 * fit }}
              onLayout={(event) => {
                button.current = event.nativeEvent.layout;
              }}
            >
              <Gone sheet colour={colours.background} style={underButton} />
              <Button
                label={t(
                  step.locked === true
                    ? 'lock.open'
                    : facts.plan?.examInProgress === undefined
                      ? 'home.start'
                      : 'exam.continue',
                )}
                onPress={step.start}
                testID="start"
              />
              <Gone colour={colours.accent} style={{ borderRadius: radius * fit }} />
            </View>
          </>
        )}
      </View>
    </View>
  );
}

/** The next step in the foot of Home, with the function that Börja calls. */
interface StepView {
  label?: string;
  title: string;
  meta?: string;
  /** Whether the step comes with Hela vägen, so that the button says why (SWR-APP-262). */
  locked?: boolean;
  why: string;
  bring?: string | undefined;
  start: () => void;
}

const styles = StyleSheet.create({
  hub: {
    flex: 1,
    backgroundColor: colours.background,
  },
  foot: {
    position: 'absolute',
    start: 0,
    end: 0,
    bottom: 0,
  },
  /** Over the line round the offer of a new version too. */
  overNotice: {
    top: -1,
    left: -1,
    right: -1,
    bottom: -1,
  },
  empty: {
    flex: 1,
    justifyContent: 'center',
  },
  centred: {
    textAlign: 'center',
  },
});
