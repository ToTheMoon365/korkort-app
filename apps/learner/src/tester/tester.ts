import { useAccount } from '../account/AccountProvider';

/** The account whose settings lead to the page of a tester (SWR-APP-334). */
export const testerAccount = 'haidar@test.se';

/** Whether the learner is the tester, in a development build that signs in with the test server. */
export function useTester(): boolean {
  const { state, testing } = useAccount();
  return testing && state.status === 'signed in' && state.email === testerAccount;
}
