import { Redirect, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedScrollHandler, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAccount } from '../account/AccountProvider';
import { BookBar, PartTag } from '../book/BookBar';
import { Fit, useFit } from '../design/fit';
import { FootFade } from '../design/FootFade';
import { Pressable } from '../design/Pressable';
import { SmallLink } from '../design/SmallLink';
import { colours, pageMargin } from '../design/tokens';
import { cardGap } from '../design/WhiteCard';
import { leastHeadHeight } from '../home/headField';
import { useLanguage } from '../i18n/LanguageProvider';

import { AboutCard } from './AboutCard';
import { AccountCard } from './AccountCard';
import { ChangeCard } from './ChangeCard';
import { useChanges } from './changes';
import { JumpCard } from './JumpCard';
import { momentOf } from './moments';
import { ResetSheet } from './ResetSheet';
import { useTester } from './tester';
import { TesterHead } from './TesterHead';
import { testerTag } from './testerLook';

/**
 * S50 Test och utveckling (D-206, D-207): the settings of a tester, which only
 * the account of haidar@test.se has, in a development build that signs in with
 * the test server (SWR-APP-334). Its texts are in Swedish only, since no
 * learner reads them.
 */
export function TesterPage() {
  const { state } = useAccount();
  const tester = useTester();
  if (state.status === 'loading') return null;
  if (tester === undefined) return <Redirect href="/settings" />;
  return (
    <Fit>
      <Page />
    </Fit>
  );
}

function Page() {
  const { direction } = useLanguage();
  const router = useRouter();
  const fit = useFit();
  const insets = useSafeAreaInsets();
  const scroll = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((event) => {
    scroll.set(event.contentOffset.y);
  });
  const room = Math.round(insets.top + leastHeadHeight * fit) - cardGap * fit;
  const heading = { top: insets.top + 62 * fit, height: 36 * fit };
  const [pressed, setPressed] = useState(false);
  const [resetting, setResetting] = useState(false);
  const title = momentOf(useChanges().moment)?.name ?? 'Appen idag';

  return (
    <View style={[styles.screen, { direction }]} testID="tester-page">
      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        scrollIndicatorInsets={{ top: room }}
        testID="tester-scroll"
      >
        {/* The head lies over the page and takes no touch, so the page scrolls from there too. This is what it says. */}
        <View style={{ height: room }}>
          <View
            accessible
            accessibilityRole="header"
            accessibilityLabel={title}
            style={[styles.heading, heading]}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Se appen"
            onPressIn={() => {
              setPressed(true);
            }}
            onPressOut={() => {
              setPressed(false);
            }}
            onPress={() => {
              router.dismissTo('/');
            }}
            style={[styles.heading, { top: heading.top + 1, height: room - heading.top - 1 }]}
            testID="tester-see"
          />
        </View>
        <View style={{ paddingHorizontal: pageMargin * fit }}>
          <AccountCard />
          <JumpCard />
          <ChangeCard />
          <AboutCard />
          <View
            style={[
              styles.links,
              {
                marginTop: 12 * fit,
                paddingBottom: Math.max(44 * fit, insets.bottom + 20 * fit),
              },
            ]}
          >
            <SmallLink
              label="Nollställ appen"
              onPress={() => {
                setResetting(true);
              }}
              testID="reset-app"
            />
          </View>
        </View>
      </Animated.ScrollView>
      <TesterHead title={title} pressed={pressed} scroll={scroll} />
      <View style={styles.bar} pointerEvents="box-none">
        <BookBar kind="back" scrolled={false} clear>
          <PartTag label="Test och utveckling" pill={testerTag.pill} ink={testerTag.ink} />
        </BookBar>
      </View>
      <FootFade />
      <ResetSheet
        open={resetting}
        onClose={() => {
          setResetting(false);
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
  links: {
    flexDirection: 'row',
    justifyContent: 'center',
  },
});
