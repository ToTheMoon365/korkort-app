// The road of Din plan (D-163), as the wide card of Home and the drawing of
// the plan draw it (doors2.js and icons2.js in docs/06-ux/mockups/src/home):
// asphalt in a light black ahead of the learner's car, green with a white
// centre line where the learner has driven, and a finish flag in black and
// white.
import { ClipPath, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

/** The colours of the road: its edge and asphalt ahead, the green behind the car, and the flag. */
export const roadColours = {
  edge: '#43484f',
  asphalt: '#565b62',
  greenStart: '#46b06d',
  greenEnd: '#1f8a45',
  greenEdge: '#17663a',
  flag: '#1b1f24',
} as const;

/** A point of the road, as x and y. */
export type Point = readonly [number, number];
/** A cubic curve: where the road begins, its two control points and where it ends. */
export type Curve = readonly [Point, Point, Point, Point];

/** A number for a path, with two decimals at most. */
export function f(value: number): string {
  'worklet';
  return String(Math.round(value * 100) / 100);
}

/** The point of `curve` at `t` from 0 to 1. */
export function pointOn(curve: Curve, t: number): [number, number] {
  'worklet';
  const u = 1 - t;
  const [p0, p1, p2, p3] = curve;
  const at = (k: 0 | 1) =>
    u * u * u * p0[k] + 3 * u * u * t * p1[k] + 3 * u * t * t * p2[k] + t * t * t * p3[k];
  return [at(0), at(1)];
}

/** The angle of a car's front along `curve` at `t`, for a car drawn with its front down. */
export function angleOn(curve: Curve, t: number): number {
  const [x, y] = pointOn(curve, t);
  const [x2, y2] = pointOn(curve, t + 0.01);
  return (Math.atan2(x - x2, y2 - y) * 180) / Math.PI;
}

/** `curve` with each x times `sx` and each y times `sy`. */
export function scaled(curve: Curve, sx: number, sy: number): Curve {
  const [p0, p1, p2, p3] = curve;
  const point = ([x, y]: Point): Point => [x * sx, y * sy];
  return [point(p0), point(p1), point(p2), point(p3)];
}

function pathOf([p0, p1, p2, p3]: Curve): string {
  return `M${f(p0[0])} ${f(p0[1])}C${f(p1[0])} ${f(p1[1])} ${f(p2[0])} ${f(p2[1])} ${f(p3[0])} ${f(p3[1])}`;
}

/** The stretch of `curve` from its start to `at`, as a line through 60 points. */
function drivenOf(curve: Curve, at: number): string {
  const points = Array.from({ length: 61 }, (_, index) => index / 60).filter((t) => t <= at);
  points.push(at);
  return points
    .map((t, index) => {
      const [x, y] = pointOn(curve, t);
      return `${index === 0 ? 'M' : 'L'}${f(x)} ${f(y)}`;
    })
    .join('');
}

/**
 * The road along `curve`: a soft shadow, the edge and the asphalt, the green
 * up to `at` when the learner has `driven`, and the white centre line along
 * all of it. `edge` and `inner` are the widths of the road with its edge and
 * of the asphalt, and `dash` the centre line's dashes.
 */
export function Road({
  id,
  curve,
  at,
  driven,
  edge,
  inner,
  dash,
  dashWidth,
  shadow,
}: {
  id: string;
  curve: Curve;
  at: number;
  driven: boolean;
  edge: number;
  inner: number;
  dash: string;
  dashWidth: number;
  shadow: readonly [number, number, number];
}) {
  const road = pathOf(curve);
  const [x, y] = pointOn(curve, at);
  const behind = drivenOf(curve, at);
  return (
    <>
      <Defs>
        <LinearGradient
          id={`${id}g`}
          gradientUnits="userSpaceOnUse"
          x1={curve[0][0]}
          y1={0}
          x2={x}
          y2={y}
        >
          <Stop offset="0" stopColor={roadColours.greenStart} />
          <Stop offset="1" stopColor={roadColours.greenEnd} />
        </LinearGradient>
      </Defs>
      <Path
        d={road}
        transform={`translate(${f(shadow[0])} ${f(shadow[1])})`}
        fill="none"
        stroke="#1e2a3b"
        strokeOpacity={shadow[2]}
        strokeWidth={edge}
      />
      <Path d={road} fill="none" stroke={roadColours.edge} strokeWidth={edge} />
      <Path d={road} fill="none" stroke={roadColours.asphalt} strokeWidth={inner} />
      {driven ? (
        <>
          <Path d={behind} fill="none" stroke={roadColours.greenEdge} strokeWidth={edge} />
          <Path d={behind} fill="none" stroke={`url(#${id}g)`} strokeWidth={inner} />
        </>
      ) : null}
      <Path d={road} fill="none" stroke="#ffffff" strokeWidth={dashWidth} strokeDasharray={dash} />
    </>
  );
}

/**
 * The finish flag in black and white on its pole: the pole at `x` from `top`
 * down to `bottom`, and the cloth, which waves, `scale` times the size of the
 * wide card's flag, in squares `square` wide.
 */
export function Flag({
  id,
  x,
  top,
  bottom,
  scale,
  square,
  pole,
}: {
  id: string;
  x: number;
  top: number;
  bottom: number;
  scale: number;
  square: number;
  pole: number;
}) {
  const cloth = `M1 1.6C4.8 -0.4 8.6 3.2 14 1V12.2C8.6 14.4 4.8 10.8 1 12.8Z`;
  const columns = Math.ceil(15 / (square / scale));
  const rows = Math.ceil(15 / (square / scale));
  return (
    <>
      <Path
        d={`M${f(x)} ${f(bottom)}V${f(top)}`}
        stroke={roadColours.flag}
        strokeWidth={pole}
        strokeLinecap="round"
      />
      <G transform={`translate(${f(x)} ${f(top)}) scale(${f(scale)})`}>
        <Defs>
          <ClipPath id={`${id}f`}>
            <Path d={cloth} />
          </ClipPath>
        </Defs>
        <G clipPath={`url(#${id}f)`}>
          <Rect transform="translate(0 -1)" width="16" height="16" fill="#ffffff" />
          {Array.from({ length: rows }, (_, row) =>
            Array.from({ length: columns }, (__, column) =>
              (row + column) % 2 === 0 ? (
                <Rect
                  key={`${String(row)}-${String(column)}`}
                  transform={`translate(${f((column * square) / scale)} ${f((row * square) / scale - 1)})`}
                  width={f(square / scale)}
                  height={f(square / scale)}
                  fill={roadColours.flag}
                />
              ) : null,
            ),
          )}
        </G>
        <Path
          d={cloth}
          fill="none"
          stroke={roadColours.flag}
          strokeWidth={0.8}
          strokeLinejoin="round"
        />
      </G>
    </>
  );
}
