import { createContext, use, useEffect, useState, type ReactNode } from 'react';

import { useOpenStudyOf } from '../store/StoreProvider';
import { followAddress } from '../store/stores';

import { signOutAtApi, type Fetch } from './client';
import { apiUrl } from './config';
import { developmentServer } from './developmentServer';
import { moveLearner } from './moveLearner';
import { clearSession, readSession, writeSession, type StoredSession } from './session';

export type AccountState =
  { status: 'loading' } | { status: 'signed out' } | ({ status: 'signed in' } & StoredSession);

interface Account {
  state: AccountState;
  /**
   * The address of the API, or of the test server in a development build
   * without it (D-137). A release build without it has none, so nobody can
   * sign in there, and the app opens the free tier only (D-191).
   */
  apiUrl: string | undefined;
  /** Whether the test server answers in place of the API. */
  testing: boolean;
  fetch: Fetch;
  /** Keeps the session of a sign-in in secure storage (SWR-APP-084). */
  keep: (session: StoredSession) => Promise<void>;
  /** Forgets the session on the device at once, and ends it at the API. */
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
 * when the app starts, and the account's own study shows from then on (D-192).
 */
export function AccountProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AccountState>({ status: 'loading' });
  const openStudyOf = useOpenStudyOf();
  const address = apiUrl();
  const test = address === undefined ? developmentServer() : undefined;
  const url = address ?? test?.url;
  const send = test?.fetch ?? platformFetch;

  useEffect(() => {
    let active = true;
    async function readStart() {
      const session = await readSession();
      if (session !== undefined) await openStudyOf(session.email);
      if (!active) return;
      setState(
        session === undefined ? { status: 'signed out' } : { status: 'signed in', ...session },
      );
    }
    void readStart();
    return () => {
      active = false;
    };
  }, [openStudyOf]);

  async function keep(session: StoredSession) {
    await writeSession(session);
    setState({ status: 'signed in', ...session });
  }

  async function changeEmail(email: string) {
    if (state.status !== 'signed in') return;
    // The study and the answers stay with the account, whose address they name.
    await followAddress(state.email, email);
    await writeSession({ token: state.token, email });
    moveLearner(state.email, email);
    setState({ status: 'signed in', token: state.token, email });
  }

  async function signOut() {
    // The learner never waits for the server, which may be slow or out of reach.
    const ended =
      state.status === 'signed in' && url !== undefined
        ? signOutAtApi(send, url, state.token)
        : undefined;
    await clearSession();
    setState({ status: 'signed out' });
    await ended;
  }

  return (
    <AccountContext
      value={{
        state,
        apiUrl: url,
        testing: test !== undefined,
        fetch: send,
        keep,
        signOut,
        changeEmail,
      }}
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
