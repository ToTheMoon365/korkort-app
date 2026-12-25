import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';

import { mayStudy } from '../access/access';
import { freeVersionTold } from '../access/freeVersionTold';
import { hrefOf, lockedFunctionOf, offerFor } from '../access/locks';
import { useAccess } from '../access/useAccess';
import { Fit } from '../design/fit';
import { SignIn } from '../signIn/SignIn';
import { useAccessChecked } from '../sync/SyncProvider';

/**
 * The sign-in as a screen of its own, which a lock, the settings, the coach
 * and the offer open (SWR-APP-081). The welcome tour shows the same sign-in
 * in place instead (D-135).
 *
 * Opened from a locked function, it shows that function after the sign-in
 * (SWR-APP-152), from the settings the settings again (SWR-APP-318), and
 * otherwise S01 Home (WP-058). Opened from the offer
 * (S28), it goes on, once the first sync has brought the account's access,
 * to what the lock had stopped, or back to the offer as the learner left it
 * (SWR-APP-308). A person who is not ready for an account can try the free
 * tier of the package instead (SWR-APP-153), which shows where the learner
 * was.
 */
export function SignInScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const target = lockedFunctionOf(params);
  const fromOffer = params.from === 'offer';
  const fromSettings = params.from === 'settings';
  const access = useAccess();
  const checked = useAccessChecked();
  const left = useRef(false);
  const [signedIn, setSignedIn] = useState(false);

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }

  // After the sign-in, the locked function opens: the screen below when the
  // lock was on it, or in place of the sign-in. Without one, Home opens.
  useEffect(() => {
    if (!signedIn || left.current || ((fromOffer || target !== undefined) && !checked)) return;
    left.current = true;
    if (fromSettings) {
      // The settings lie below, as the learner left them.
      goBack();
      return;
    }
    if (fromOffer) {
      // The offer lies below, with the access period that the learner chose.
      router.dismissTo(offerFor(target));
      if (mayStudy(access) && target !== undefined) router.dismissTo(hrefOf(target));
      // The offer has said what the free version lacks, so Home does not say it at once (C53).
      if (access === 'none') freeVersionTold.note(access);
      return;
    }
    router.dismissTo(target === undefined ? '/' : hrefOf(target));
  });

  return (
    <Fit>
      <SignIn
        onBack={goBack}
        onTryFree={goBack}
        goesOn={fromOffer || fromSettings || target !== undefined}
        onSignedIn={() => {
          setSignedIn(true);
        }}
      />
    </Fit>
  );
}
