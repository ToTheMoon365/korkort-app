// The shape of the learner's road in the head of Hela vägen (C60, D-204), as
// way.js in docs/06-ux/mockups/src/home draws it: one curve along the lower
// edge of the head, which rises to the end side, with the car, the barrier
// and the flag at places of their own. The functions that move the road and
// the car run on the UI thread.
import { f, pointOn, type Curve, type Point } from '../home/road';

/** The measures of the head in dp at a fit of 1. */
export const wayMeasures = {
  /** The top of the words under the status bar, and their height as drawn, until they are laid out. */
  words: 62,
  wordsHeight: 88,
  /** The room under the words, down to the foot of the head. */
  underWords: 174,
  /** How far over the foot of the head the page's cards begin, under the road at its start side. */
  body: 4,
  /** The road over the foot of the head: at its start, at its two control points and at its end. */
  edge: [45, 40, 103, 115],
  /** Where the control points stand on a page 393 dp wide, and how far the road goes past its sides. */
  controls: [146, 258],
  past: 24,
  /** The width of the road with its edge, and of the asphalt. */
  road: 27,
  asphalt: 22,
  /** The car before the purchase and once the road is open, and the barrier, from the start side. */
  car: 58,
  openCar: 168,
  barrier: 104,
  /** The flag of the test day, from the end side. */
  flagFromEnd: 71,
} as const;

/** The road in a head `width` wide and `height` tall. */
export function wayCurve(width: number, height: number, fit: number): Curve {
  const { edge, controls, past } = wayMeasures;
  return [
    [-past * fit, height - edge[0] * fit],
    [(width * controls[0]) / 393, height - edge[1] * fit],
    [(width * controls[1]) / 393, height - edge[2] * fit],
    [width + past * fit, height - edge[3] * fit],
  ];
}

/** Where on the curve, from 0 to 1, the road passes `x`. */
export function placeAt(curve: Curve, x: number): number {
  let low = 0;
  let high = 1;
  for (let step = 0; step < 32; step += 1) {
    const middle = (low + high) / 2;
    if (pointOn(curve, middle)[0] < x) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

/** The direction of the road at `t`, in degrees: less than 0 where it rises. */
export function turnOn([p0, p1, p2, p3]: Curve, t: number): number {
  'worklet';
  const u = 1 - t;
  const along = (k: 0 | 1) =>
    u * u * (p1[k] - p0[k]) + 2 * u * t * (p2[k] - p1[k]) + t * t * (p3[k] - p2[k]);
  return (Math.atan2(along(1), along(0)) * 180) / Math.PI;
}

/** The point that the curve's own construction gives with a share for each of its three steps. */
function blend([p0, p1, p2, p3]: Curve, first: number, second: number, third: number): Point {
  'worklet';
  const mix = (a: number, b: number, share: number) => a + (b - a) * share;
  const at = (k: 0 | 1) => {
    const a = mix(p0[k], p1[k], first);
    const b = mix(p1[k], p2[k], first);
    const c = mix(p2[k], p3[k], first);
    return mix(mix(a, b, second), mix(b, c, second), third);
  };
  return [at(0), at(1)];
}

/** The stretch of the road between two places on it, which is a curve of the same kind. */
export function stretchOf(curve: Curve, from: number, to: number): Curve {
  'worklet';
  return [
    blend(curve, from, from, from),
    blend(curve, from, from, to),
    blend(curve, from, to, to),
    blend(curve, to, to, to),
  ];
}

/** The stretch of the road between two places on it, as a path. */
export function stretchPath(curve: Curve, from: number, to: number): string {
  'worklet';
  const [a, b, c, d] = stretchOf(curve, from, to);
  return `M${f(a[0])} ${f(a[1])}C${f(b[0])} ${f(b[1])} ${f(c[0])} ${f(c[1])} ${f(d[0])} ${f(d[1])}`;
}

/** The field of the head, down to the middle of the road. */
export function fieldOver(curve: Curve, width: number): string {
  const [a, b, c, d] = stretchOf(curve, placeAt(curve, 0), placeAt(curve, width));
  return (
    `M0 0H${f(width)}V${f(d[1])}` + `C${f(c[0])} ${f(c[1])} ${f(b[0])} ${f(b[1])} 0 ${f(a[1])}Z`
  );
}

/**
 * Where the road ends for an access that lasts `share` of the way from today
 * to the test day: past the page's side when it lasts, and otherwise between
 * the car and the flag, clear of the barrier and of the flag, after which only
 * the road's outline goes on.
 */
export function roadEnd(curve: Curve, share: number, car: number, flag: number): number {
  if (share >= 1) return 1;
  const shown = Math.min(0.84, Math.max(0.4, share));
  return placeAt(curve, car + (flag - car) * shown);
}
