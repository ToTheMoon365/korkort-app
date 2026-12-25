import { useAccount } from '../account/AccountProvider';

import { isTester } from './testAccounts';

/** The address of the tester who is signed in, in a development build that signs in with the test server, or undefined. */
export function useTester(): string | undefined {
  const { state, testing } = useAccount();
  if (!testing || state.status !== 'signed in') return undefined;
  return isTester(state.email) ? state.email : undefined;
}

/** The address of the tester's account, for the parts of their page, which nobody else opens. */
export function useTesterAddress(): string {
  const address = useTester();
  if (address === undefined) throw new Error('Only the tester has the page of a tester.');
  return address;
}
