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

const cloud =
  'M14.4 31.4C9.6 31.4 6 27.9 6 23.4C6 19.2 9.1 15.9 13.2 15.4C14.6 10.6 18.9 7.4 24.2 7.4C30.1 7.4 34.7 11.3 35.7 16.7C39.6 17.2 42.4 20.2 42.4 24C42.4 28.2 39.1 31.4 34.8 31.4Z';

/** Uppdatering: a cloud that another version comes down from. */
export function CloudDrawing({ size }: { size: number }) {
  return (
    <Tile size={size} colours={linen}>
      {(shadow, id) => (
        <>
          <Defs>
            <Down id={`${id}a`} from="#ffffff" to="#dbe7f5" />
            <Down id={`${id}b`} from="#6fa3da" to="#2b5c93" />
          </Defs>
          <Ellipse cx="24" cy="41.6" rx="13" ry="2" fill={shadow} />
          <Path d={cloud} fill="#1e2a3b" opacity={0.08} transform="translate(.6 1.5)" />
          <Path d={cloud} fill={`url(#${id}a)`} />
          <Path
            d="M24 18.6V37M17.4 31L24 37.6L30.6 31"
            fill="none"
            stroke="#3f78b8"
            strokeWidth={4.4}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      )}
    </Tile>
  );
}

/** The airplane from above, on its way up to the right. */
function Plane({
  move,
  left,
  right,
  body,
  opacity,
}: {
  move: string;
  left: string;
  right: string;
  body: string;
  opacity?: number;
}) {
  return (
    <G
      transform={`${move} translate(1.2 -2.2) rotate(45 24 24) translate(24 24) scale(.86) translate(-24 -24)`}
      opacity={opacity}
    >
      <Path d="M22 17.6L5 29.8C4.4 30.3 4 31 4 31.8V34.4L22 30.2Z" fill={left} />
      <Path d="M26 17.6L43 29.8C43.6 30.3 44 31 44 31.8V34.4L26 30.2Z" fill={right} />
      <Path d="M22.4 35.4L16.2 40.2C15.8 40.5 15.6 41 15.6 41.5V43.2L22.4 41.4Z" fill={left} />
      <Path d="M25.6 35.4L31.8 40.2C32.2 40.5 32.4 41 32.4 41.5V43.2L25.6 41.4Z" fill={right} />
      <Path
        d="M24 3.6C26.6 3.6 28.2 7.6 28.2 12V33.6C28.2 38.4 26 44.4 24 44.4C22 44.4 19.8 38.4 19.8 33.6V12C19.8 7.6 21.4 3.6 24 3.6Z"
        fill={body}
      />
      {opacity === undefined && (
        <Path
          d="M21.6 11.4C22 9.6 22.8 8.6 24 8.6C25.2 8.6 26 9.6 26.4 11.4C24.9 12.2 23.1 12.2 21.6 11.4Z"
          fill="#1b3a60"
        />
      )}
    </G>
  );
}

/** Utan uppkoppling: an airplane, as for the flight mode of a phone. */
export function PlaneDrawing({ size }: { size: number }) {
  return (
    <Tile size={size} colours={linen}>
      {(shadow, id) => (
        <>
          <Defs>
            <Down id={`${id}a`} from="#ffffff" to="#dbe7f5" />
            <Down id={`${id}b`} from="#8bb8e6" to="#4a83c2" />
          </Defs>
          <Ellipse cx="24" cy="42" rx="12.5" ry="1.9" fill={shadow} />
          <Plane
            move="translate(.8 1.9)"
            left="#1e2a3b"
            right="#1e2a3b"
            body="#1e2a3b"
            opacity={0.1}
          />
          <Plane move="" left={`url(#${id}b)`} right="#2f659f" body={`url(#${id}a)`} />
        </>
      )}
    </Tile>
  );
}
