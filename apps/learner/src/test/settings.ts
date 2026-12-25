// Helpers for the settings (S24): the way in from the gear of Home, and the
// sheets of the rows.
import { expect } from '@jest/globals';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';

/** Waits until the settings stand still as themselves, and take touches (C57). */
async function settingsReady() {
  await waitFor(
    () => {
      expect(screen.getByTestId('settings-page')).toHaveProp('pointerEvents', 'auto');
    },
    { timeout: 4000 },
  );
}

/** Opens the settings from the gear of Home, out of which they grow. */
export async function openSettings() {
  await fireEvent.press(screen.getByTestId('settings'));
  await settingsReady();
}

/** Goes back from the settings, into Home when they grew out of it. */
export async function leaveSettings() {
  await fireEvent.press(screen.getByTestId('back-button'));
  await waitFor(() => {
    expect(screen.queryByTestId('settings-page')).toBeNull();
  });
}

/** The rows of the settings that open a sheet, with the sheet of each. */
const sheets = {
  'settings-licence': 'licence-sheet',
  'settings-level': 'level-sheet',
  'settings-language': 'language-sheet',
  'settings-secondary': 'secondary-sheet',
  'settings-speed': 'speed-sheet',
} as const;

/** Chooses an option in the sheet of a row, and closes the sheet with Klar. */
export async function choose(row: keyof typeof sheets, option: string) {
  await fireEvent.press(screen.getByTestId(row));
  await fireEvent.press(screen.getByTestId(option));
  await fireEvent.press(screen.getByTestId(`${sheets[row]}-done`));
  await waitFor(() => {
    expect(screen.queryByTestId(sheets[row])).toBeNull();
  });
}

/** What screen readers hear for a row, which is its name and what holds now, with plain spaces. */
export function rowSays(row: string): string {
  return String(screen.getByTestId(row).props.accessibilityLabel).replaceAll('\u00a0', ' ');
}
