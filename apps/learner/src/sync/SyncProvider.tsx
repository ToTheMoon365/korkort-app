// Starts the sync with the API while the learner is signed in (WP-026). The
// sync itself, the upload, the changes from other devices and the reports,
// is the store's syncWithApi (@kortklar/local-store). Study never waits for
// it, so the app works the same without a connection (SWR-APP-130).
import {
  deviceEntitlements,
  httpConnection,
  syncWithApi,
  type Database,
  type DeviceEntitlement,
  type SettingsPort,
} from '@kortklar/local-store';
import { createContext, use, useEffect, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { AppState, Modal, StyleSheet, View } from 'react-native';

import { useAccount } from '../account/AccountProvider';
import { usePackageName } from '../content/packageNames';
import { AppText } from '../design/AppText';
import { Button } from '../design/Button';
import { colours, radius, spacing } from '../design/tokens';
import { useWindowTurn } from '../design/windowTurn';
import { useLanguage } from '../i18n/LanguageProvider';
import { useStore } from '../store/StoreProvider';

import { onBehindPages, onChange } from './changes';
import { mayUse, markOwner } from './owner';
import { localProfile, takeProfile } from './profile';
import { localSettings, takeSettings } from './settings';

/** How often the app syncs while it is in the foreground (SWR-APP-086). */
const syncIntervalMs = 25_000;

/** How long the app waits after a change, to take the answers given in a row together. Within 5 seconds (SWR-APP-086). */
const changeDelayMs = 2_000;

interface SyncState {
  /**
   * Grows each time a sync brings answers or settings from another device, and
   * each time the app changes the study behind the pages (changes.ts), so that
   * screens read the store again.
   */
  revision: number;
  /** The entitlements of the last sync, which decide the access to a package (SWR-APP-100). */
  entitlements: readonly DeviceEntitlement[];
  /** Whether the store may hold the signed-in account's study, or undefined while the app checks or nobody is signed in. */
  owner: boolean | undefined;
  /**
   * Whether the first sync of the signed-in session has ended, or could not
   * run, so that the access of the account is known. The sign-in waits for
   * it before it shows a locked function (SWR-APP-152).
   */
  checked: boolean;
}

const SyncContext = createContext<SyncState>({
  revision: 0,
  entitlements: [],
  owner: undefined,
  checked: false,
});

/** The entitlements in the order of their packages, as one text, to see whether a sync changed them. */
function keyOf(entitlements: readonly DeviceEntitlement[]): string {
  return JSON.stringify(entitlements);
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
 * (SWR-APP-144). The entitlements of the last sync and whether the store
 * belongs to the signed-in account go to the access check (SWR-APP-100).
 */
export function SyncProvider({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const packageName = usePackageName();
  const db = useStore();
  const { state, apiUrl, fetch } = useAccount();
  const languages = useLanguage();
  const [revision, setRevision] = useState(0);
  const [ended, setEnded] = useState<string[]>([]);
  const [entitlements, setEntitlements] = useState(() => deviceEntitlements(db));
  const [owner, setOwner] = useState<{ email: string; may: boolean }>();
  // The session whose first sync has ended.
  const [checkedToken, setCheckedToken] = useState<string>();
  const endedShows = useWindowTurn(ended.length > 0);

  useEffect(
    () =>
      onBehindPages(() => {
        setRevision((current) => current + 1);
      }),
    [],
  );

  // The sync runs outside rendering, so it reads the current languages here.
  const latest = useRef(languages);
  useEffect(() => {
    latest.current = languages;
  });

  const token = state.status === 'signed in' ? state.token : undefined;
  const email = state.status === 'signed in' ? state.email : undefined;

  // Whether the store may hold the study of the account that is signed in.
  useEffect(() => {
    if (email === undefined) return;
    let active = true;
    void mayUse(email).then((may) => {
      if (active) setOwner({ email, may });
    });
    return () => {
      active = false;
    };
  }, [email]);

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
    const flags = { stopped: false, running: false, again: false, owner: false };
    let changeTimer: ReturnType<typeof setTimeout> | undefined;
    let foreground = AppState.currentState !== 'background';

    async function syncOnce(store: Database) {
      const taken = { settings: false };
      const settings: SettingsPort = {
        local: () => localSettings(latest.current),
        apply: (snapshot) => {
          latest.current.adopt(takeSettings(snapshot));
          taken.settings = true;
        },
      };
      const outcome = await syncWithApi(store, connection, settings, Date.now, profile);
      if (flags.stopped || email === undefined) return;
      if (outcome.completed && !flags.owner) {
        await markOwner(email);
        flags.owner = true;
        setOwner({ email, may: true });
      }
      const synced = deviceEntitlements(store);
      setEntitlements((current) => (keyOf(current) === keyOf(synced) ? current : synced));
      if (outcome.received > 0 || taken.settings) setRevision((current) => current + 1);
      if (outcome.endedPackages.length > 0) {
        setEnded((current) => [...new Set([...current, ...outcome.endedPackages])]);
      }
    }

    async function run() {
      if (flags.running) {
        flags.again = true;
        return;
      }
      flags.running = true;
      try {
        if (email === undefined || !(flags.owner || (await mayUse(email)))) return;
        await syncOnce(db);
        while (askedAgain()) await syncOnce(db);
      } catch {
        // An answer that the store cannot read ends this sync, and the next one tries again.
      } finally {
        flags.running = false;
        if (!flags.stopped) setCheckedToken(token);
      }
    }

    /** Whether a sync was asked for while one ran, and forgets the request. */
    function askedAgain(): boolean {
      const asked = flags.again && !flags.stopped;
      flags.again = false;
      return asked;
    }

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
        entitlements,
        owner: owner?.email === email ? owner?.may : undefined,
        // Without the API, as with the test server (D-137), there is nothing to sync, so the access is known.
        checked: token !== undefined && (apiUrl === undefined || checkedToken === token),
      }}
    >
      {children}
      <Modal
        visible={endedShows}
        transparent
        animationType="fade"
        onRequestClose={() => {
          setEnded([]);
        }}
      >
        <View style={styles.backdrop}>
          <View style={styles.notice} accessibilityViewIsModal>
            <AppText accessibilityRole="alert">
              {t('sync.accessEnded', { package: names.join(', ') })}
            </AppText>
            <Button
              label={t('sync.ok')}
              onPress={() => {
                setEnded([]);
              }}
            />
          </View>
        </View>
      </Modal>
    </SyncContext>
  );
}

/** Grows when the study in the store changed behind the pages. Screens that read the store read it again. */
export function useSyncRevision(): number {
  return use(SyncContext).revision;
}

/** The entitlements of the last sync, and whether the store may hold the signed-in account's study. */
export function useSyncedAccess(): Pick<SyncState, 'entitlements' | 'owner'> {
  const { entitlements, owner } = use(SyncContext);
  return { entitlements, owner };
}

/**
 * Whether the access of the signed-in account is known: its first sync since
 * the sign-in or the start has ended, or the build has no API to sync with.
 */
export function useAccessChecked(): boolean {
  return use(SyncContext).checked;
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    padding: spacing.l,
    backgroundColor: colours.overlay,
  },
  notice: {
    gap: spacing.m,
    padding: spacing.l,
    borderRadius: radius,
    backgroundColor: colours.background,
  },
});
