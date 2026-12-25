// The colours of the page of a tester (S50), as settings.js in
// docs/06-ux/mockups/src/home draws it (D-207): the linen of the settings in
// the head, and orange, the colour of the cone, for what is changed.
import type { FieldColours } from '../home/headField';
import { linen } from '../settings/settingsLook';

/** The head of the page: linen, with its contour lines. */
export const testerHead: FieldColours = { field: '#ebe2d2', line: '#f6efe3' };

/** The tag beside the back button. */
export const testerTag = { pill: '#f8f2e8', ink: linen.ink } as const;

/** What is changed: the tag on Home and at the moment of now, its number, and the line of a row. */
export const changed = {
  tint: '#fde8d6',
  ink: '#7d3a10',
  mark: '#bd5212',
  line: '#a4460f',
} as const;
