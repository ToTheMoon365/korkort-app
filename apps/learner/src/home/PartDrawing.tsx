// The drawing of each part on its door (home.js in docs/06-ux/mockups/src/home),
// drawn by hand on a grid of 48 in the part's own colours, with a soft shadow
// under what it shows, so that the six read as one family and no part
// borrows another's colour.
import { useId, type ReactNode } from 'react';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';

import { partColours, planColours, roadStart, type Part, type PartColours } from './parts';

/** The colours of the car: its light, middle and dark colour, and the ink of its lines. */
type CarColours = readonly [string, string, string, string];
const sky: CarColours = ['#b8d2ef', '#8db3de', '#668ebf', '#4c75a7'];
const coral: CarColours = ['#fbd5c7', '#f2ad97', '#df8466', '#93402b'];
const grey: CarColours = ['#e3e7ec', '#bec6d0', '#939dab', '#4a5568'];
const car = {
  tyre: '#1f2733',
  glassA: '#5b7394',
  glassB: '#2b3a4f',
  lamp: '#fff4cf',
  red: '#e5484d',
};
const signRed = '#d9443f';
const signYellow = '#f7d04a';

/** An ID for the gradients of one drawing, which SVG references accept. */
function useDrawingId(): string {
  return `d${useId().replace(/[^a-zA-Z0-9]/gu, '')}`;
}

/** The drawing of `part`, `size` dp wide. Din plan's green and its car follow `share`, how far the plan has come. */
export function PartDrawing({
  part,
  size,
  share = 0,
}: {
  part: Part;
  size: number;
  share?: number;
}) {
  switch (part) {
    case 'plan':
      return <PlanDrawing size={size} share={share} />;
    case 'book':
      return <BookDrawing size={size} />;
    case 'exam':
      return <ExamDrawing size={size} />;
    case 'sim':
      return <SimDrawing size={size} />;
    case 'signs':
      return <SignsDrawing size={size} />;
    case 'drive':
      return <DriveDrawing size={size} />;
  }
}

/** A tile that is white at its top and takes the part's colour at its foot. */
function Tile({
  size,
  colours,
  children,
}: {
  size: number;
  colours: PartColours;
  children: (shadow: string, id: string) => ReactNode;
}) {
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
        <LinearGradient id={`${id}t`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0.45" stopColor="#ffffff" />
          <Stop offset="1" stopColor={colours.tint} />
        </LinearGradient>
        <RadialGradient id={`${id}s`}>
          <Stop offset="0" stopColor="#1e2a3b" stopOpacity={0.24} />
          <Stop offset="1" stopColor="#1e2a3b" stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Rect width="48" height="48" fill={`url(#${id}t)`} />
      {children(`url(#${id}s)`, id)}
    </Svg>
  );
}

