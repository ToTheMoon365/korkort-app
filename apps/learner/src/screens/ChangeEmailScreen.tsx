import { Redirect, useRouter } from 'expo-router';

import { useAccount } from '../account/AccountProvider';
import { changeEmail, requestEmailChange, type Fetch } from '../account/client';
import { Fit } from '../design/fit';
import { CodeSteps, type CodeServer } from '../signIn/CodeSteps';

/**
 * S25, the change of the account's email address (SWR-APP-088): the two steps
 * of the sign-in in other words, so that the learner knows the way. The
 * address changes only once the learner has entered the code that the API
 * sends to the new one, and the device keeps its session. The learner then
 * lands in the settings, whose row has the new address and a check.
 */
export function ChangeEmailScreen() {
  const router = useRouter();
  const account = useAccount();
  const { apiUrl, fetch, state } = account;
  if (state.status === 'loading') return null;
  // Only an account has an address to change, and the settings offer the sign-in.
  if (apiUrl === undefined || state.status !== 'signed in') return <Redirect href="/settings" />;
  const { token, email } = state;

  function toSettings() {
    if (router.canGoBack()) router.back();
    else router.replace('/settings');
  }

  const serverAt = (url: string, send: Fetch): CodeServer => ({
    request: (address) => requestEmailChange(send, url, token, address),
    check: async (address, code) => {
      const result = await changeEmail(send, url, token, address, code);
      if (result !== 'changed') return { refused: result };
      await account.changeEmail(address);
      return { goOn: toSettings };
    },
  });

  return (
    <Fit>
      <CodeSteps
        job="changeEmail"
        server={serverAt(apiUrl, fetch)}
        current={email}
        onBack={toSettings}
      />
    </Fit>
  );
}
