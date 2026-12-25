import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentType,
  type ReactNode,
} from 'react';
import { useTranslation } from 'react-i18next';
import { BackHandler, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useOffer } from '../access/useAccess';
import { useAccount } from '../account/AccountProvider';
import { BookBar, PartTag } from '../book/BookBar';
import { Fit, useFit } from '../design/fit';
import { FootFade } from '../design/FootFade';
import { Pressable } from '../design/Pressable';
import { sheetLeaving } from '../design/Sheet';
import { SmallLink } from '../design/SmallLink';
import { colours, pageMargin } from '../design/tokens';
import { cardGap } from '../design/WhiteCard';
import { CardGround, GrowingCard, usePageCards } from '../home/GrowingCard';
import { cardsIn, headIn, letsThrough, useGrowth, type GrowingPage } from '../home/growth';
import { leastHeadHeight } from '../home/headField';
import { HomeFoot } from '../home/HomeFoot';
import { useStanding } from '../home/useStanding';
import { useLanguage } from '../i18n/LanguageProvider';
import { learnerAnswers } from '../newLearner/answers';
import { useStudyPackage } from '../practice/useStudyPackage';
import { AccountCard } from '../settings/AccountCard';
import { AppCard } from '../settings/AppCard';
import { CardSheet } from '../settings/CardSheet';
import { SettingsHead, useSettingsTitle } from '../settings/SettingsHead';
import { settingsColours } from '../settings/settingsLook';
import { SignOutSheet } from '../settings/SignOutSheet';
import { SoundCard } from '../settings/SoundCard';
import { StudyCard } from '../settings/StudyCard';
import { WayCard } from '../settings/WayCard';
import { useToday } from '../today';

/**
 * The row that leads to the page of a tester (S50, SWR-APP-334), which only a
 * development build has: Metro drops a require in a __DEV__ branch from a
 * production build.
 */
let TesterRow: ComponentType | undefined;
if (__DEV__) {
  /* eslint-disable @typescript-eslint/no-require-imports -- an import would put the row into every build */
  const { TesterRow: Row } = require('../tester/TesterRow') as typeof import('../tester/TesterRow');
  TesterRow = Row;
  /* eslint-enable @typescript-eslint/no-require-imports */
}

/**
 * S24 Inställningar (D-206, D-207): every setting in a row of its own with what
 * holds now (SWR-APP-316). On top stands the head of Home with the learner's
 * name and the way to their card. Under it come Hela vägen, Ditt plugg, Språk
 * och ljud, Konto and Appen, and at the end the privacy notice, the terms and
 * the open source. A choice opens in a sheet and holds at once (SWR-APP-317).
 * Without an account the head offers the sign-in, and what belongs to an
 * account is not there (SWR-APP-318).
 *
 * Opened from the gear of Home, the page grows out of Home, and goes back into
 * it with Back (C57).
 */
export function SettingsScreen() {
  const { from } = useLocalSearchParams<{ from?: string }>();
  const growth = useGrowth('settings', from === 'home');
  return (
    <Fit>
      <Settings growth={growth} />
    </Fit>
  );
}

