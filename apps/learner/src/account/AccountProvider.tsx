import { createContext, use, useEffect, useState, type ReactNode } from 'react';

import { followAddress } from '../sync/owner';

import { signOutAtApi, type Fetch } from './client';
import { apiUrl } from './config';
import { clearSession, readSession, writeSession, type StoredSession } from './session';

export type AccountState =
  { status: 'loading' } | { status: 'signed out' } | ({ status: 'signed in' } & StoredSession);

interface Account {
  state: AccountState;
  /** The API's address, or undefined while the pilot's server does not run (D-116). */
  apiUrl: string | undefined;
  fetch: Fetch;
  /** Keeps the session of a sign-in in secure storage (SWR-APP-084). */
  keep: (session: StoredSession) => Promise<void>;
  /** Ends the session at the API and forgets it on the device. */
  signOut: () => Promise<void>;
  /** Keeps the account's new address after a change at the API (SWR-APP-088). */
  changeEmail: (email: string) => Promise<void>;
}

const AccountContext = createContext<Account | null>(null);

/** The fetch of the platform, in the shape that the clients use. */
const platformFetch: Fetch = (url, init) => fetch(url, init);

/**
 * The learner's account on this device: signed in with a session from the
 * API, or signed out (SWR-APP-081). The session is read from secure storage
 * when the app starts.
 */
export function AccountProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AccountState>({ status: 'loading' });
  const url = apiUrl();

  useEffect(() => {
    let active = true;
    void readSession().then((session) => {
      if (active)
        setState(
          session === undefined ? { status: 'signed out' } : { status: 'signed in', ...session },
        );
    });
    return () => {
      active = false;
    };
  }, []);

  async function keep(session: StoredSession) {
    await writeSession(session);
    setState({ status: 'signed in', ...session });
  }

  async function changeEmail(email: string) {
    if (state.status !== 'signed in') return;
    // The store stays with the account, whose address it names.
    await followAddress(state.email, email);
    await writeSession({ token: state.token, email });
    setState({ status: 'signed in', token: state.token, email });
  }

  async function signOut() {
    if (state.status === 'signed in' && url !== undefined) {
      await signOutAtApi(platformFetch, url, state.token);
    }
    await clearSession();
    setState({ status: 'signed out' });
  }

  return (
    <AccountContext
      value={{ state, apiUrl: url, fetch: platformFetch, keep, signOut, changeEmail }}
    >
      {children}
    </AccountContext>
  );
}

export function useAccount(): Account {
  const account = use(AccountContext);
  if (account === null) throw new Error('useAccount() needs an AccountProvider above it.');
  return account;
}
