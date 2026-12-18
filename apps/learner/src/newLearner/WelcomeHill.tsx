import Svg, { Circle, ClipPath, Defs, Ellipse, G, Path, Rect } from 'react-native-svg';

import { brandColours } from '../design/tokens';

/** The box of the hill, as new-learner-flow-v2.png draws it on a screen 393 dp wide. */
export const hillBox = { width: 353, height: 310 } as const;
/** Where the large card stands on the hill, in the hill's box. */
export const hillCard = { x: (353 - 290) / 2, y: 36, width: 290 } as const;

const hill =
  'M24 236 C20 172 90 122 176 122 C264 122 334 170 330 236 C326 288 262 302 176 302 C92 302 28 288 24 236 Z';

const { blue, sky, pink, gold, cyan } = brandColours.confetti;
/** A few pieces of confetti round the card: rings, dots and strips, each with its place, size or turn. */
const confetti = [
  ['ring', 34, 44, 5, blue],
  ['dot', 322, 34, 4, sky],
  ['strip', 302, 112, 30, pink],
  ['strip', 46, 128, -25, gold],
  ['dot', 334, 176, 3, cyan],
  ['ring', 20, 206, 4, pink],
  ['strip', 196, 14, 60, blue],
  ['dot', 112, 20, 3, gold],
  ['ring', 268, 18, 3.5, cyan],
] as const;
/** More confetti for the end of S31, when the card is ready. */
const moreConfetti = [
  ['strip', 150, 8, -40, sky],
  ['dot', 236, 30, 3.5, pink],
  ['ring', 336, 92, 4, gold],
  ['strip', 18, 86, 70, cyan],
  ['dot', 70, 64, 2.5, blue],
  ['strip', 340, 214, -15, blue],
] as const;

/**
 * The soft hill on which the learner's large card stands when the app
 * welcomes a new learner (S31, D-140), with contour lines as on the brand
 * wave, the card's shadow and a few pieces of confetti in the brand's
 * colours, and more of them at the end. The card itself flies from here into
 * the ring beside the title of the questions, and back to the end's hill, so
 * the screen draws it over the hill (NewLearner.tsx).
 */
export function WelcomeHill({ width, more = false }: { width: number; more?: boolean }) {
  return (
    <Svg
      width={width}
      height={(width * hillBox.height) / hillBox.width}
      viewBox={`0 0 ${String(hillBox.width)} ${String(hillBox.height)}`}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Defs>
        <ClipPath id="welcome-hill">
          <Path d={hill} />
        </ClipPath>
      </Defs>
      <Path d={hill} fill={brandColours.cardShade} />
      <G clipPath="url(#welcome-hill)" fill="none" stroke={brandColours.line} strokeWidth={1.5}>
        <Path d="M0 254 C70 230 120 262 190 244 C240 232 290 256 353 240" />
        <Path d="M0 280 C70 256 126 290 196 270 C246 258 296 282 353 266" />
      </G>
      <Ellipse cx={176} cy={262} rx={118} ry={7} fill={brandColours.shadow} opacity={0.07} />
      {(more ? [...confetti, ...moreConfetti] : confetti).map(([kind, x, y, size, colour]) =>
        kind === 'ring' ? (
          <Circle
            key={`${String(x)}-${String(y)}`}
            cx={x}
            cy={y}
            r={size}
            fill="none"
            stroke={colour}
            strokeWidth={2}
          />
        ) : kind === 'dot' ? (
          <Circle key={`${String(x)}-${String(y)}`} cx={x} cy={y} r={size} fill={colour} />
        ) : (
          <Rect
            key={`${String(x)}-${String(y)}`}
            transform={`translate(${String(x - 6)} ${String(y - 1.6)}) rotate(${String(size)} 6 1.6)`}
            width={12}
            height={3.2}
            rx={1.6}
            fill={colour}
          />
        ),
      )}
    </Svg>
  );
}
