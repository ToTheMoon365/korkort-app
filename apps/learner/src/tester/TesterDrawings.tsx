// The drawings of the page of a tester (S50), as settings.js in
// docs/06-ux/mockups/src/home draws them (D-207).
import Svg, {
  ClipPath,
  Defs,
  Ellipse,
  G,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';

import { Tile, useDrawingId } from '../home/PartDrawing';
import { Down } from '../settings/RowDrawings';
import { linen } from '../settings/settingsLook';

function Cone({ shadow, id }: { shadow: string; id: string }) {
  return (
    <>
      <Defs>
        <LinearGradient id={`${id}a`} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#f7a25c" />
          <Stop offset="0.45" stopColor="#ee7f36" />
          <Stop offset="1" stopColor="#cc5a17" />
        </LinearGradient>
        <ClipPath id={`${id}c`}>
          <Path d="M21.6 8.6C21.9 7.4 22.8 6.8 24 6.8C25.2 6.8 26.1 7.4 26.4 8.6L34 36.4H14Z" />
        </ClipPath>
      </Defs>
      <Ellipse cx="24" cy="41.6" rx="18" ry="2.4" fill={shadow} />
      <Rect transform="translate(7.6 35)" width="32.8" height="5.6" rx="2.6" fill="#a94712" />
      <Rect transform="translate(7.6 34)" width="32.8" height="5" rx="2.5" fill={`url(#${id}a)`} />
      <G clipPath={`url(#${id}c)`}>
        <Rect transform="translate(10 6)" width="28" height="31" fill={`url(#${id}a)`} />
        <Path
          d="M10 14.6C18 17.4 30 17.4 38 14.6V20.2C30 23 18 23 10 20.2ZM10 25.4C18 28.4 30 28.4 38 25.4V31.4C30 34.4 18 34.4 10 31.4Z"
          fill="#fffaf2"
        />
        <Path d="M27 6H38V37H31.4Z" fill="#7c2f07" opacity={0.12} />
      </G>
    </>
  );
}

/** Test och utveckling: a road cone, since work is going on here. */
export function ConeDrawing({ size }: { size: number }) {
  return (
    <Tile size={size} colours={linen}>
      {(shadow, id) => <Cone shadow={shadow} id={id} />}
    </Tile>
  );
}

/** The cone without its tile, in the ring of the head. */
export function BareCone({ size }: { size: number }) {
  const id = useDrawingId();
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Defs>
        <RadialGradient id={`${id}s`}>
          <Stop offset="0" stopColor="#1e2a3b" stopOpacity={0.24} />
          <Stop offset="0.6" stopColor="#1e2a3b" stopOpacity={0.08} />
          <Stop offset="1" stopColor="#1e2a3b" stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Cone shadow={`url(#${id}s)`} id={id} />
    </Svg>
  );
}

/** Innehåll: an open box with a page in it. */
export function BoxDrawing({ size }: { size: number }) {
  return (
    <Tile size={size} colours={linen}>
      {(shadow, id) => (
        <>
          <Defs>
            <Down id={`${id}a`} from="#78abe0" to="#3f78b8" />
            <Down id={`${id}b`} from="#ffffff" to="#e9f0f9" />
          </Defs>
          <Ellipse cx="24" cy="41.4" rx="16.4" ry="2.2" fill={shadow} />
          <Path
            d="M8.6 17.4L24 24.4V41L10.4 34.6C9.3 34.1 8.6 33 8.6 31.8Z"
            fill={`url(#${id}a)`}
          />
          <Path d="M39.4 17.4L24 24.4V41L37.6 34.6C38.7 34.1 39.4 33 39.4 31.8Z" fill="#2f659f" />
          <Path d="M8.6 17.4L24 10.4L39.4 17.4L24 24.4Z" fill="#1b3a60" />
          <Path d="M13 17.2L22.6 5.6L36.2 13.4L26.6 22.6Z" fill={`url(#${id}b)`} />
          <Path
            d="M18.4 15L23.4 9M21.6 17L28 10.4M25 18.8L31.6 12.6"
            stroke="#9cc3ec"
            strokeWidth={1.5}
            strokeLinecap="round"
          />
          <Path d="M8.6 17.4L24 24.4L19.4 29L4.6 21.8Z" fill="#b9d8f5" />
          <Path d="M39.4 17.4L24 24.4L28.6 29L43.4 21.8Z" fill="#9cc3ec" />
        </>
      )}
    </Tile>
  );
}
