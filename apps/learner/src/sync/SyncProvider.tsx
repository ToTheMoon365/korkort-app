// Starts the sync with the API while the learner is signed in (WP-026). The
// sync itself, the upload, the changes from other devices and the reports,
// is the store's syncWithApi (@teoriproffs/local-store). Study never waits for
// it, so the app works the same without a connection (SWR-APP-130).
import {
  deviceEntitlements,
  devicePurchases,
  endedAccess,
  httpConnection,
  syncWithApi,
  type Database,
  type DeviceEntitlement,
  type DevicePurchase,
  type EndedAccess,
  type SettingsPort,
} from '@teoriproffs/local-store';
import { useRouter } from 'expo-router';
import { createContext, use, useEffect, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { AppState, StyleSheet } from 'react-native';

import { useAccount } from '../account/AccountProvider';
import { usePackageName } from '../content/packageNames';
import { dateOf } from '../dates';
import { AppText } from '../design/AppText';
import { Fit } from '../design/fit';
import { Sheet } from '../design/Sheet';
import { useWindowTurn } from '../design/windowTurn';
import { useLanguage } from '../i18n/LanguageProvider';
import { useStore } from '../store/StoreProvider';

import { noteSynced, onBehindPages, onChange } from './changes';
import { localProfile, takeProfile } from './profile';
import { localSettings, takeSettings } from './settings';

/** How often the app syncs while it is in the foreground (SWR-APP-086). */
const syncIntervalMs = 25_000;

/** How long the app waits after a change, to take the answers given in a row together. Within 5 seconds (SWR-APP-086). */
const changeDelayMs = 2_000;

/** What the last sync gave of the account itself, as the device keeps it. */
interface AccountFacts {
  /** The entitlements, which decide the access to a package (SWR-APP-100). */
  entitlements: readonly DeviceEntitlement[];
  /** The access that has gone since the device had it (SWR-APP-348). */
  ended: readonly EndedAccess[];
  /** The purchases of the account, the latest first (SWR-APP-332). */
  purchases: readonly DevicePurchase[];
}

/** Reads the facts of the account in the store. */
function accountIn(db: Database): AccountFacts {
  return {
    entitlements: deviceEntitlements(db),
    ended: endedAccess(db),
    purchases: devicePurchases(db),
  };
}

interface SyncState {
  /**
   * Grows each time a sync brings answers or settings from another device,
   * each time the app changes the study behind the pages (changes.ts), and
   * when the learner comes back to the app on a new day, so that screens read
   * the store again.
   */
  revision: number;
  account: AccountFacts;
  /**
   * Whether the first sync of the signed-in session has ended, or could not
   * run, so that the access of the account is known. The sign-in waits for
   * it before it shows a locked function (SWR-APP-152).
   */
  checked: boolean;
  /**
   * Syncs at once, or after the sync that runs now, and says whether the API
   * answered. A purchase opens the package with it, and a learner who
   * restores one asks for it (S28).
   */
  syncNow: () => Promise<boolean>;
}

const SyncContext = createContext<SyncState>({
  revision: 0,
  account: { entitlements: [], ended: [], purchases: [] },
  checked: false,
  syncNow: () => Promise.resolve(false),
});

/** The facts read now, or those that the pages already have when nothing has changed. */
function unlessSame(read: AccountFacts): (current: AccountFacts) => AccountFacts {
  return (current) => (JSON.stringify(current) === JSON.stringify(read) ? current : read);
}

/**
 * Syncs while the learner is signed in and the API's address is known:
 *
 * - at once after sign-in and when the app starts, which restores the
 *   learner's data on a new device (SWR-APP-085);
 * - 2 seconds after a new answer, a submitted exam or a changed setting,
 *   and every 25 seconds while the app is in the foreground (SWR-APP-086);
 * - at once when the app returns to the foreground (SWR-APP-087).
 *
 * Only one sync runs at a time, and a sync asked for meanwhile runs after
 * it. When an access ended since the last sync, the learner is told
 * (SWR-APP-144). The entitlements of the last sync go to the access check
 * (SWR-APP-100). When another account's study shows (D-192), the pages read
 * it from the start.
 */
export function SyncProvider({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const router = useRouter();
  const packageName = usePackageName();
  const db = useStore();
  const { state, apiUrl, fetch } = useAccount();
  const languages = useLanguage();
  const [revision, setRevision] = useState(0);
  const [ended, setEnded] = useState<string[]>([]);
  const [account, setAccount] = useState(() => accountIn(db));
  // The store whose study shows, which changes when another account signs in.
  const [shown, setShown] = useState(db);
  if (shown !== db) {
    setShown(db);
    setAccount(accountIn(db));
    setRevision((current) => current + 1);
  }
  // The session whose first sync has ended.
  const [checkedToken, setCheckedToken] = useState<string>();
  const endedShows = useWindowTurn(ended.length > 0);

  useEffect(
    () =>
      onBehindPages(() => {
        setAccount(unlessSame(accountIn(db)));
        setRevision((current) => current + 1);
      }),
    [db],
  );

  // A new day changes what the pages say, such as today's session, also when
  // the app has been open in the background since yesterday (SWR-APP-300).
  useEffect(() => {
    let day = dateOf(new Date());
    const appState = AppState.addEventListener('change', (next) => {
      const today = dateOf(new Date());
      if (next !== 'active' || today === day) return;
      day = today;
      setRevision((current) => current + 1);
    });
    return () => {
      appState.remove();
    };
  }, []);

  // The sync runs outside rendering, so it reads the current languages here.
  const latest = useRef(languages);
  useEffect(() => {
    latest.current = languages;
  });

  const token = state.status === 'signed in' ? state.token : undefined;
  const email = state.status === 'signed in' ? state.email : undefined;
  /** The sync of the session, or undefined while nobody is signed in. */
  const runSync = useRef<() => Promise<boolean>>(undefined);

  useEffect(() => {
    if (token === undefined || email === undefined || apiUrl === undefined) return;
    const connection = httpConnection({ apiUrl, token, fetch });
    const signedInAs = email;
    // The answers of the first questions follow the account (SWR-APP-154).
    const profile: SettingsPort = {
      local: () => localProfile(signedInAs),
      apply: (snapshot) => {
        takeProfile(snapshot, signedInAs);
      },
    };
    // Changed by the timers and the cleanup, which the compiler does not follow.
    const flags = { stopped: false, again: false };
    let running: Promise<boolean> | undefined;
    let changeTimer: ReturnType<typeof setTimeout> | undefined;
    let foreground = AppState.currentState !== 'background';

    async function syncOnce(store: Database): Promise<boolean> {
      const taken = { settings: false };
      const settings: SettingsPort = {
        local: () => localSettings(latest.current),
        apply: (snapshot) => {
          latest.current.adopt(takeSettings(snapshot));
          taken.settings = true;
        },
      };
      const outcome = await syncWithApi(store, connection, settings, Date.now, profile);
      noteSynced();
      if (flags.stopped) return false;
      setAccount(unlessSame(accountIn(store)));
      if (outcome.received > 0 || taken.settings) setRevision((current) => current + 1);
      if (outcome.endedPackages.length > 0) {
        setEnded((current) => [...new Set([...current, ...outcome.endedPackages])]);
      }
      return outcome.completed;
    }

    /** Syncs, and again while a sync was asked for meanwhile. Says whether the last one got its answer. */
    async function syncAll(): Promise<boolean> {
      try {
        let answered = await syncOnce(db);
        while (askedAgain()) answered = await syncOnce(db);
        return answered;
      } catch {
        // An answer that the store cannot read ends this sync, and the next one tries again.
        return false;
      } finally {
        running = undefined;
        if (!flags.stopped) setCheckedToken(token);
      }
    }

    function run(): Promise<boolean> {
      if (running === undefined) running = syncAll();
      else flags.again = true;
      return running;
    }

    /** Whether a sync was asked for while one ran, and forgets the request. */
    function askedAgain(): boolean {
      const asked = flags.again && !flags.stopped;
      flags.again = false;
      return asked;
    }

    runSync.current = run;
    void run();
    const interval = setInterval(() => {
      if (foreground) void run();
    }, syncIntervalMs);
    const appState = AppState.addEventListener('change', (next) => {
      foreground = next === 'active';
      if (foreground) void run();
    });
    const stopListening = onChange(() => {
      changeTimer ??= setTimeout(() => {
        changeTimer = undefined;
        void run();
      }, changeDelayMs);
    });
    return () => {
      flags.stopped = true;
      runSync.current = undefined;
      clearInterval(interval);
      clearTimeout(changeTimer);
      appState.remove();
      stopListening();
    };
  }, [db, token, email, apiUrl, fetch]);

  const names = ended.map(packageName);

  return (
    <SyncContext
      value={{
        revision,
        account,
        // Without a server there is nothing to sync, so the access is known.
        checked: token !== undefined && (apiUrl === undefined || checkedToken === token),
        syncNow: () => runSync.current?.() ?? Promise.resolve(false),
      }}
    >
      {children}
      <Fit>
        <Sheet
          open={endedShows}
          onClose={() => {
            setEnded([]);
          }}
          title={t('sync.endedTitle')}
          action={{
            label: t('sync.ok'),
            onPress: () => {
              setEnded([]);
            },
            testID: 'access-ended-ok',
          }}
          quiet={{
            label: t('lock.seeWholeWay'),
            onPress: () => {
              setEnded([]);
              router.push('/purchase');
            },
            testID: 'access-ended-whole-way',
          }}
          testID="access-ended"
        >
          <AppText style={styles.ended}>
            {t('sync.accessEnded', { package: names.join(', ') })}
          </AppText>
        </Sheet>
      </Fit>
    </SyncContext>
  );
}

/** Grows when the study in the store changed behind the pages, or the day did. Screens that read the store read it again. */
export function useSyncRevision(): number {
  return use(SyncContext).revision;
}

/** The entitlements of the last sync, by package. */
export function useEntitlements(): readonly DeviceEntitlement[] {
  return use(SyncContext).account.entitlements;
}

/** The access that has gone since the device had it, by package. */
export function useEndedAccess(): readonly EndedAccess[] {
  return use(SyncContext).account.ended;
}

/** The purchases of the account, the latest first (SWR-APP-332). */
export function usePurchases(): readonly DevicePurchase[] {
  return use(SyncContext).account.purchases;
}

/**
 * Whether the access of the signed-in account is known: its first sync since
 * the sign-in or the start has ended, or the build has no API to sync with.
 */
export function useAccessChecked(): boolean {
  return use(SyncContext).checked;
}

/** Syncs at once, and says whether the API answered. */
export function useSyncNow(): () => Promise<boolean> {
  return use(SyncContext).syncNow;
}

const styles = StyleSheet.create({
  ended: {
    marginTop: 6,
  },
});
