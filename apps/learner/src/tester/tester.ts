import { useAccount } from '../account/AccountProvider';

import { testerAccount } from './testAccounts';

/** Whether the learner is the tester, in a development build that signs in with the test server. */
export function useTester(): boolean {
  const { state, testing } = useAccount();
  return testing && state.status === 'signed in' && state.email === testerAccount;
}
