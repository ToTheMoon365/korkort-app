// A still picture of the email with the code, beside the title of the
// sign-in's second step: an opened envelope on the same soft hill as the sent
// one of the first step, with the letter half out of it. On the letter, six
// stars in one row stand for the code, with a little air between them and at
// the letter's edges. It is our own drawing, in the soft colours of the brand on the
// milk white page, with the navy ink of the text for its lines.
import Svg, { Ellipse, G, Path, Rect } from 'react-native-svg';

import { brandColours, colours } from '../design/tokens';

import { MailGround, mailInk, mailLine, mailPictureRatio, mailViewBox } from './SentMail';

/** How far the envelope leans, in degrees: a little, as the sent one of S02 does. */
const lean = -6;

/** The letter: where it stands and how wide it is, so that six stars fit on it with air around them. */
const letter = { x: 88, y: 30, width: 68 } as const;

/** Where the stars stand on the letter, one row of six centred on it, and how large each is. */
const starsAt = { y: 57, first: 96.5, step: 10.2, radius: 2.7 } as const;

/** A star of three strokes, as a password field shows a hidden digit. */
function star(x: number, y: number, radius: number): string {
  return [90, 30, 150]
    .map((degrees) => {
      const dx = radius * Math.cos((degrees * Math.PI) / 180);
      const dy = radius * Math.sin((degrees * Math.PI) / 180);
      return `M${(x - dx).toFixed(2)} ${(y - dy).toFixed(2)}L${(x + dx).toFixed(2)} ${(y + dy).toFixed(2)}`;
    })
    .join('');
}

const stars = Array.from({ length: 6 }, (_, index) =>
  star(starsAt.first + index * starsAt.step, starsAt.y, starsAt.radius),
).join('');

/** The picture at a width, as high as its drawing is. Screen readers pass over it. */
export function OpenMail({ width }: { width: number }) {
  return (
    <Svg width={width} height={width / mailPictureRatio} viewBox={mailViewBox} testID="open-mail">
      <MailGround clip="open-mail-hill" />
      <Ellipse cx={122} cy={127} rx={44} ry={3.5} fill={mailInk} opacity={0.08} />
      <G transform={`rotate(${String(lean)} 122 96)`}>
        {/* The open flap and the inside of the envelope, behind the letter. */}
        <Path
          d="M77 70L122 34L167 70Z"
          fill={brandColours.photo}
          stroke={mailInk}
          strokeWidth={mailLine}
          strokeLinejoin="round"
        />
        <Rect
          transform="translate(76 66)"
          width={92}
          height={58}
          rx={8}
          fill={brandColours.photo}
          stroke={mailInk}
          strokeWidth={mailLine}
        />
        {/* The letter, with a line of text and the code as stars. */}
        <Rect
          transform={`translate(${String(letter.x)} ${String(letter.y)})`}
          width={letter.width}
          height={80}
          rx={6}
          fill={brandColours.card}
          stroke={mailInk}
          strokeWidth={mailLine}
        />
        <Path d="M98 42H122" stroke={brandColours.contour} strokeWidth={3} strokeLinecap="round" />
        <Path d={stars} stroke={colours.accent} strokeWidth={2} strokeLinecap="round" />
        {/* The front of the envelope, which holds the lower half of the letter. */}
        <Path
          d="M76 70L122 98L168 70V116Q168 124 160 124H84Q76 124 76 116Z"
          fill={brandColours.card}
          stroke={mailInk}
          strokeWidth={mailLine}
          strokeLinejoin="round"
        />
        <G stroke={brandColours.contour} strokeWidth={2} strokeLinecap="round">
          <Path d="M81 119L110 102" />
          <Path d="M163 119L134 102" />
        </G>
      </G>
    </Svg>
  );
}
