import type { InstalledRelease } from '@teoriproffs/local-store';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedScrollHandler, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AccessNotice, ProgressGate } from '../access/AccessGate';
import { useExplainLock } from '../access/LockProvider';
import { useAccess, useOffer } from '../access/useAccess';
import { BookBar, PartTag } from '../book/BookBar';
import { footRoom } from '../book/BookFooter';
import { AppText } from '../design/AppText';
import { Fit, useFit } from '../design/fit';
import { MessageScreen } from '../design/MessageScreen';
import { Pressable } from '../design/Pressable';
import { PressGround } from '../design/PressGround';
import { colours, minTouchSize, pageMargin, partSizes, spacing } from '../design/tokens';
import { useLanguage } from '../i18n/LanguageProvider';
import { learnerAnswers } from '../newLearner/answers';
import { StartFooter } from '../practice/StartFooter';
import { useStartPractice } from '../practice/useStartPractice';
import { useStudyPackage } from '../practice/useStudyPackage';
import { AreasCard } from '../progress/AreasCard';
import { AreaSheet, type ShownArea } from '../progress/AreaSheet';
import { DevelopmentCard } from '../progress/DevelopmentCard';
import { GrowCard } from '../progress/GrowCard';
import { HowSheet } from '../progress/HowSheet';
import { readAreaMistakes, readProgress, type ProgressArea } from '../progress/progressFacts';
import { headRoom, headWords, ProgressHead } from '../progress/ProgressHead';
import { progressLook as look } from '../progress/progressLook';
import { ReportRow } from '../progress/ReportRow';
import { useStore } from '../store/StoreProvider';
import { useSyncRevision } from '../sync/SyncProvider';

/**
 * S16 Framsteg (D-199, D-200): where the learner stands and what raises the
 * score. On top stands the head of Home, grown down over the page, with the
 * likely score, how far it is from the pass mark and the chance to pass
 * (SWR-APP-286, SWR-APP-287). Under it come Din utveckling (SWR-APP-288),
 * Dina områden (SWR-APP-032), each in its sheet (S48), the report of the real
 * test (SWR-APP-294) and how the app counts (SWR-APP-295). The button starts
 * what Övning's button starts (SWR-APP-291). Before the first 20 answers the
 * page says what comes (SWR-APP-292), and in the free version what premium
 * shows (SWR-APP-293). The progress belongs to an account, so without one the
 * page says so, with the way to sign in (D-134).
 */
export function ProgressScreen() {
  return (
    <ProgressGate>
      <ProgressOfPackage />
    </ProgressGate>
  );
}

function ProgressOfPackage() {
  const { t } = useTranslation();
  const release = useStudyPackage();
  // A sync that brings answers from another device shows them at once (WP-026).
  const revision = useSyncRevision();
  if (release === undefined) return <MessageScreen message={t('start.noContent')} />;
  return (
    <Fit>
      <Progress key={revision} release={release} />
    </Fit>
  );
}

