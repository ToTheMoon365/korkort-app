// The colours of the settings (S24) and of the pages behind their rows, as
// settings.js in docs/06-ux/mockups/src/home draws them (D-207). The settings
// belong to no part, so their tiles have no part's colour: soft linen, with the
// things on it in white and in the app's blue. Their head is Home's.
import { progressColours, type PartColours } from '../home/parts';

/** The linen of the tiles. */
export const linen: PartColours = {
  tint: '#f4efe6',
  pill: '#e7dfd1',
  line: '#c3b7a2',
  ink: '#574b39',
};

/** The blues of the things on the tiles. */
export const blues = {
  pale: '#d6e6f7',
  light: '#9cc3ec',
  mid: '#5f95d1',
  deep: '#2f659f',
  ink: '#1b3a60',
} as const;

/** The tag beside the back button and the chevrons of the rows, in the blue of the head. */
export const settingsColours = { pill: progressColours.pill, ink: progressColours.ink } as const;
