import { useRouter } from 'expo-router';
import { useState } from 'react';

import { useAccount } from '../account/AccountProvider';
import { tourStore } from '../welcome/tourStore';
import { WelcomeTour } from '../welcome/WelcomeTour';

import { StartScreen } from './StartScreen';

/**
 * The first screen after the launch screen. The first time the app starts
 * with nobody signed in, it is the welcome tour (SWR-APP-151), which leads to
 * the email sign-in. The home screen stays below the sign-in, so a learner
 * who goes back uses the app without an account (SYS-080). After the tour,
 * and when a learner is signed in, it is the home screen.
 */
export function HomeScreen() {
  const router = useRouter();
  const account = useAccount();
  const [tourSeen, setTourSeen] = useState(() => tourStore.seen());
  if (tourSeen || account.state.status === 'signed in') return <StartScreen />;
  // Until the session is read, nothing shows, so that neither screen flashes by.
  if (account.state.status === 'loading') return null;
  return (
    <WelcomeTour
      onDone={() => {
        tourStore.markSeen();
        setTourSeen(true);
        router.push('/sign-in');
      }}
    />
  );
}
