import { useFocusEffect } from 'expo-router';
import { useCallback, useState, useSyncExternalStore } from 'react';
import { BackHandler, StyleSheet, View } from 'react-native';
import {
  ReduceMotion,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { useAccount } from '../account/AccountProvider';
import { Fit } from '../design/fit';
import { pageSpring } from '../design/pageMotion';
import { introduction } from '../newLearner/introduction';
import { SignIn } from '../signIn/SignIn';
import { tourStore } from '../welcome/tourStore';
import { WelcomeTour } from '../welcome/WelcomeTour';

import { StartScreen } from './StartScreen';

/**
 * The first screen after the launch screen. The first time the app starts
 * with nobody signed in, it is the welcome tour (SWR-APP-151), which leads to
 * the email sign-in in place (D-135). After the tour, and when a learner is
 * signed in, it is the home screen. A learner who started the sign-in from the
 * tour stays with the tour and the sign-in until they sign in or try the app
 * without an account (SYS-080). A new account that signs in from the tour
 * stays there while the app gets to know the learner (S31, D-140). The next
 * start shows the home screen.
 */
export function HomeScreen() {
  const account = useAccount();
  const tourSeen = useSyncExternalStore(tourStore.subscribe, tourStore.seen);
  const introducing = useSyncExternalStore(introduction.subscribe, introduction.active);
  const [welcome, setWelcome] = useState(false);
  if (account.state.status === 'signed in' && !introducing) return <StartScreen />;
  if (tourSeen && !welcome) return <StartScreen />;
  // Until the session is read, nothing shows, so that neither screen flashes by.
  if (account.state.status === 'loading') return null;
  return (
    <Welcome
      onStart={() => {
        setWelcome(true);
        tourStore.markSeen();
      }}
      onLeave={() => {
        setWelcome(false);
      }}
    />
  );
}

/** How long the sign-in fades in over the tour when the system reduces motion. */
const fadeTime = 300;

/**
 * The welcome tour, and the sign-in that continues it in place (D-135). Skip
 * and Get started bring the sign-in in over the tour as the tour's next page,
 * and Back, on the screen or the phone, takes it out the same way. With
 * reduced motion, the two only fade.
 */
function Welcome({ onStart, onLeave }: { onStart: () => void; onLeave: () => void }) {
  const reduceMotion = useReducedMotion();
  const handOver = useSharedValue(0);
  // The sign-in over the tour, from its start until it has gone out again.
  const [signIn, setSignIn] = useState<{ fromLastPage: boolean }>();
  // While the sign-in goes out, the tour below takes the touches again, so
  // that Get started can bring the sign-in back in mid-way.
  const [closing, setClosing] = useState(false);

  const move = useCallback(
    (to: number, done?: () => void) => {
      const finish = (finished?: boolean) => {
        'worklet';
        if (finished === true && done !== undefined) scheduleOnRN(done);
      };
      // The fade stays when the system reduces motion; only the movement goes.
      return reduceMotion
        ? withTiming(to, { duration: fadeTime, reduceMotion: ReduceMotion.Never }, finish)
        : withSpring(to, { ...pageSpring, reduceMotion: ReduceMotion.Never }, finish);
    },
    [reduceMotion],
  );

  function start(fromLastPage: boolean) {
    onStart();
    setSignIn({ fromLastPage });
    setClosing(false);
    handOver.set(move(1));
  }

  const back = useCallback(() => {
    setClosing(true);
    handOver.set(
      move(0, () => {
        setSignIn(undefined);
        setClosing(false);
      }),
    );
  }, [handOver, move]);

  // The phone's Back takes the sign-in out, while the home screen is on top.
  const open = signIn !== undefined && !closing;
  useFocusEffect(
    useCallback(() => {
      if (!open) return undefined;
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        back();
        return true;
      });
      return () => {
        subscription.remove();
      };
    }, [open, back]),
  );

  // The tour and the sign-in grow with the screen as one (D-136), so that
  // Get started and the sign-in's button, which takes its place, match.
  return (
    <Fit>
      <View style={styles.welcome}>
        <WelcomeTour onStart={start} handOver={handOver} away={open} />
        {signIn === undefined ? null : (
          <View style={styles.over} pointerEvents={closing ? 'none' : 'auto'}>
            <SignIn
              onBack={back}
              onTryFree={onLeave}
              handOver={handOver}
              fromLastPage={signIn.fromLastPage}
            />
          </View>
        )}
      </View>
    </Fit>
  );
}

const styles = StyleSheet.create({
  welcome: {
    flex: 1,
  },
  over: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
  },
});
