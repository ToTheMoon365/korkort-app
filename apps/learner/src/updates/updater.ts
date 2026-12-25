// The app's side of the updates over the air (ADR-010). expo-updates never
// checks on its own (app.config.ts): the app asks the update server at each
// start, and downloads a new version only with the learner's consent, given
// for each update or once for all in the settings (D-125).
import Constants from 'expo-constants';
import * as Updates from 'expo-updates';

/** What the app needs of expo-updates, so that tests can stand in for it. */
export interface Updater {
  /** Whether the build loads updates: an APK with the API's https address, never Expo Go. */
  enabled: boolean;
  /** When the version that runs was made, or undefined in a build that loads no updates. */
  updatedAt: Date | undefined;
  /**
   * Whether the update server has another version for this app: a new
   * update, or a return to the APK's own code after a bad update.
   */
  check: () => Promise<boolean>;
  /** Downloads that version, which the app runs from its next start. */
  download: () => Promise<void>;
  /** Starts the app again with the downloaded version. */
  restart: () => Promise<void>;
}

/**
 * Whether the build loads updates, as its configuration says (app.config.ts).
 * Expo Go says of itself that it does, and then refuses to look for one.
 */
const loadsUpdates = Updates.isEnabled && Constants.expoConfig?.updates?.enabled !== false;

export const expoUpdater: Updater = {
  enabled: loadsUpdates,
  updatedAt: loadsUpdates ? (Updates.createdAt ?? undefined) : undefined,
  async check() {
    const result = await Updates.checkForUpdateAsync();
    return result.isAvailable || result.isRollBackToEmbedded;
  },
  async download() {
    await Updates.fetchUpdateAsync();
  },
  restart: () => Updates.reloadAsync(),
};
