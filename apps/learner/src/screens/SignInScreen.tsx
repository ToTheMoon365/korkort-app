import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';

import { freeVersionTold } from '../access/freeVersionTold';
import { useExplainLock } from '../access/LockProvider';
import { hrefOf, lockedFunctionOf, premiumLockOf } from '../access/locks';
import { useAccess } from '../access/useAccess';
import { Fit } from '../design/fit';
import { SignIn } from '../signIn/SignIn';
import { useAccessChecked } from '../sync/SyncProvider';

/**
 * The sign-in as a screen of its own, which a lock, the settings, the coach
 * and access and purchase open (SWR-APP-081). The welcome tour shows the
 * same sign-in in place instead (D-135).
 *
 * Opened from a locked function, it shows that function after the sign-in,
 * once the first sync has brought the account's access (SWR-APP-152), and
 * otherwise S01 Home (WP-058). An account without premium comes back to the
 * page of the lock, which then says how premium opens it (SWR-APP-262). A
 * person who is not ready for an account can try the free tier of the package
 * instead (SWR-APP-153), which shows where the learner was.
 */
export function SignInScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const target = lockedFunctionOf(params);
  const lock = premiumLockOf(params);
  const access = useAccess();
  const checked = useAccessChecked();
  const explainLock = useExplainLock();
  const left = useRef(false);
  const [signedIn, setSignedIn] = useState(false);

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }

  // After the sign-in, the locked function opens: the screen below when the
  // lock was on it, or in place of the sign-in. Without one, Home opens.
  useEffect(() => {
    if (!signedIn || left.current || (target !== undefined && !checked)) return;
    left.current = true;
    if (lock !== undefined && access === 'none') {
      goBack();
      explainLock({ what: lock, target, byItself: true });
      // The popup of the lock says it, so Home does not say it again (C53).
      freeVersionTold.note(access);
      return;
    }
    router.dismissTo(target === undefined ? '/' : hrefOf(target));
  });

  return (
    <Fit>
      <SignIn
        onBack={goBack}
        onTryFree={goBack}
        onSignedIn={() => {
          setSignedIn(true);
        }}
      />
    </Fit>
  );
}
