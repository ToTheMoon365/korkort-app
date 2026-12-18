// A still picture of a sent email, beside the links of the sign-in's first
// step: an envelope that flies a little askew over a soft hill with contour
// lines as on the wave. It is our own drawing, in the soft colours of the
// brand on the milk white page, with the navy ink of the text for its lines.
import Svg, { Circle, ClipPath, Defs, Ellipse, G, Path, Rect } from 'react-native-svg';

import { brandColours, colours } from '../design/tokens';

/**
 * The box of the drawings of the sign-in, the sent email of S02 and the
 * opened one of S03: its left and top edges, its width and its height.
 */
const mailBox = { left: 40, top: 14, width: 160, height: 130 } as const;

/** The width of a picture of the sign-in divided by its height. */
export const mailPictureRatio = mailBox.width / mailBox.height;

/** The view box of a picture of the sign-in. */
export const mailViewBox = `${String(mailBox.left)} ${String(mailBox.top)} ${String(mailBox.width)} ${String(mailBox.height)}`;

/** How far the envelope leans, in degrees: up towards the end edge, as it flies off. */
const lean = -10;

/** The ink of the lines, and their width in the drawing. */
export const mailInk = colours.text;
export const mailLine = 2.5;
const ink = mailInk;
const line = mailLine;

/**
 * The ground of both pictures: a soft hill with contour lines as on the wave,
 * a small ring above it and a dot beside it. Each picture names its own clip,
 * since S02 and S03 show at the same time while one hands over to the other.
 */
export function MailGround({ clip }: { clip: string }) {
  return (
    <>
      <Defs>
        <ClipPath id={clip}>
          <Path d={hill} />
        </ClipPath>
      </Defs>
      <Path d={hill} fill={brandColours.cardShade} />
      <G clipPath={`url(#${clip})`} fill="none" stroke={brandColours.line} strokeWidth={1.5}>
        <Path d="M30 120C70 102 100 124 140 112C170 104 190 118 210 110" />
        <Path d="M30 134C72 116 104 140 142 128C172 120 192 134 212 126" />
      </G>
      <Circle cx={184} cy={26} r={4.5} fill="none" stroke={brandColours.contour} strokeWidth={2} />
      <Circle cx={192} cy={112} r={3} fill={brandColours.person} />
    </>
  );
}

/** The picture at a width, as high as its drawing is. Screen readers pass over it. */
export function SentMail({ width }: { width: number }) {
  return (
    <Svg width={width} height={width / mailPictureRatio} viewBox={mailViewBox} testID="sent-mail">
      <MailGround clip="sent-mail-hill" />
      <Ellipse cx={124} cy={134} rx={34} ry={4} fill={ink} opacity={0.08} />
      <G transform={`rotate(${String(lean)} 122 72)`}>
        <Rect
          transform="translate(76 42)"
          width={92}
          height={62}
          rx={8}
          fill={brandColours.card}
          stroke={ink}
          strokeWidth={line}
        />
        <G stroke={brandColours.contour} strokeWidth={2} strokeLinecap="round">
          <Path d="M80 101L111 74" />
          <Path d="M164 101L133 74" />
        </G>
        <Path
          d="M80 46L122 78L164 46"
          fill="none"
          stroke={ink}
          strokeWidth={line}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </G>
    </Svg>
  );
}

const hill =
  'M50 86C44 50 78 20 120 20C162 20 196 46 194 86C192 122 160 142 120 140C80 138 56 120 50 86Z';
