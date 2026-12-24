// The colours of Framsteg (S16, S48), as progress.js in
// docs/06-ux/mockups/src/home draws it (D-200): the blue of Home's head, a
// stronger blue for what the page draws in it, and the pale green of the field
// where the curve reaches the pass mark.
import { progressColours } from '../home/parts';

export const progressLook = {
  ...progressColours,
  /** The curve, its last dot and the numbers of the steps, at 3 to 1 or more on white. */
  mark: '#3b6ea8',
  /** The field of the curve from the pass mark up. */
  passField: '#e4f3e9',
} as const;
