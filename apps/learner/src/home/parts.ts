// The parts of the app behind the doors of Home (D-148, D-154, D-163), with
// the colours of home.js in docs/06-ux/mockups/src/home. Each part has a colour
// of its own, which no other part shares, and its door, its page and every
// page under it follow that colour.
import type { Href } from 'expo-router';

import { bookColours } from '../book/bookColours';

/**
 * The parts in the order of their doors on Home (D-163): Din plan, then what
 * to learn, what to practise, what to test and try, and last the drives.
 */
export const parts = ['plan', 'book', 'signs', 'practice', 'exam', 'sim', 'drive'] as const;
export type Part = (typeof parts)[number];

/** The parts whose pages the app does not have yet, whose doors open S42 (D-161, D-163). */
const partsUnderDevelopment = ['sim', 'drive'] as const;
export type PartUnderDevelopment = (typeof partsUnderDevelopment)[number];

export function isUnderDevelopment(part: string): part is PartUnderDevelopment {
  return (partsUnderDevelopment as readonly string[]).includes(part);
}

/**
 * A part's colours: `tint` is its soft colour, `pill` the tag with its name,
 * `line` its drawn lines and dots, and `ink` writes on the tint and the tag
 * at 4.5 to 1 or more.
 */
export interface PartColours {
  tint: string;
  pill: string;
  line: string;
  ink: string;
}

/** The colours of the parts other than Din plan, whose green deepens (`planColours`). */
export const partColours: Readonly<Record<Exclude<Part, 'plan'>, PartColours>> = {
  book: {
    tint: bookColours.tint,
    pill: bookColours.pill,
    line: bookColours.line,
    ink: bookColours.ink,
  },
  exam: { tint: '#efe8fc', pill: '#e3d9f9', line: '#ab98e3', ink: '#523f8f' },
  sim: { tint: '#fde5dc', pill: '#fbd5c7', line: '#ec9a80', ink: '#93402b' },
  signs: { tint: '#fbf0c6', pill: '#f5e2a0', line: '#dcb63f', ink: '#6b5212' },
  drive: { tint: '#e2edfb', pill: '#d3e3f8', line: '#8fb3e3', ink: '#24507f' },
  practice: { tint: '#ddf2f4', pill: '#c4e8ec', line: '#5cb8c4', ink: '#165c66' },
};

/** The colours of Framsteg, which the head of Home opens: the blue of that head (D-200). */
export const progressColours: PartColours = {
  tint: '#dfeaf7',
  pill: '#c9dcf2',
  line: '#6f9bcf',
  ink: '#1b3a60',
};

const greenStart: PartColours = {
  tint: '#eff8f1',
  pill: '#ddf0e3',
  line: '#a9d9b6',
  ink: '#1f5e34',
};
const greenEnd: PartColours = { tint: '#cbe9d4', pill: '#aedcbc', line: '#4caa68', ink: '#18512d' };

/**
 * Din plan's green, the colour of progress, which deepens as the learner
 * comes closer to provklar: light at the start, and with more contrast the
 * further the learner has come (`share`, from 0 to 1). The road of the plan
 * has colours of its own (`roadColours`, D-163).
 */
export function planColours(share: number): PartColours {
  const at = Math.min(1, Math.max(0, share));
  return {
    tint: mixColours(greenStart.tint, greenEnd.tint, at),
    pill: mixColours(greenStart.pill, greenEnd.pill, at),
    line: mixColours(greenStart.line, greenEnd.line, at),
    ink: mixColours(greenStart.ink, greenEnd.ink, at),
  };
}

/** The colours of a part, with Din plan's green at `share`. */
export function coloursOf(part: Part, share = 0): PartColours {
  return part === 'plan' ? planColours(share) : partColours[part];
}

/**
 * Where a door leads (D-161, D-163): Din plan to S32, Teorikunskap to S39,
 * and Övning to the choice of what to practise (S06), Prov to the start of an
 * exam (S11) and Vägmärken to the road signs (S18) as the app has them, until
 * S43, S33 and the designed S18 are built, and the parts whose pages the app
 * does not have yet to S42.
 */
export function doorTarget(part: Part): Href {
  switch (part) {
    case 'plan':
      return '/plan';
    case 'practice':
      return '/practice';
    case 'book':
      return '/book';
    case 'exam':
      return '/exam';
    case 'signs':
      return '/signs';
    default:
      return { pathname: '/soon', params: { part } };
  }
}

/** A colour between `from` and `to`, both as #rrggbb, at `at` from 0 to 1. */
export function mixColours(from: string, to: string, at: number): string {
  const channels = (hex: string) =>
    [1, 3, 5].map((index) => parseInt(hex.slice(index, index + 2), 16));
  const a = channels(from);
  const b = channels(to);
  return `#${a
    .map((value, index) =>
      Math.round(value + ((b[index] ?? value) - value) * at)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
}
