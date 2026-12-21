import { estimateLikelyScore, examShortfalls, readinessData } from '@kortklar/core';
import {
  answerEvents,
  latestChecks,
  lessonOf,
  momentsWithLessons,
  ongoingExam,
  publishedMoments,
  publishedQuestions,
  submitExam,
  submittedExamIds,
  type InstalledRelease,
} from '@kortklar/local-store';
import { getRandomBytes } from 'expo-crypto';
import { useFocusEffect, useRouter, type Href } from 'expo-router';
import Settings from 'lucide-react-native/icons/settings';
import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedScrollHandler, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AccessNotice } from '../access/AccessGate';

import {
  progressLock,
  signInFor,
  studyLock,
  type Lock,
  type LockedFunction,
} from '../access/locks';
import { useAccess, useOffer } from '../access/useAccess';
import { bookOf, checkMinutes, readingMinutes } from '../book/book';
import { AppText } from '../design/AppText';
import { Button } from '../design/Button';
import { Fit, useFit } from '../design/fit';
import { LinkRow } from '../design/LinkRow';
import { Screen } from '../design/Screen';
import { colours, pageMargin, spacing } from '../design/tokens';
import {
  nextStepOf,
  planShare,
  ringShare,
  standingOf,
  testDayOf,
  toReadAgain,
  type NextStep as Step,
} from '../home/home';
import { HomeHead, leastHeadHeight } from '../home/HomeHead';
import { NextStep } from '../home/NextStep';
import { doorTarget, parts, planColours, type Part } from '../home/parts';
import { PartRows, type PartRow } from '../home/PartRows';
import { PlanCard } from '../home/PlanCard';
import { textIn } from '../i18n/contentText';
import { useLanguage } from '../i18n/LanguageProvider';
import { learnerAnswers } from '../newLearner/answers';
import { useStudyPackage } from '../practice/useStudyPackage';
import { useStore } from '../store/StoreProvider';
import { useSyncRevision } from '../sync/SyncProvider';
import { UpdateNotice } from '../updates/UpdateNotice';

/**
 * Home (S01) as a hub (D-148, D-157, D-163): the head in the wave's blue with
 * where the learner stands (C36), Din plan as a wide card and a row for each
 * of the other parts in one white card (C37), and the plan's next step over
 * Börja in a white sheet at the foot (C38), over which the doors pass. A door
 * whose part has no page yet opens S42 (D-161).
 */
export function StartScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const db = useStore();
  const release = useStudyPackage();
  // A sync that brings answers from another device shows them at once (WP-026).
  const revision = useSyncRevision();

  // An exam in progress when the app starts continues at once, with the
  // answers given and the time left (SWR-APP-018). One whose time ran out
  // while the app was closed is submitted with the answers given, and the
  // learner sees its result (SWR-APP-017).
  const [examAtStart] = useState(() => ongoingExam(db));
  useEffect(() => {
    if (examAtStart === undefined) return;
    const { id, endsAt } = examAtStart;
    const now = Date.now();
    if (now < endsAt) {
      router.push({ pathname: '/exam/session', params: { id } });
      return;
    }
    if (ongoingExam(db)?.id === id) submitExam(db, id, { now, randomBytes: getRandomBytes });
    router.push({ pathname: '/exam/result', params: { id } });
  }, [db, examAtStart, router]);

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
function readFacts(db: ReturnType<typeof useStore>, release: InstalledRelease) {
  const packageId = release.package;
  const questions = publishedQuestions(db, packageId);
  const events = answerEvents(db, packageId);
  const examSessionIds = submittedExamIds(db, packageId);
  const format = release.definition.examFormat;
  const request = { questions, events, examSessionIds, format, now: Date.now() };
  const { answered } = readinessData(request);
  const checks = latestChecks(db, packageId);
  return {
    answered,
    started: events.length > 0 || checks.size > 0,
    checks,
    // The likely score stands for an exam that the package can assemble (SWR-APP-174).
    standing: standingOf(
      answered,
      examShortfalls(questions, format).length === 0
        ? () => estimateLikelyScore(request)
        : undefined,
      format,
    ),
  };
}