function Progress({ release }: { release: InstalledRelease }) {
  const { t } = useTranslation();
  const { direction, language } = useLanguage();
  const router = useRouter();
  const db = useStore();
  const access = useAccess();
  const offer = useOffer();
  const explainLock = useExplainLock();
  const practise = useStartPractice(release.package);
  const fit = useFit();
  const insets = useSafeAreaInsets();
  const learner = useSyncExternalStore(learnerAnswers.subscribe, learnerAnswers.get);

  // A session or an exam changes the figures, so the page reads them again
  // each time it comes into view, in state and effects, not while rendering,
  // because the React Compiler may reuse a value computed while rendering.
  const [facts, setFacts] = useState(() => readProgress(db, release, offer, learner));
  useFocusEffect(
    useCallback(() => {
      setFacts(readProgress(db, release, offer, learner));
    }, [db, release, offer, learner]),
  );
  // The test area whose sheet is open, or going out (S48).
  const [sheet, setSheet] = useState<ShownArea & { open: boolean }>();
  const [howOpen, setHowOpen] = useState(false);
  const scroll = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((event) => {
    scroll.set(event.contentOffset.y);
  });
  const [room, setRoom] = useState(() => headRoom(insets.top, fit));

  const { standing, development } = facts;
  const words = headWords(t, facts, language);
  const { passMark, scored } = release.definition.examFormat;

  function openArea(area: ProgressArea) {
    setSheet({ area, mistakes: readAreaMistakes(db, release, access, area.id), open: true });
  }

  return (
    <View style={[styles.screen, { direction }]} testID="progress">
      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        contentContainerStyle={{ paddingBottom: spacing.l * fit }}
        scrollIndicatorInsets={{ top: room }}
        testID="progress-scroll"
      >
        {/* The head lies over the page and takes no touch, so the page scrolls from there too. This is what it says. */}
        <View style={{ height: room }}>
          <View
            accessible
            accessibilityRole="header"
            accessibilityLabel={t('home.first.title')}
            style={[styles.heading, { top: insets.top + 62 * fit, height: 36 * fit }]}
          />
          {standing.kind === 'premium' ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={words.spoken}
              accessibilityHint={t('access.lockedPremium', { name: t('start.progress') })}
              onPress={() => {
                explainLock({ what: 'score', target: { pathname: '/progress' } });
              }}
              style={StyleSheet.absoluteFill}
              testID="progress-unlock"
            />
          ) : (
            <View
              accessible
              accessibilityLabel={words.spoken}
              style={StyleSheet.absoluteFill}
              testID="progress-standing"
            />
          )}
        </View>
        <View style={{ paddingHorizontal: pageMargin * fit }}>
          {standing.kind === 'first' ? <GrowCard /> : null}
          {development === undefined ? null : (
            <DevelopmentCard development={development} passMark={passMark} scored={scored} />
          )}
          <AreasCard areas={facts.areas} release={release} pass={facts.pass} onArea={openArea} />
          <ReportRow />
          {standing.kind === 'score' ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setHowOpen(true);
              }}
              style={[
                styles.how,
                {
                  minHeight: minTouchSize * fit,
                  marginTop: spacing.m * fit,
                  paddingHorizontal: spacing.m * fit,
                },
              ]}
              testID="progress-how"
            >
              {({ pressed }) => (
                <>
                  <PressGround pressed={pressed} start={0} end={0} />
                  <AppText style={styles.howText}>{t('progress.how.title')}</AppText>
                </>
              )}
            </Pressable>
          ) : null}
        </View>
      </Animated.ScrollView>
      <ProgressHead
        name={learner.name}
        picture={learner.picture}
        test={learner.test}
        facts={facts}
        words={words}
        scroll={scroll}
        onHeight={setRoom}
      />
      <View style={styles.bar} pointerEvents="box-none">
        <BookBar
          kind="back"
          scrolled={false}
          clear
          onPress={() => {
            if (router.canGoBack()) router.back();
            else router.replace('/');
          }}
        >
          <PartTag label={t('start.progress')} pill={look.pill} ink={look.ink} />
        </BookBar>
      </View>
      {offer === 'nothing' ? (
        // The progress is the learner's own, also in a package that they may not study (D-134).
        <View style={footRoom(insets.bottom, fit)} testID="action-bar">
          <AccessNotice access={access} />
        </View>
      ) : (
        <StartFooter
          release={release}
          page={facts.practice}
          offered={facts.offered}
          testID="progress"
        />
      )}
      {sheet === undefined ? null : (
        <AreaSheet
          shown={sheet}
          open={sheet.open}
          release={release}
          pass={facts.pass}
          since={development?.change?.since}
          onPractise={() => {
            // The sheet goes at once, as the session comes in.
            setSheet(undefined);
            practise({ kind: 'area', testArea: sheet.area.id });
          }}
          onMoment={(item) => {
            const lesson = {
              pathname: '/book/lesson',
              params: { moment: item.moment.id },
            } as const;
            setSheet(undefined);
            if (item.lock === 'locked') explainLock({ what: 'moment', target: lesson });
            else router.push(lesson);
          }}
          onClose={() => {
            setSheet({ ...sheet, open: false });
          }}
        />
      )}
      <HowSheet
        open={howOpen}
        passMark={passMark}
        onClose={() => {
          setHowOpen(false);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colours.background,
  },
  heading: {
    position: 'absolute',
    start: 0,
    end: 0,
  },
  bar: {
    position: 'absolute',
    top: 0,
    start: 0,
    end: 0,
  },
  how: {
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
  },
  howText: {
    color: colours.accent,
    fontSize: partSizes.moment,
    lineHeight: 22,
    fontWeight: '600',
  },
});
