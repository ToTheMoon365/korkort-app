// The drawing of each part (icons2.js in docs/06-ux/mockups/src/home), drawn
// by hand on a grid of 48 in the part's own colours, with depth (D-163): light
// falls from the top left, so each thing is lighter at its top and darker at
// its foot, with a soft shadow under it, on a tile in the part's colour with a
// light edge along its top. The seven read as one family, and no part borrows
// another's colour.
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

import { mixColours, partColours, planColours, type Part, type PartColours } from './parts';
import { angleOn, f, Flag, pointOn, Road, type Curve } from './road';

/** The colours of a car: its light, middle and dark colour, and the ink of its lines. */
type CarColours = readonly [string, string, string, string];
/** The learner's car, in the blue of the brand. */
export const sky: CarColours = ['#b8d2ef', '#8db3de', '#668ebf', '#4c75a7'];
const coral: CarColours = ['#fbd5c7', '#f2ad97', '#df8466', '#93402b'];
const grey: CarColours = ['#e3e7ec', '#bec6d0', '#939dab', '#4a5568'];
const car = {
  tyre: '#1f2733',
  glassA: '#5b7394',
  glassB: '#2b3a4f',
  lamp: '#fff4cf',
  red: '#e5484d',
};

const lighter = (hex: string, at: number) => mixColours(hex, '#ffffff', at);
const darker = (hex: string, at: number) => mixColours(hex, '#000000', at);

/** An ID for the gradients of one drawing, which SVG references accept. */
export function useDrawingId(): string {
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
    case 'signs':
      return <SignsDrawing size={size} />;
    case 'practice':
      return <PracticeDrawing size={size} />;
    case 'exam':
      return <ExamDrawing size={size} />;
    case 'sim':
      return <SimDrawing size={size} />;
    case 'drive':
      return <DriveDrawing size={size} />;
  }
}

/**
 * A tile in the part's colour, its tint at the top and the colour of its tag
 * at its foot, with a light edge along its top. `children` gets the fill of a
 * soft shadow and an ID for its own gradients.
 */