/** A car seen from above with its front pointing down, at (x, y), turned by `angle` degrees and scaled by `scale`. */
function Car({
  x,
  y,
  angle,
  scale,
  colours,
}: {
  x: number;
  y: number;
  angle: number;
  scale: number;
  colours: CarColours;
}) {
  const id = useDrawingId();
  const body =
    'M-6.8 -14 C-7.6 -13.6 -8 -12.6 -8 -11.4 L-8 10.6 C-8 12.8 -7 14.4 -5 14.8 C-2 15.3 2 15.3 5 14.8 C7 14.4 8 12.8 8 10.6 L8 -11.4 C8 -12.6 7.6 -13.6 6.8 -14 C4.6 -14.9 -4.6 -14.9 -6.8 -14 Z';
  const wheels = [
    [-7.7, -9.6],
    [7.7, -9.6],
    [-7.7, 8.6],
    [7.7, 8.6],
  ] as const;
  return (
    <G
      transform={`translate(${String(x)} ${String(y)}) rotate(${String(angle)}) scale(${String(scale)})`}
    >
      <Defs>
        <LinearGradient id={`${id}b`} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor={colours[0]} />
          <Stop offset="0.55" stopColor={colours[1]} />
          <Stop offset="1" stopColor={colours[2]} />
        </LinearGradient>
        <LinearGradient id={`${id}g`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={car.glassA} />
          <Stop offset="1" stopColor={car.glassB} />
        </LinearGradient>
        <RadialGradient id={`${id}s`}>
          <Stop offset="0" stopColor="#1e2a3b" stopOpacity={0.24} />
          <Stop offset="0.7" stopColor="#1e2a3b" stopOpacity={0.07} />
          <Stop offset="1" stopColor="#1e2a3b" stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Ellipse cx="0.8" cy="1.4" rx="10" ry="17" fill={`url(#${id}s)`} />
      {wheels.map(([wx, wy]) => (
        <Rect
          key={`${String(wx)},${String(wy)}`}
          transform={`translate(${String(wx - 1.2)} ${String(wy - 2.8)})`}
          width="2.4"
          height="5.6"
          rx="1"
          fill={car.tyre}
        />
      ))}
      <Path d={body} fill={`url(#${id}b)`} stroke={colours[3]} strokeWidth={0.35} />
      <Path
        d="M-5.6 5.4 C-2 6 2 6 5.6 5.4 L4.8 1.6 C2 1.1 -2 1.1 -4.8 1.6 Z"
        fill={`url(#${id}g)`}
      />
      <Rect
        transform="translate(-5 -7.8)"
        width="10"
        height="9.6"
        rx="2.2"
        fill={colours[0]}
        stroke={colours[3]}
        strokeOpacity={0.5}
        strokeWidth={0.2}
      />
      <Path d="M-4.8 -7.8 L-5.2 -11 C-2 -11.6 2 -11.6 5.2 -11 L4.8 -7.8 Z" fill={`url(#${id}g)`} />
      <Ellipse
        cx="-4.6"
        cy="14"
        rx="1.7"
        ry="0.75"
        fill={car.lamp}
        stroke={colours[3]}
        strokeWidth={0.15}
      />
      <Ellipse
        cx="4.6"
        cy="14"
        rx="1.7"
        ry="0.75"
        fill={car.lamp}
        stroke={colours[3]}
        strokeWidth={0.15}
      />
      <Ellipse cx="-5" cy="-14.1" rx="1.4" ry="0.55" fill={car.red} />
      <Ellipse cx="5" cy="-14.1" rx="1.4" ry="0.55" fill={car.red} />
    </G>
  );
}

/** The road of Din plan: one cubic curve that sweeps up to the finish flag. */
const planRoad = [
  [0, 44],
  [22, 46],
  [13, 19],
  [32.4, 16],
] as const;

/** A point on the road at `t` from 0 to 1. */
function along(t: number): [number, number] {
  const u = 1 - t;
  const [p0, p1, p2, p3] = planRoad;
  const at = (k: 0 | 1) =>
    u * u * u * p0[k] + 3 * u * u * t * p1[k] + 3 * u * t * t * p2[k] + t * t * t * p3[k];
  return [at(0), at(1)];
}

/** The angle of the car's front along the road at `t`. */
function angleAlong(t: number): number {
  const [x, y] = along(t);
  const [x2, y2] = along(t + 0.01);
  return (Math.atan2(x - x2, y2 - y) * 180) / Math.PI;
}

/**
 * Din plan: the road to kortklar, which sweeps up to the finish flag. The
 * stretch driven is green, light where it begins and deeper up to the
 * learner's car, which stands where the learner is.
 */
function PlanDrawing({ size, share }: { size: number; share: number }) {
  const green = planColours(share);
  const at = Math.min(0.78, Math.max(0.18, share));
  const [x, y] = along(at);
  const [start, control1, control2, end] = planRoad;
  const road = `M${start.join(' ')} C${control1.join(' ')} ${control2.join(' ')} ${end.join(' ')}`;
  const driven = Array.from({ length: 41 }, (_, index) => index / 40)
    .filter((t) => t <= at)
    .map((t, index) => {
      const [px, py] = along(t);
      return `${index === 0 ? 'M' : 'L'}${px.toFixed(2)} ${py.toFixed(2)}`;
    })
    .join('');
  const flag = [0, 1, 2].flatMap((row) =>
    [0, 1, 2, 3].map((column) => (
      <Rect
        key={`${String(row)}-${String(column)}`}
        transform={`translate(${String(35.4 + column * 2.4)} ${String(3.4 + row * 2.3)})`}
        width="2.4"
        height="2.3"
        fill={(row + column) % 2 === 1 ? '#ffffff' : green.ink}
      />
    )),
  );
  return (
    <Tile size={size} colours={green}>
      {(shadow, id) => (
        <>
          <Defs>
            <LinearGradient
              id={`${id}r`}
              gradientUnits="userSpaceOnUse"
              x1={start[0]}
              y1={start[1]}
              x2={x}
              y2={y}
            >
              <Stop offset="0" stopColor={roadStart} />
              <Stop offset="1" stopColor={green.road} />
            </LinearGradient>
          </Defs>
          <Path d={road} fill="none" stroke="#d5ebdc" strokeWidth={9} />
          <Path d={driven} fill="none" stroke={`url(#${id}r)`} strokeWidth={9} />
          <Path d={road} fill="none" stroke="#ffffff" strokeWidth={1} strokeDasharray="2.4 2.4" />
          <Ellipse cx="35.4" cy="17.2" rx="3.6" ry="1.1" fill={shadow} />
          <Path d="M35.4 17V3.4" stroke={green.ink} strokeWidth={1.4} strokeLinecap="round" />
          {flag}
          <Rect
            transform="translate(35.4 3.4)"
            width="9.6"
            height="6.9"
            fill="none"
            stroke={green.ink}
            strokeWidth={0.6}
          />
          <Car x={x} y={y} angle={angleAlong(at)} scale={0.42} colours={sky} />
        </>
      )}
    </Tile>
  );
}

/**
 * Boken: an open book with its ribbon. The left page has lines of text and
 * the right page a small picture of a road, because each lesson explains
 * with pictures of its own (D-152).
 */
function BookDrawing({ size }: { size: number }) {
  const c = partColours.book;
  const ends = [20.4, 20.4, 19.2, 15.4];
  return (
    <Tile size={size} colours={c}>
      {(shadow, id) => (
        <>
          <Defs>
            <LinearGradient id={`${id}l`} x1="1" y1="0" x2="0" y2="0">
              <Stop offset="0" stopColor="#ecebe2" />
              <Stop offset="0.3" stopColor="#ffffff" />
            </LinearGradient>
            <LinearGradient id={`${id}p`} x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0" stopColor="#ecebe2" />
              <Stop offset="0.3" stopColor="#ffffff" />
            </LinearGradient>
          </Defs>
          <Ellipse cx="24" cy="43.4" rx="18.4" ry="2.2" fill={shadow} />
          <Path
            d="M24 18.2C18.6 15 10.4 14.6 3.6 15.8V38.8C10.4 37.8 18.6 38.2 24 41.4C29.4 38.2 37.6 37.8 44.4 38.8V15.8C37.6 14.6 29.4 15 24 18.2Z"
            fill={c.ink}
          />
          <Path
            d="M24 16C19 12.6 11.6 12 6 13V36.6C11.6 35.8 19 36.4 24 39.6Z"
            fill={`url(#${id}l)`}
          />
          <Path
            d="M24 16C29 12.6 36.4 12 42 13V36.6C36.4 35.8 29 36.4 24 39.6Z"
            fill={`url(#${id}p)`}
          />
          <Path d="M24 16V39.6" stroke={c.pill} strokeWidth={1.1} />
          {ends.map((end, index) => {
            const dy = index * 4.3;
            return (
              <Path
                key={String(index)}
                d={`M9.4 ${String(19 + dy)}C12.8 ${String(18.5 + dy)} 16.4 ${String(18.8 + dy)} ${String(end)} ${String(20.2 + dy)}`}
                stroke={c.line}
                strokeWidth={1.7}
                strokeLinecap="round"
                fill="none"
              />
            );
          })}
          <Path
            d="M27.4 18.8C30.8 17.2 34.6 16.8 38.6 17.2V28C34.6 27.6 30.8 28 27.4 29.6Z"
            fill={c.tint}
            stroke={c.pill}
            strokeWidth={0.8}
          />
          <Path
            d="M29.2 29.2C31 26.2 33.6 22.8 36.6 17.2"
            stroke="#ffffff"
            strokeWidth={3}
            fill="none"
          />
          <Path
            d="M29.2 29.2C31 26.2 33.6 22.8 36.6 17.2"
            stroke={c.line}
            strokeWidth={0.7}
            strokeDasharray="1.4 1.4"
            fill="none"
          />
          <Path
            d="M27.6 33.4C31 32.1 34.6 31.7 38.4 32"
            stroke={c.line}
            strokeWidth={1.7}
            strokeLinecap="round"
            fill="none"
          />
          <Path d="M31 9.6V22.4L32.8 20.8L34.6 22.4V9.6Z" fill={c.ink} />
        </>
      )}
    </Tile>
  );
}

/** Prov: an answer sheet with two questions answered, and the stopwatch of the 50 minutes. */
function ExamDrawing({ size }: { size: number }) {
  const c = partColours.exam;
  const widths = [10, 8, 9];
  return (
    <Tile size={size} colours={c}>
      {(shadow) => (
        <>
          <Ellipse cx="21" cy="42.6" rx="14" ry="2.4" fill={shadow} />
          <G transform="rotate(-5 21 24)">
            <Rect
              transform="translate(8.5 6.5)"
              width="25"
              height="33"
              rx="3.5"
              fill="#ffffff"
              stroke={c.pill}
              strokeWidth={1.2}
            />
            <Rect transform="translate(12.5 10)" width="11" height="2.2" rx="1.1" fill={c.ink} />
            {widths.map((width, index) => (
              <G key={String(index)}>
                <Circle
                  cx="14.2"
                  cy={18.2 + index * 6.8}
                  r="2.2"
                  fill={index < 2 ? c.ink : '#ffffff'}
                  stroke={c.ink}
                  strokeWidth={1.1}
                />
                <Rect
                  transform={`translate(18.6 ${String(17.1 + index * 6.8)})`}
                  width={width}
                  height="2.2"
                  rx="1.1"
                  fill={c.line}
                />
              </G>
            ))}
          </G>
          <Ellipse cx="35.4" cy="44.6" rx="7.6" ry="1.6" fill={shadow} />
          <Rect transform="translate(33.8 24.4)" width="3.2" height="3.4" rx="1" fill={c.ink} />
          <Circle cx="35.4" cy="36" r="8.4" fill="#ffffff" stroke={c.ink} strokeWidth={2.2} />
          <Path
            d="M35.4 30.3A5.7 5.7 0 0 1 40.34 38.85"
            fill="none"
            stroke={c.line}
            strokeWidth={2.4}
            strokeLinecap="round"
          />
          <Path d="M35.4 36V31.9" stroke={c.ink} strokeWidth={1.7} strokeLinecap="round" />
          <Circle cx="35.4" cy="36" r="1.4" fill={c.ink} />
        </>
      )}
    </Tile>
  );
}

/**
 * Simulator: a crossroads seen from above, as the simulator shows it, where
 * two cars meet and the one from the right goes first. The learner's car is
 * coral, and the other is grey.
 */
function SimDrawing({ size }: { size: number }) {
  return (
    <Tile size={size} colours={partColours.sim}>
      {() => (
        <>
          <Path d="M16 0H32V48H16ZM0 16H48V32H0Z" fill="#f6d9ce" />
          <Path
            d="M24 0V13M24 35V48M0 24H13M35 24H48"
            stroke="#ffffff"
            strokeWidth={1.1}
            strokeDasharray="2.6 2.6"
          />
          <Car x={28} y={41.4} angle={180} scale={0.5} colours={coral} />
          <Car x={41.4} y={20} angle={90} scale={0.5} colours={grey} />
        </>
      )}
    </Tile>
  );
}

/** Vägmärken: the sign of väjningsplikt on its post, in the colours of Swedish signs. */
function SignsDrawing({ size }: { size: number }) {
  const giveWay = 'M3 5.5Q3 3 5.6 3H34.4Q37 3 35.6 5.3L21.6 34Q20 36.5 18.4 34L4.4 5.3Q3 3 3 5.5Z';
  return (
    <Tile size={size} colours={partColours.signs}>
      {(shadow) => (
        <>
          <Ellipse cx="24" cy="44.4" rx="6.6" ry="1.6" fill={shadow} />
          <Rect transform="translate(22.9 22)" width="2.2" height="22.4" rx="1" fill="#a3abb6" />
          <G transform="translate(7.4 4.6) scale(.83)" opacity={0.16}>
            <Path d={giveWay} fill="#1e2a3b" />
          </G>
          <G transform="translate(7.4 3.4) scale(.83)">
            <Path d={giveWay} fill={signRed} />
            <Path d="M10.4 8H29.6L20 28.4Z" fill={signYellow} />
          </G>
        </>
      )}
    </Tile>
  );
}

/** Övningskörning: the steering wheel, with its rim, its three spokes and the hub. */
function DriveDrawing({ size }: { size: number }) {
  const c = partColours.drive;
  return (
    <Tile size={size} colours={c}>
      {(shadow) => (
        <>
          <Ellipse cx="24" cy="44" rx="12.6" ry="2" fill={shadow} />
          <Circle cx="24" cy="23.4" r="15.2" fill="none" stroke={c.ink} strokeWidth={4.4} />
          <Path
            d="M12.4 15.2A15.2 15.2 0 0 1 35.6 15.2"
            fill="none"
            stroke="#ffffff"
            strokeOpacity={0.34}
            strokeWidth={1.1}
            strokeLinecap="round"
          />
          <Circle cx="24" cy="23.4" r="12.3" fill="none" stroke={c.pill} strokeWidth={1.1} />
          <Rect transform="translate(9.6 21.6)" width="9.8" height="4.2" rx="2.1" fill={c.ink} />
          <Rect transform="translate(28.6 21.6)" width="9.8" height="4.2" rx="2.1" fill={c.ink} />
          <Rect transform="translate(21.9 28)" width="4.2" height="9.6" rx="2.1" fill={c.ink} />
          <Rect
            transform="translate(17 17.6)"
            width="14"
            height="12.2"
            rx="4.6"
            fill={c.line}
            stroke={c.ink}
            strokeWidth={2}
          />
          <Rect
            transform="translate(21 21.8)"
            width="6"
            height="2.2"
            rx="1.1"
            fill="#ffffff"
            opacity={0.7}
          />
        </>
      )}
    </Tile>
  );
}
