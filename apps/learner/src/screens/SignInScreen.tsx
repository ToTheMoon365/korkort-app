import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';

import { hrefOf, lockedFunctionOf } from '../access/locks';
import { Fit } from '../design/fit';
import { SignIn } from '../signIn/SignIn';
import { useAccessChecked } from '../sync/SyncProvider';

/**
 * The sign-in as a screen of its own, which a lock, the settings, the coach
 * and access and purchase open (SWR-APP-081). The welcome tour shows the
 * same sign-in in place instead (D-135).
 *
 * Opened from a locked function, it shows that function after the sign-in,
 * once the first sync has brought the account's access (SWR-APP-152). A
 * person who is not ready for an account can try the free tier of the
 * package instead (SWR-APP-153), which shows where the learner was.
 */
export function SignInScreen() {
  const router = useRouter();
  const target = lockedFunctionOf(useLocalSearchParams());
  const checked = useAccessChecked();
  const left = useRef(false);
  const [signedIn, setSignedIn] = useState(false);

  // After the sign-in, the locked function opens: the screen below when the
  // lock was on it, or in place of the sign-in.
  useEffect(() => {
    if (!signedIn || target === undefined || !checked || left.current) return;
    left.current = true;
    router.dismissTo(hrefOf(target));
  });

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }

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
