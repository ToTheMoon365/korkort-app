// The brand mark of Kortklar (D-130): a driving licence card with a green
// check, which says that the card is ready. It shows no vehicle, because the
// app is for every licence (D-129). The shapes lie in a box of 1024 by 1024.
import type { ReactNode } from 'react';
import { Circle, ClipPath, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { brandColours } from './tokens';

/** The view box of the mark, a box of 1024 by 1024. */
export const markViewBox = '0 0 1024 1024';

/**
 * The highest point of the turned card, its upper right corner with the
 * edge, as a share of the mark's size from the top of the box. Above it, the
 * box is empty, so a screen can place the card itself close to a shape.
 */
export const markCardTop = 211 / 1024;

/**
 * The green badge on the lower right corner of the card, and the check on it.
 * It is small enough that the card leads and large enough to read at once.
 */
export const markBadge = {
  cx: 772,
  cy: 648,
  r: 112,
  /** The white ring around the badge, which sets it off the background. */
  ringR: 122,
  check: 'M720 649 L758 687 L828 612',
  checkWidth: 33,
  /** The length of the check's two strokes, rounded up. */
  checkLength: 157,
} as const;

/**
 * The licence card, turned by 10 degrees, with a photo and three lines of
 * text. The rectangles are placed with translate, because the types of
 * react-native-svg mark the x and y of Rect as deprecated. A gloss, such as
 * the hologram shimmer of the launch screen, is drawn in the card's own
 * coordinates and clipped to the card.
 */
export function MarkCard({ gloss }: { gloss?: ReactNode }) {
  return (
    <>
      <Defs>
        <LinearGradient id="mark-card" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={brandColours.card} />
          <Stop offset="1" stopColor={brandColours.cardShade} />
        </LinearGradient>
        <ClipPath id="mark-card-clip">
          <Rect transform="translate(169 259)" width={664} height={418} rx={52} />
        </ClipPath>
      </Defs>
      <G transform="rotate(-10 501 459)">
        <Rect
          transform="translate(169 259)"
          width={664}
          height={418}
          rx={52}
          fill="url(#mark-card)"
          stroke={brandColours.cardEdge}
          strokeWidth={4}
        />
        <Rect
          transform="translate(221 317)"
          width={196}
          height={246}
          rx={28}
          fill={brandColours.photo}
        />
        <Circle cx={319} cy={409} r={50} fill={brandColours.person} />
        <Path d="M241 563 C251 489 387 489 397 563 Z" fill={brandColours.person} />
        <Path
          d="M483 357 H747 M483 423 H667 M483 489 H707"
          stroke={brandColours.line}
          strokeWidth={36}
          strokeLinecap="round"
        />
        {gloss !== undefined && <G clipPath="url(#mark-card-clip)">{gloss}</G>}
      </G>
    </>
  );
}