function Settings({ growth }: { growth: GrowingPage }) {
  const { t } = useTranslation();
  const { direction } = useLanguage();
  const router = useRouter();
  const { state, signOut } = useAccount();
  const release = useStudyPackage();
  const standing = useStanding(release);
  const offer = useOffer();
  const fit = useFit();
  const insets = useSafeAreaInsets();
  const learner = useSyncExternalStore(learnerAnswers.subscribe, learnerAnswers.get);
  const nobody = state.status === 'signed out';
  const title = useSettingsTitle(learner, nobody);

  const scroll = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((event) => {
    scroll.set(event.contentOffset.y);
  });
  // The first card stands where Home's first card does, right under the head.
  const room = Math.round(insets.top + leastHeadHeight * fit) - cardGap * fit;
  const [pressed, setPressed] = useState(false);
  const [open, setOpen] = useState<'card' | 'signOut'>();
  const close = () => {
    setOpen(undefined);
  };

  // The page goes back into Home, which first reads its figures again when something has changed them.
  const { width } = useWindowDimensions();
  const today = useToday();
  const [opened] = useState({ learner, offer, today });
  function goBack() {
    const changed = opened.learner !== learner || opened.offer !== offer || opened.today !== today;
    const shrinks = growth.leave({ width, changed }, () => {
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
  const barStyle = useAnimatedStyle(() => ({ opacity: headIn(growth) }));
  const fadeStyle = useAnimatedStyle(() => ({ opacity: cardsIn(growth) }));
  const pageStyle = useAnimatedStyle(() => ({ opacity: letsThrough(growth) ? 0 : 1 }));

  const cards: { id: string; card: ReactNode }[] = [
    ...(release === undefined ? [] : [{ id: 'way', card: <WayCard release={release} /> }]),
    ...(nobody ? [] : [{ id: 'study', card: <StudyCard learner={learner} release={release} /> }]),
    { id: 'sound', card: <SoundCard /> },
    ...(state.status === 'signed in'
      ? [
          {
            id: 'account',
            card: (
              <AccountCard
                email={state.email}
                onSignOut={() => {
                  setOpen('signOut');
                }}
              />
            ),
          },
        ]
      : []),
    { id: 'app', card: <AppCard /> },
    ...(TesterRow === undefined ? [] : [{ id: 'tester', card: <TesterRow /> }]),
    {
      id: 'links',
      card: (
        <View
          style={[
            styles.links,
            {
              marginTop: 12 * fit,
              columnGap: 24 * fit,
              paddingBottom: Math.max(44 * fit, insets.bottom + 20 * fit),
            },
          ]}
        >
          <SmallLink
            label={t('purchase.privacy')}
            onPress={() => {
              router.push('/legal?from=settings');
            }}
            testID="settings-privacy-notice"
          />
          <SmallLink
            label={t('legal.termsOfUse')}
            onPress={() => {
              router.push('/legal?document=terms&from=settings');
            }}
            testID="settings-terms-of-use"
          />
          <SmallLink
            label={t('settings.openSource')}
            onPress={() => {
              router.push('/open-source');
            }}
            testID="open-source"
          />
        </View>
      ),
    },
  ];
  const heading = { top: insets.top + 62 * fit, height: 36 * fit };

  return (
    <Animated.View
      // On its way the page takes the touches itself, and none goes to what is on it or under it.
      pointerEvents={growth.settled ? 'auto' : 'box-only'}
      style={[styles.screen, { direction }, pageStyle]}
      testID="settings-page"
    >
      <CardGround index={0} {...growing} />
      <CardGround index={1} {...growing} />
      <CardGround index={2} {...growing} />
      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        scrollIndicatorInsets={{ top: room }}
        showsVerticalScrollIndicator={growth.settled}
        testID="settings-scroll"
      >
        {/* The head lies over the page and takes no touch, so the page scrolls from there too. This is what it says. */}
        <View style={{ height: room }}>
          <View
            accessible
            accessibilityRole="header"
            accessibilityLabel={t('settings.title')}
            style={[styles.heading, heading]}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              nobody ? t('account.signIn') : `${title}, ${t('settings.head.change')}`
            }
            onPressIn={() => {
              setPressed(true);
            }}
            onPressOut={() => {
              setPressed(false);
            }}
            onPress={() => {
              if (nobody) router.push({ pathname: '/sign-in', params: { from: 'settings' } });
              else setOpen('card');
            }}
            style={[styles.heading, { top: heading.top + 1, height: room - heading.top - 1 }]}
            testID={nobody ? 'settings-sign-in' : 'settings-card'}
          />
        </View>
        <View style={{ paddingHorizontal: pageMargin * fit }}>
          {cards.map(({ id, card }, index) => (
            <GrowingCard key={id} index={index} grounds={3} {...growing}>
              {card}
            </GrowingCard>
          ))}
        </View>
      </Animated.ScrollView>
      <SettingsHead
        learner={learner}
        nobody={nobody}
        standing={standing}
        words={title}
        pressed={pressed}
        scroll={scroll}
        growth={growth}
      />
      <Animated.View style={[styles.bar, barStyle]} pointerEvents="box-none">
        <BookBar kind="back" scrolled={false} clear onPress={goBack}>
          <PartTag
            label={t('settings.title')}
            pill={settingsColours.pill}
            ink={settingsColours.ink}
          />
        </BookBar>
      </Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, fadeStyle]} pointerEvents="none">
        <FootFade />
      </Animated.View>
      <HomeFoot growth={growth} />
      {nobody ? null : <CardSheet open={open === 'card'} onClose={close} learner={learner} />}
      <SignOutSheet
        open={open === 'signOut'}
        onClose={close}
        learner={learner}
        onSignOut={() => {
          close();
          // The question goes out with the learner's card on it, and then the account does.
          setTimeout(() => {
            void signOut();
          }, sheetLeaving);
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
  links: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
});