function Hub({ release }: { release: InstalledRelease }) {
  const { t } = useTranslation();
  const { direction, language } = useLanguage();
  const router = useRouter();
  const db = useStore();
  const access = useAccess();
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
  // A session, an exam or a check changes where the learner stands, so Home
  // reads it again each time it comes into view, in state and effects, not
  // while rendering, because the React Compiler may reuse a value computed
  // while rendering.
  const [facts, setFacts] = useState(() => readFacts(db, release));
  useFocusEffect(
    useCallback(() => {
      setFacts(readFacts(db, release));
    }, [db, release]),
  );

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
  const examFormat =
    offer === 'free tier'
      ? (release.definition.freeTier?.examFormat ?? release.definition.examFormat)
      : release.definition.examFormat;

  function open(target: Href, lock: Lock) {
    if (lock === 'open') router.push(target);
    else router.push(access === 'signed out' ? signInFor(lockedTarget(target)) : '/purchase');
  }

  // Din plan's door opens S42 for every learner until its page is built, and
  // Övning keeps the lock of the practice that Din plan's door opened before (D-163).
  const locks: Readonly<Record<Part, Lock>> = {
    plan: 'open',
    book: access === 'checking' || access === 'other account' ? 'hidden' : 'open',
    signs: studyLock(access),
    practice: offer === 'nothing' ? studyLock(access) : 'open',
    exam: offer === 'nothing' ? studyLock(access) : 'open',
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
        const understood = book.chapters.reduce((sum, chapter) => sum + chapter.understood, 0);
        const again = toReadAgain(book);
        if (understood === 0 && again === 0) return t('book.heading');
        if (again === 0) return t('home.doors.bookUnderstood', { count: understood });
        return understood === 0
          ? t('home.doors.bookAgainOnly', { count: again })
          : t('home.doors.bookAgain', { understood, count: again });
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
        return t('home.doors.exam', {
          questions: examFormat.questions,
          minutes: examFormat.timeLimitMinutes,
        });
      case 'sim':
        return t('home.doors.sim');
      case 'signs':
        return t('home.doors.signs');
      case 'drive':
        return t('home.doors.drive');
    }
  }

  const step = stepView(next);
  function stepView(step: Step): {
    title: string;
    meta?: string;
    why: string;
    start: () => void;
  } {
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
            router.push('/exam');
          },
        };
    }
  }

  const progress = progressLock(access);
  const shown = parts.filter((part) => locks[part] !== 'hidden');
  function labelOf(part: Part, name: string, line: string): string {
    return locks[part] === 'locked'
      ? t(access === 'signed out' ? 'access.lockedSignedOut' : 'access.lockedNone', { name })
      : `${name}, ${line}`;
  }
  const rows = shown.flatMap((part): PartRow[] => {
    if (part === 'plan') return [];
    const name = t(`home.parts.${part}`);
    const line = lineOf(part);
    return [
      {
        part,
        name,
        line,
        locked: locks[part] === 'locked',
        label: labelOf(part, name, line),
        onPress: () => {
          open(doorTarget(part), locks[part]);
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
          <UpdateNotice />
          {offer === 'free tier' ? <AccessNotice access={access} freeTier /> : null}
          {shown.includes('plan') ? (
            <PlanCard
              name={t('home.parts.plan')}
              line={lineOf('plan')}
              share={share}
              green={green}
              locked={locks.plan === 'locked'}
              label={labelOf('plan', t('home.parts.plan'), lineOf('plan'))}
              onPress={() => {
                open(doorTarget('plan'), locks.plan);
              }}
            />
          ) : null}
          <PartRows rows={rows} />
        </View>
      </Animated.ScrollView>
      {/* The head lies over the top of Home and shrinks into a bar as the doors pass under it. */}
      <HomeHead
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
            : t('access.lockedSignedOut', { name: t('start.progress') })
        }
        onOpen={() => {
          open('/progress', progress);
        }}
        onSettings={() => {
          router.push('/settings');
        }}
      />
      {/* The foot: a white sheet on the bottom edge, over which the doors pass (C38). */}
      <View
        style={[
          styles.foot,
          {
            borderTopStartRadius: 28 * fit,
            borderTopEndRadius: 28 * fit,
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
        {offer === 'nothing' ? (
          <AccessNotice access={access} />
        ) : (
          // The next step and Börja stand at the foot, with Börja at the bottom (D-162).
          <>
            <NextStep title={step.title} meta={step.meta} why={step.why} ink={green.ink} />
            <View style={{ marginTop: 14 * fit }}>
              <Button label={t('home.start')} onPress={step.start} testID="start" />
            </View>
          </>
        )}
      </View>
    </View>
  );
}

/**
 * The function behind a locked door or the locked card, which the sign-in
 * shows after the sign-in (SWR-APP-152). Only Progress, practice, Prov and
 * Vägmärken lock.
 */
function lockedTarget(target: Href): LockedFunction {
  const pathname = typeof target === 'string' ? target : target.pathname;
  return { pathname: pathname as LockedFunction['pathname'] };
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
    backgroundColor: colours.surface,
    boxShadow: '0 -1px 2px rgba(30, 42, 59, 0.05), 0 -10px 30px rgba(30, 42, 59, 0.09)',
  },
  empty: {
    flex: 1,
    justifyContent: 'center',
  },
  centred: {
    textAlign: 'center',
  },
});
