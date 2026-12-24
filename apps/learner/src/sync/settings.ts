// The learner's settings as the sync carries them between devices
// (SWR-API-068): the interface language, the secondary language (D-117) and
// the read-aloud speed, with the time of their last change on this device.
import type { SettingsSnapshot } from '@teoriproffs/local-store';
import Storage from 'expo-sqlite/kv-store';

import { isLanguage, type Language } from '../i18n/languages';
import { readAloudSpeeds, readSpeed, writeSpeed, type ReadAloudSpeed } from '../readAloud/speed';

import { noteChange } from './changes';

const changedAtKey = 'settingsChangedAt';

/** When the learner last changed a setting on this device or another, or null before any change. */
function changedAt(): number | null {
  const stored = Storage.getItemSync(changedAtKey);
  return stored === null ? null : Number(stored);
}

/** Notes that the learner changed a setting now, so that the sync takes it to the other devices. */
export function markSettingsChanged(): void {
  Storage.setItemSync(changedAtKey, String(Date.now()));
  noteChange();
}

/** The settings to send, or null when the learner has changed none. */
export function localSettings(languages: {
  language: Language;
  secondary: Language | undefined;
}): SettingsSnapshot | null {
  const at = changedAt();
  if (at === null) return null;
  return {
    values: {
      interfaceLanguage: languages.language,
      secondaryLanguage: languages.secondary ?? null,
      readAloudSpeed: readSpeed(),
    },
    changedAt: at,
  };
}

/** The settings that another device changed later, as far as this version of the app knows them. */
export interface SyncedSettings {
  language: Language | undefined;
  /** Null when the learner chose no secondary language, and undefined when the value is unknown. */
  secondary: Language | null | undefined;
  speed: ReadAloudSpeed | undefined;
}

/**
 * Reads the settings that came from another device, keeping only values
 * that this version of the app knows, and keeps their time of change.
 */
export function takeSettings(snapshot: SettingsSnapshot): SyncedSettings {
  const { interfaceLanguage, secondaryLanguage, readAloudSpeed } = snapshot.values;
  const speed = readAloudSpeeds.find((known) => known === readAloudSpeed);
  if (speed !== undefined) writeSpeed(speed);
  Storage.setItemSync(changedAtKey, String(snapshot.changedAt));
  return {
    language: isLanguage(interfaceLanguage) ? interfaceLanguage : undefined,
    secondary:
      secondaryLanguage === null
        ? null
        : isLanguage(secondaryLanguage)
          ? secondaryLanguage
          : undefined,
    speed,
  };
}
