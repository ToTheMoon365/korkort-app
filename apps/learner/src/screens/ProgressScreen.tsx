import type { InstalledRelease } from '@teoriproffs/local-store';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { BackHandler, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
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
import { colours, minTouchSize, pageMargin, partSizes, radius, spacing } from '../design/tokens';
import { CardGround, GrowingCard, usePageCards } from '../home/GrowingCard';
import { cardsIn, letsThrough, useGrowth, type GrowingPage } from '../home/growth';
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
 * page says what comes (SWR-APP-292), and in the free version what Hela vägen
 * shows (SWR-APP-293). The progress belongs to an account, so without one the
 * page says so, with the way to sign in (D-134).
 *
 * Opened from the head of Home, the page grows out of it, and goes back into
 * it with Back (C57).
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
  // The page grows out of Home once, and not again as a sync shows new answers.
  const { from } = useLocalSearchParams<{ from?: string }>();
  const growth = useGrowth('progress', from === 'home');
  if (release === undefined) return <MessageScreen message={t('start.noContent')} />;
  return (
    <Fit>
      <Progress key={revision} release={release} growth={growth} />
    </Fit>
  );
}

function Progress({ release, growth }: { release: InstalledRelease; growth: GrowingPage }) {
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
  const read = useRef(true);
  const again = useRef(false);
  useFocusEffect(
    useCallback(() => {
      // The page has just read them as it came in.
      if (read.current) read.current = false;
      else {
        again.current = true;
        setFacts(readProgress(db, release, offer, learner));
      }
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

  // The page goes back into Home, which first reads the figures that have changed since.
  const { width } = useWindowDimensions();
  function goBack() {
    const shrinks = growth.leave({ width, changed: again.current }, () => {
      router.back();
    });
    if (shrinks) return;
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }
  // The phone's Back does the same, by the function of the latest render.
  const phoneBack = useRef(goBack);
  useEffect(() => {
    phoneBack.current = goBack;
  });
  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        phoneBack.current();
        return true;
      });
      return () => {
        subscription.remove();
      };
    }, []),
  );
  const growing = { growth, cards: usePageCards(room, scroll) };
  const barStyle = useAnimatedStyle(() => ({ opacity: cardsIn(growth) }));
  const coverStyle = useAnimatedStyle(() => ({ opacity: 1 - cardsIn(growth) }));
  const pageStyle = useAnimatedStyle(() => ({ opacity: letsThrough(growth) ? 0 : 1 }));

  const { standing, development } = facts;
  const words = headWords(t, facts, language);
  const { passMark, scored } = release.definition.examFormat;

  function openArea(area: ProgressArea) {
    setSheet({ area, mistakes: readAreaMistakes(db, release, access, area.id), open: true });
  }

  const top =
    standing.kind === 'first' ? (
      <GrowCard />
    ) : development === undefined ? undefined : (
      <DevelopmentCard development={development} passMark={passMark} scored={scored} />
    );
  // The card of the test areas is the first one when nothing stands over it, as in the free version.
  const areas = top === undefined ? 0 : 1;
  // A screen reader takes what begins higher first, so the standing begins just under the top of the title.
  const title = { top: insets.top + 62 * fit, height: 36 * fit };
  const standingPlace = [StyleSheet.absoluteFill, { top: title.top + 1 }];

  return (
    <Animated.View
      // On its way the page takes the touches itself, and none goes to what is on it or under it.
      pointerEvents={growth.settled ? 'auto' : 'box-only'}
      style={[styles.screen, { direction }, pageStyle]}
      testID="progress"
    >
      <CardGround index={0} {...growing} />
      <CardGround index={1} {...growing} />
      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        contentContainerStyle={{ paddingBottom: spacing.l * fit }}
        scrollIndicatorInsets={{ top: room }}
        showsVerticalScrollIndicator={growth.settled}
        testID="progress-scroll"
      >
        {/* The head lies over the page and takes no touch, so the page scrolls from there too. This is what it says. */}
        <View style={{ height: room }}>
          <View
            accessible
            accessibilityRole="header"
            accessibilityLabel={t('home.first.title')}
            style={[styles.heading, title]}
          />
          {standing.kind === 'free' ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={words.spoken}
              accessibilityHint={t('access.lockedWholeWay', { name: t('start.progress') })}
              onPress={() => {
                explainLock({ what: 'score', target: { pathname: '/progress' } });
              }}
              style={standingPlace}
              testID="progress-unlock"
            />
          ) : (
            <View
              accessible
              accessibilityLabel={words.spoken}
              style={standingPlace}
              testID="progress-standing"
            />
          )}
        </View>
        <View style={{ paddingHorizontal: pageMargin * fit }}>
          {top === undefined ? null : (
            <GrowingCard index={0} {...growing}>
              {top}
            </GrowingCard>
          )}
          <GrowingCard index={areas} {...growing}>
            <AreasCard areas={facts.areas} release={release} pass={facts.pass} onArea={openArea} />
          </GrowingCard>
          <GrowingCard index={areas + 1} {...growing}>
            <ReportRow />
          </GrowingCard>
          {standing.kind === 'score' ? (
            <GrowingCard index={areas + 2} {...growing}>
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
            </GrowingCard>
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
        growth={growth}
        onHeight={setRoom}
      />
      <Animated.View style={[styles.bar, barStyle]} pointerEvents="box-none">
        <BookBar kind="back" scrolled={false} clear onPress={goBack}>
          <PartTag label={t('start.progress')} pill={look.pill} ink={look.ink} />
        </BookBar>
      </Animated.View>
      {offer === 'nothing' ? (
        // The progress is the learner's own, also in a package that they may not study (D-134).
        <View style={[footRoom(insets.bottom, fit), styles.foot]} testID="action-bar">
          <AccessNotice access={access} />
        </View>
      ) : (
        <StartFooter
          release={release}
          page={facts.practice}
          offered={facts.offered}
          over={
            // Home's button stands still without its word until the page's own comes in.
            <Animated.View
              pointerEvents="none"
              style={[styles.cover, { borderRadius: radius * fit }, coverStyle]}
            />
          }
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
    </Animated.View>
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
  foot: {
    backgroundColor: colours.background,
  },
  cover: {
    ...StyleSheet.absoluteFill,
    backgroundColor: colours.accent,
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