export function Tile({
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
          <Stop offset="0.38" stopColor={colours.tint} />
          <Stop offset="1" stopColor={colours.pill} />
        </LinearGradient>
        <RadialGradient id={`${id}s`}>
          <Stop offset="0" stopColor="#1e2a3b" stopOpacity={0.24} />
          <Stop offset="0.6" stopColor="#1e2a3b" stopOpacity={0.08} />
          <Stop offset="1" stopColor="#1e2a3b" stopOpacity={0} />
        </RadialGradient>
        <LinearGradient id={`${id}e`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#ffffff" />
          <Stop offset="0.45" stopColor="#ffffff" stopOpacity={0} />
        </LinearGradient>
      </Defs>
      <Rect width="48" height="48" fill={`url(#${id}t)`} />
      {children(`url(#${id}s)`, id)}
      <Rect
        transform="translate(.5 .5)"
        width="47"
        height="47"
        rx="12.4"
        fill="none"
        stroke={`url(#${id}e)`}
        strokeWidth={1}
      />
    </Svg>
  );
}

/** A car seen from above with its front pointing down, at (x, y), turned by `angle` degrees and scaled by `scale`. */
export function Car({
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
    <G transform={`translate(${f(x)} ${f(y)}) rotate(${f(angle)}) scale(${f(scale)})`}>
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
          transform={`translate(${f(wx - 1.2)} ${f(wy - 2.8)})`}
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

/** The road of the drawing of Din plan, which sweeps up to the finish flag. */
const planRoad: Curve = [
  [-2, 45],
  [22, 47.4],
  [11.6, 20.4],
  [31.4, 16.6],
];

/**
 * Din plan: the road to provklar, which sweeps up to the finish flag, as the
 * wide card of Home draws it (D-163): light black ahead of the learner's car,
 * green behind it, and a flag in black and white.
 */
function PlanDrawing({ size, share }: { size: number; share: number }) {
  const at = Math.min(0.8, Math.max(0.2, share));
  const [x, y] = pointOn(planRoad, at);
  return (
    <Tile size={size} colours={planColours(share)}>
      {(shadow, id) => (
        <>
          <Road
            id={id}
            curve={planRoad}
            at={at}
            driven={share > 0}
            edge={11}
            inner={8.4}
            dash="2.4 2.4"
            dashWidth={0.9}
            shadow={[0.6, 1.6, 0.09]}
          />
          <Ellipse cx="36" cy="18.2" rx="4.2" ry="1.3" fill={shadow} />
          <Flag id={id} x={36} top={3.4} bottom={18} scale={0.62} square={2.2} pole={1.6} />
          <Car x={x} y={y} angle={angleOn(planRoad, at)} scale={0.5} colours={sky} />
        </>
      )}
    </Tile>
  );
}

/**
 * Teorikunskap: an open book with its ribbon. The cover shows under the
 * pages, and each page has the edges of the pages under it. The left page has
 * lines of text and the right page a small picture of a road, because each
 * lesson explains with pictures of its own (D-152).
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
              <Stop offset="0" stopColor="#e4e2d4" />
              <Stop offset="0.32" stopColor="#ffffff" />
            </LinearGradient>
            <LinearGradient id={`${id}r`} x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0" stopColor="#e4e2d4" />
              <Stop offset="0.32" stopColor="#ffffff" />
            </LinearGradient>
            <LinearGradient id={`${id}k`} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={lighter(c.ink, 0.22)} />
              <Stop offset="1" stopColor={darker(c.ink, 0.08)} />
            </LinearGradient>
            <LinearGradient id={`${id}b`} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={c.line} />
              <Stop offset="1" stopColor={mixColours(c.line, c.ink, 0.45)} />
            </LinearGradient>
          </Defs>
          <Ellipse cx="24" cy="43.8" rx="19.4" ry="2.4" fill={shadow} />
          <Path
            d="M24 19.2C18.6 16 10.2 15.6 3 16.8V40C10.2 39 18.6 39.4 24 42.6C29.4 39.4 37.8 39 45 40V16.8C37.8 15.6 29.4 16 24 19.2Z"
            fill={`url(#${id}k)`}
          />
          <Path
            d="M24 17.6C18.8 14.4 11 13.9 4.6 14.9V38.4C11 37.5 18.8 37.9 24 41.1Z"
            fill="#e8e5d7"
          />
          <Path
            d="M24 17.6C29.2 14.4 37 13.9 43.4 14.9V38.4C37 37.5 29.2 37.9 24 41.1Z"
            fill="#e8e5d7"
          />
          <Path
            d="M24 16.6C18.9 13.3 11.3 12.8 5.3 13.8V37.4C11.3 36.6 18.9 37 24 40.2Z"
            fill="#f2f0e6"
          />
          <Path
            d="M24 16.6C29.1 13.3 36.7 12.8 42.7 13.8V37.4C36.7 36.6 29.1 37 24 40.2Z"
            fill="#f2f0e6"
          />
          <Path
            d="M24 16C19 12.6 11.6 12 6 13V36.6C11.6 35.8 19 36.4 24 39.6Z"
            fill={`url(#${id}l)`}
          />
          <Path
            d="M24 16C29 12.6 36.4 12 42 13V36.6C36.4 35.8 29 36.4 24 39.6Z"
            fill={`url(#${id}r)`}
          />
          <Path d="M24 16V39.6" stroke={c.pill} strokeWidth={1} />
          {ends.map((end, index) => {
            const dy = index * 4.3;
            return (
              <Path
                key={String(index)}
                d={`M9.4 ${f(19 + dy)}C12.8 ${f(18.5 + dy)} 16.4 ${f(18.8 + dy)} ${f(end)} ${f(20.2 + dy)}`}
                stroke={c.line}
                strokeWidth={1.6}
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
            strokeWidth={1.6}
            strokeLinecap="round"
            fill="none"
          />
          <Path d="M31.2 8.8V22.8L33.1 21.1L35 22.8V8.8Z" fill={`url(#${id}b)`} />
          <Path d="M31.2 8.8H35" stroke={darker(c.ink, 0.1)} strokeWidth={0.8} />
        </>
      )}
    </Tile>
  );
}

/**
 * Vägmärken: the sign of väjningsplikt on its post, in the colours of Swedish
 * signs. The sign has a light edge along its top and its shadow on the tile,
 * and the post is round, light in its middle.
 */
function SignsDrawing({ size }: { size: number }) {
  const outer = 'M3 5.5Q3 3 5.6 3H34.4Q37 3 35.6 5.3L21.6 34Q20 36.5 18.4 34L4.4 5.3Q3 3 3 5.5Z';
  return (
    <Tile size={size} colours={partColours.signs}>
      {(shadow, id) => (
        <>
          <Defs>
            <LinearGradient id={`${id}p`} x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0" stopColor="#a7afba" />
              <Stop offset="0.45" stopColor="#e9ecf0" />
              <Stop offset="1" stopColor="#8f98a5" />
            </LinearGradient>
            <LinearGradient id={`${id}r`} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#e4544e" />
              <Stop offset="1" stopColor="#c8392f" />
            </LinearGradient>
            <LinearGradient id={`${id}y`} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#fadb63" />
              <Stop offset="1" stopColor="#f1c33a" />
            </LinearGradient>
            <LinearGradient id={`${id}h`} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#ffffff" stopOpacity={0.55} />
              <Stop offset="0.35" stopColor="#ffffff" stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Ellipse cx="24" cy="44.6" rx="7.4" ry="1.7" fill={shadow} />
          <Rect
            transform="translate(22.8 22)"
            width="2.4"
            height="22.6"
            rx="1.1"
            fill={`url(#${id}p)`}
          />
          <G transform="translate(8 5.6) scale(.83)" opacity={0.16}>
            <Path d={outer} fill="#1e2a3b" />
          </G>
          <G transform="translate(7.4 3.4) scale(.83)">
            <Path d={outer} fill={`url(#${id}r)`} />
            <Path d="M10.4 8H29.6L20 28.4Z" fill={`url(#${id}y)`} />
            <Path d={outer} fill={`url(#${id}h)`} />
          </G>
        </>
      )}
    </Tile>
  );
}

/**
 * Övning: a fan of question cards, the front one with a question mark,
 * because Övning is where the learner practises many questions, sees their
 * strong and weak test areas, and gets ready for an exam (D-163). The cards
 * fan out from their foot, and the front card lies on the others with its
 * shadow.
 */
function PracticeDrawing({ size }: { size: number }) {
  const c = partColours.practice;
  return (
    <Tile size={size} colours={c}>
      {(shadow, id) => (
        <>
          <Defs>
            <LinearGradient id={`${id}p`} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#ffffff" />
              <Stop offset="1" stopColor={lighter(c.tint, 0.35)} />
            </LinearGradient>
            <LinearGradient id={`${id}m`} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={lighter(c.pill, 0.35)} />
              <Stop offset="1" stopColor={c.pill} />
            </LinearGradient>
            <LinearGradient id={`${id}b`} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={lighter(c.line, 0.3)} />
              <Stop offset="1" stopColor={c.line} />
            </LinearGradient>
          </Defs>
          <Ellipse cx="24.6" cy="43.4" rx="15.6" ry="2.3" fill={shadow} />
          <G transform="rotate(-16 19 41)">
            <Rect
              transform="translate(9.2 9.6)"
              width="21.6"
              height="30"
              rx="3.6"
              fill={`url(#${id}b)`}
            />
          </G>
          <G transform="rotate(-6 22 41)">
            <Rect
              transform="translate(12.4 8.4)"
              width="21.6"
              height="30"
              rx="3.6"
              fill={`url(#${id}m)`}
              stroke={lighter(c.line, 0.25)}
              strokeWidth={0.8}
            />
          </G>
          <G transform="rotate(7 28 41)">
            <Rect
              transform="translate(16.4 8.8)"
              width="22"
              height="30.4"
              rx="3.6"
              fill="#1e2a3b"
              opacity={0.09}
            />
            <Rect
              transform="translate(15.6 7.4)"
              width="22"
              height="30.4"
              rx="3.6"
              fill={`url(#${id}p)`}
              stroke={c.pill}
              strokeWidth={1}
            />
            <Path
              d="M22.6 17C22.6 14.1 24.5 12.4 26.7 12.4C29 12.4 30.8 14 30.8 16.2C30.8 18.4 29.2 19.3 28.1 20.2C27.1 21 26.7 21.8 26.7 23.3"
              fill="none"
              stroke={c.ink}
              strokeWidth={2.6}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <Circle cx="26.7" cy="27.3" r="1.65" fill={c.ink} />
            <Rect
              transform="translate(20.2 31.6)"
              width="13"
              height="2.1"
              rx="1.05"
              fill={c.line}
            />
          </G>
        </>
      )}
    </Tile>
  );
}

/**
 * Prov: an answer sheet with two questions answered, and the stopwatch of the
 * 50 minutes. The sheet lies a little turned on its own shadow, and the
 * stopwatch has a rim that catches the light at its top.
 */
function ExamDrawing({ size }: { size: number }) {
  const c = partColours.exam;
  const widths = [10, 8, 9];
  return (
    <Tile size={size} colours={c}>
      {(shadow, id) => (
        <>
          <Defs>
            <LinearGradient id={`${id}p`} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#ffffff" />
              <Stop offset="1" stopColor="#f3f0fb" />
            </LinearGradient>
            <LinearGradient id={`${id}w`} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={lighter(c.ink, 0.28)} />
              <Stop offset="1" stopColor={darker(c.ink, 0.06)} />
            </LinearGradient>
            <RadialGradient id={`${id}f`} cx="0.38" cy="0.32" r="0.85">
              <Stop offset="0" stopColor="#ffffff" />
              <Stop offset="1" stopColor="#ece6fa" />
            </RadialGradient>
          </Defs>
          <Ellipse cx="20" cy="43" rx="13.4" ry="2.2" fill={shadow} />
          <G transform="rotate(-5 21 24)">
            <Rect
              transform="translate(9.3 7.9)"
              width="25"
              height="33"
              rx="3.5"
              fill="#1e2a3b"
              opacity={0.08}
            />
            <Rect
              transform="translate(8.5 6.5)"
              width="25"
              height="33"
              rx="3.5"
              fill={`url(#${id}p)`}
              stroke={c.pill}
              strokeWidth={1}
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
                  transform={`translate(18.6 ${f(17.1 + index * 6.8)})`}
                  width={width}
                  height="2.2"
                  rx="1.1"
                  fill={c.line}
                />
              </G>
            ))}
          </G>
          <Ellipse cx="35.6" cy="45" rx="8.2" ry="1.7" fill={shadow} />
          <Rect
            transform="translate(33.8 23.8)"
            width="3.4"
            height="3.8"
            rx="1.1"
            fill={`url(#${id}w)`}
          />
          <Rect
            transform="rotate(42 42.5 27.9) translate(41 26.6)"
            width="3"
            height="2.6"
            rx="1"
            fill={`url(#${id}w)`}
          />
          <Circle
            cx="35.5"
            cy="36"
            r="8.6"
            fill={`url(#${id}f)`}
            stroke={`url(#${id}w)`}
            strokeWidth={2.4}
          />
          <Path
            d="M29.6 31.4A8.6 8.6 0 0 1 35.5 27.4"
            fill="none"
            stroke="#ffffff"
            strokeOpacity={0.55}
            strokeWidth={0.9}
            strokeLinecap="round"
          />
          <Path
            d="M35.5 30.2A5.8 5.8 0 0 1 40.52 38.9"
            fill="none"
            stroke={c.line}
            strokeWidth={2.4}
            strokeLinecap="round"
          />
          <Path d="M35.5 36V31.9" stroke={c.ink} strokeWidth={1.7} strokeLinecap="round" />
          <Circle cx="35.5" cy="36" r="1.5" fill={c.ink} />
        </>
      )}
    </Tile>
  );
}

