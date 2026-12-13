// Starts the sync with the API while the learner is signed in (WP-026). The
// sync itself, the upload, the changes from other devices and the reports,
// is the store's syncWithApi (@kortklar/local-store). Study never waits for
// it, so the app works the same without a connection (SWR-APP-130).
import {
  httpConnection,
  syncWithApi,
  type Database,
  type SettingsPort,
} from '@kortklar/local-store';
import * as SecureStore from 'expo-secure-store';
import { createContext, use, useEffect, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { AppState, Modal, StyleSheet, View } from 'react-native';

import { useAccount } from '../account/AccountProvider';
import { AppText } from '../design/AppText';
import { Button } from '../design/Button';
import { colours, radius, spacing } from '../design/tokens';
import { useLanguage } from '../i18n/LanguageProvider';
import { useStore } from '../store/StoreProvider';

import { onChange } from './changes';
import { localSettings, takeSettings } from './settings';

/** How often the app syncs while it is in the foreground (SWR-APP-086). */
const syncIntervalMs = 25_000;

/** How long the app waits after a change, to take the answers given in a row together. Within 5 seconds (SWR-APP-086). */
const changeDelayMs = 2_000;

/**
 * The address of the account whose data the store holds, once a sync has
 * completed. It stays in secure storage, like the session (PD-001).
 */
const ownerKey = 'sync.account';

/**
 * Whether the store may sync with the account: the store holds no other
 * account's data. The answers on a device go only to the account that the
 * device first synced with, and never to another learner's account.
 */
async function mayUse(email: string): Promise<boolean> {
  const owner = await SecureStore.getItemAsync(ownerKey);
  return owner === null || owner === email;
}

interface SyncState {
  /** Grows each time a sync brings answers or settings from another device, so that screens read the store again. */
  revision: number;
}

const SyncContext = createContext<SyncState>({ revision: 0 });

/** The interface texts that name the packages whose access can end. */
const packageNames = { 'se-b': 'packageNames.carB' } as const;

function isNamed(packageId: string): packageId is keyof typeof packageNames {
  return packageId in packageNames;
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
 * (SWR-APP-144).
 */
export function SyncProvider({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const db = useStore();
  const { state, apiUrl, fetch } = useAccount();
  const languages = useLanguage();
  const [revision, setRevision] = useState(0);
  const [ended, setEnded] = useState<string[]>([]);

  // The sync runs outside rendering, so it reads the current languages here.
  const latest = useRef(languages);
  useEffect(() => {
    latest.current = languages;
  });

  const token = state.status === 'signed in' ? state.token : undefined;
  const email = state.status === 'signed in' ? state.email : undefined;

  useEffect(() => {
    if (token === undefined || email === undefined || apiUrl === undefined) return;
    const connection = httpConnection({ apiUrl, token, fetch });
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
      const outcome = await syncWithApi(store, connection, settings, Date.now);
      if (flags.stopped || email === undefined) return;
      if (outcome.completed && !flags.owner) {
        await SecureStore.setItemAsync(ownerKey, email);
        flags.owner = true;
      }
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

  const names = ended.map((packageId) =>
    isNamed(packageId) ? t(packageNames[packageId]) : packageId,
  );

  return (
    <SyncContext value={{ revision }}>
      {children}
      <Modal
        visible={ended.length > 0}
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

/** Grows when a sync brought answers or settings from another device. Screens that read the store read it again. */
export function useSyncRevision(): number {
  return use(SyncContext).revision;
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