/**
 * Simulator: two cars meet at a crossroads, seen from above as the simulator
 * shows it. The learner's car is coral and turns left, along its path as a
 * soft ribbon, and the grey car from the right goes first. The roads have a
 * soft edge, so that they lie in the ground.
 */
function SimDrawing({ size }: { size: number }) {
  const c = partColours.sim;
  return (
    <Tile size={size} colours={c}>
      {(_shadow, id) => (
        <>
          <Defs>
            <LinearGradient id={`${id}a`} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#fae4db" />
              <Stop offset="1" stopColor="#f4d3c6" />
            </LinearGradient>
          </Defs>
          <Path d="M16 0H32V48H16ZM0 16H48V32H0Z" fill={`url(#${id}a)`} />
          <Path
            d="M16 0V16H0M32 0V16H48M16 48V32H0M32 48V32H48"
            fill="none"
            stroke={lighter(c.line, 0.35)}
            strokeWidth={0.8}
          />
          <Path
            d="M24 0V13M24 35V48M0 24H13M35 24H48"
            stroke="#ffffff"
            strokeWidth={1.1}
            strokeDasharray="2.6 2.6"
          />
          <Path
            d="M28 46V31.6C28 24.6 24.4 20 17.4 20H2"
            fill="none"
            stroke={c.line}
            strokeOpacity={0.42}
            strokeWidth={5.2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <Car x={28} y={40.6} angle={180} scale={0.52} colours={coral} />
          <Car x={41.2} y={20} angle={90} scale={0.52} colours={grey} />
        </>
      )}
    </Tile>
  );
}

/**
 * Övningskörning: the steering wheel, with its rim, its three spokes and the
 * hub. The rim is light at its top and deep at its foot, and catches the light
 * along its upper edge.
 */
function DriveDrawing({ size }: { size: number }) {
  const c = partColours.drive;
  return (
    <Tile size={size} colours={c}>
      {(shadow, id) => (
        <>
          <Defs>
            <LinearGradient id={`${id}r`} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={lighter(c.ink, 0.3)} />
              <Stop offset="0.55" stopColor={c.ink} />
              <Stop offset="1" stopColor={darker(c.ink, 0.12)} />
            </LinearGradient>
            <LinearGradient id={`${id}h`} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={lighter(c.line, 0.35)} />
              <Stop offset="1" stopColor={c.line} />
            </LinearGradient>
          </Defs>
          <Ellipse cx="24" cy="44.2" rx="13.2" ry="2.1" fill={shadow} />
          <Circle
            cx="24"
            cy="23.4"
            r="15.2"
            fill="none"
            stroke={`url(#${id}r)`}
            strokeWidth={4.6}
          />
          <Path
            d="M11.6 15.6A15.2 15.2 0 0 1 36.4 15.6"
            fill="none"
            stroke="#ffffff"
            strokeOpacity={0.42}
            strokeWidth={1.1}
            strokeLinecap="round"
          />
          <Circle cx="24" cy="23.4" r="12.2" fill="none" stroke={c.pill} strokeWidth={1} />
          <Rect
            transform="translate(9.6 21.6)"
            width="9.8"
            height="4.2"
            rx="2.1"
            fill={`url(#${id}r)`}
          />
          <Rect
            transform="translate(28.6 21.6)"
            width="9.8"
            height="4.2"
            rx="2.1"
            fill={`url(#${id}r)`}
          />
          <Rect
            transform="translate(21.9 28)"
            width="4.2"
            height="9.6"
            rx="2.1"
            fill={`url(#${id}r)`}
          />
          <Rect
            transform="translate(17 17.6)"
            width="14"
            height="12.2"
            rx="4.6"
            fill={`url(#${id}h)`}
            stroke={c.ink}
            strokeWidth={1.8}
          />
          <Rect
            transform="translate(20.6 21.4)"
            width="6.8"
            height="4.4"
            rx="1.2"
            fill="#ffffff"
            opacity={0.85}
          />
          <Rect transform="translate(21.6 22.4)" width="2" height="2.4" rx="0.5" fill={c.line} />
        </>
      )}
    </Tile>
  );
}
