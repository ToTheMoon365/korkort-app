// The logo of Teoriproffs (D-198), redrawn from the PO's picture as exact curves: a check mark
// whose long stroke is a road that runs towards the horizon, above the name. All of it lies in
// one box, as wide as the name and as high as the whole logo. The mark and the name share the
// box's middle, so a screen that centres the box centres both.

/** A cubic curve as its four points: x, y, x, y, x, y, x, y. */
export type Curve = readonly [number, number, number, number, number, number, number, number];

/** The two sides of a part of the mark, which both run the way that the pen draws it. */
export interface Sides {
  a: Curve;
  b: Curve;
}

/** The size of the logo's box. */
export const logoBox = { width: 591.92, height: 402.25 } as const;

/** How far down the box the mark reaches: the foot of the road, where the road is cut off. */
export const markFoot = 253;

/**
 * The parts of the mark. The wing is the check's short stroke, from its tip down to the turn.
 * There the left edge of the road takes over and runs up to the horizon beside the road itself
 * and its right edge.
 */
export const logoMark = {
  wing: {
    a: [88.94, 105.14, 147.77, 137.9, 182.37, 188.41, 197.59, 253.31],
    b: [88.94, 105.14, 139.89, 105.79, 184.01, 123.91, 219.71, 160.89],
  },
  leftEdge: {
    a: [197.59, 253.31, 237.51, 144.28, 315.72, 55.48, 423.58, 9.43],
    b: [219.71, 160.89, 269.3, 92.71, 342.78, 35.02, 423.58, 9.43],
  },
  road: {
    a: [208.4, 253, 252.25, 134.15, 345.94, 36.07, 469.5, 0],
    b: [310.6, 253, 328.57, 140.64, 392.92, 42.27, 502.98, 0],
  },
  rightEdge: {
    a: [320.41, 253, 336.22, 154.23, 390.28, 60.18, 484.61, 15.33],
    b: [345.43, 253, 352.93, 157.8, 398.55, 64.88, 484.61, 15.33],
  },
} as const satisfies Record<string, Sides>;

/**
 * The lines in the middle of the road. They lie evenly on a road that runs away from the viewer,
 * so in the picture each is shorter than the one before it: the line that is `n` lines away
 * starts `horizon - reach * shrink ** n` along the middle of the lane. That is how the lines can
 * stream along the road and still come to rest exactly where the logo has them.
 */
const lane = {
  middle: [259.25, 254.49, 290.21, 141.49, 357.27, 54.02, 466.24, 7.38] satisfies Curve,
  horizon: 783.95,
  reach: 786.085,
  shrink: 0.919356,
  /** The length of a line, as a share of the way from its start to the start of the next. */
  line: 0.5887,
} as const;

/** The name's letters: their outlines, and the way that a brush takes to paint them. */
export interface LogoLetter {
  letter: string;
  /** The word that the letter belongs to, which sets its colour. */
  word: 'teori' | 'proffs';
  outline: string;
  /**
   * The strokes of the brush in the order that a hand paints them. Each is a little wider than
   * the letter and runs a little past it, so together they cover the whole outline.
   */
  strokes: readonly { d: string; width: number; length: number }[];
}

export const logoLetters: readonly LogoLetter[] = [
  {
    letter: 'T',
    word: 'teori',
    outline: 'M0 296.2H59.21V311.28H37.95V379.9H20.79V311.28H0Z',
    strokes: [
      { d: 'M-6.29 303.75H65.71', width: 19, length: 73 },
      { d: 'M29.37 293V384', width: 21, length: 92 },
    ],
  },
  {
    letter: 'e',
    word: 'teori',
    outline:
      'M72.97 353.96C73.05 354.98 73.24 355.96 73.53 356.91C75.66 363.86 82 366.94 87.45 366.94C92.52 366.94 95.96 365.02 98.58 362.28C99.31 361.51 99.97 360.67 100.54 359.76L113.9 365.78C113.41 366.86 112.86 367.9 112.24 368.9C109.28 373.62 101.62 381.24 87.66 381.24C68.19 381.24 55.8 366.53 55.8 349.7C55.8 329.2 71 317.11 86.42 317.11C102.93 317.11 117.43 328.98 115.83 350.58C115.74 351.71 115.6 352.84 115.39 353.96ZM98.42 342.2C98.39 341.12 98.22 340.07 97.93 339.07C96.73 335.05 93.25 330.82 86.38 330.82C78.48 330.82 75.19 336.4 74.17 338.82C73.72 339.89 73.4 341.02 73.22 342.2Z',
    strokes: [
      { d: 'M67.71 348L107.78 347.9A21.6 24.9 0 1 0 105.28 360.89', width: 20, length: 174 },
    ],
  },
  {
    letter: 'o',
    word: 'teori',
    outline:
      'M155.51 317.07C173.56 317.07 187.8 330.78 187.8 349.18C187.8 367.58 173.56 381.29 155.51 381.29C137.45 381.29 123.21 367.58 123.21 349.18C123.21 330.78 137.45 317.07 155.51 317.07ZM155.37 332.2C146.5 332.2 140.18 339.44 140.18 349.23C140.18 359.03 146.5 366.27 155.37 366.27C164.24 366.27 170.56 359.03 170.56 349.23C170.56 339.44 164.24 332.2 155.37 332.2Z',
    strokes: [
      {
        d: 'M155.51 324.65A23.75 24.55 0 1 0 155.51 373.75A23.75 24.55 0 1 0 155.51 324.65A23.75 24.55 0 0 0 153.03 324.78',
        width: 21,
        length: 156,
      },
    ],
  },
  {
    letter: 'r',
    word: 'teori',
    outline:
      'M197.43 379.9V318.6H213.98V325.12C214.4 324.48 214.87 323.88 215.38 323.32C219.95 318.23 226.41 317.74 229.28 317.92C230.41 317.99 231.54 318.16 232.66 318.44V333.51C231.6 333.15 230.53 332.94 229.45 332.87C213.98 331.91 213.98 344.13 213.98 355V379.9Z',
    strokes: [
      { d: 'M205.71 314V384', width: 21, length: 71 },
      { d: 'M206.21 361C206.21 335 215.71 325.6 236.71 325.6', width: 22, length: 56 },
    ],
  },
  {
    letter: 'i',
    word: 'teori',
    outline: 'M240.26 379.9V318.6H256.89V379.9ZM240.26 312.05V295.5H256.89V312.05Z',
    strokes: [
      { d: 'M248.58 314V384', width: 21, length: 71 },
      { d: 'M235.71 303.8H261.71', width: 21, length: 27 },
    ],
  },
  {
    letter: 'p',
    word: 'proffs',
    outline:
      'M269.09 402.25V318.6H285.66V324.2C286.14 323.73 286.64 323.28 287.15 322.85C294.04 317.13 300.74 317.13 303.93 317.13C316.85 317.13 333.08 328.14 333.08 349.47C333.08 369.18 317.77 381.24 304.17 381.24C299.21 381.24 295.36 381.24 288.36 376.95C287.43 376.38 286.53 375.75 285.66 375.08V402.25ZM300.9 332.24C291.99 332.24 285.62 339.4 285.62 349.25C285.62 359.09 291.99 366.25 300.9 366.25C309.81 366.25 316.18 359.09 316.18 349.25C316.18 339.4 309.81 332.24 300.9 332.24Z',
    strokes: [
      { d: 'M277.37 314V407', width: 21, length: 94 },
      {
        d: 'M274.71 344L279.34 338.82A23.8 24.55 0 1 1 279.34 359.58L274.71 354.4',
        width: 21,
        length: 146,
      },
    ],
  },
  {
    letter: 'r',
    word: 'proffs',
    outline:
      'M342.87 379.9V318.6H359.42V325.12C359.85 324.48 360.32 323.88 360.82 323.32C365.4 318.23 371.86 317.74 374.72 317.92C375.86 317.99 376.98 318.16 378.1 318.44V333.51C377.05 333.15 375.98 332.94 374.9 332.87C359.42 331.91 359.42 344.13 359.42 355V379.9Z',
    strokes: [
      { d: 'M351.15 314V384', width: 21, length: 71 },
      { d: 'M351.65 361C351.65 335 361.15 325.6 382.15 325.6', width: 22, length: 56 },
    ],
  },
  {
    letter: 'o',
    word: 'proffs',
    outline:
      'M414.89 317.07C432.95 317.07 447.19 330.78 447.19 349.18C447.19 367.58 432.95 381.29 414.89 381.29C396.84 381.29 382.59 367.58 382.59 349.18C382.59 330.78 396.84 317.07 414.89 317.07ZM414.76 332.2C405.89 332.2 399.56 339.44 399.56 349.23C399.56 359.03 405.89 366.27 414.76 366.27C423.62 366.27 429.95 359.03 429.95 349.23C429.95 339.44 423.62 332.2 414.76 332.2Z',
    strokes: [
      {
        d: 'M414.9 324.65A23.75 24.55 0 1 0 414.9 373.75A23.75 24.55 0 1 0 414.9 324.65A23.75 24.55 0 0 0 412.41 324.78',
        width: 21,
        length: 156,
      },
    ],
  },
  {
    letter: 'f',
    word: 'proffs',
    outline:
      'M461.95 379.9V332.85H452.11V318.6H461.95H461.95C461.95 297.18 476.96 294.3 484.91 294.3C487.61 294.3 490.11 294.62 492.46 295.2V309.14C491.38 308.68 490.29 308.37 489.17 308.2C486.8 307.83 478.37 307.65 478.37 316V318.6H491.81V332.85H478.37V379.9Z',
    strokes: [
      { d: 'M496.71 302.2C478.71 298 470.16 306 470.16 321V384', width: 22, length: 104 },
      { d: 'M447.71 325.7H495.71', width: 19, length: 49 },
    ],
  },
  {
    letter: 'f',
    word: 'proffs',
    outline:
      'M506.17 379.9V332.85H496.33V318.6H506.17H506.17C506.17 297.18 521.19 294.3 529.13 294.3C531.83 294.3 534.33 294.62 536.68 295.2V309.14C535.61 308.68 534.51 308.37 533.39 308.2C531.02 307.83 522.59 307.65 522.59 316V318.6H536.03V332.85H522.59V379.9Z',
    strokes: [
      { d: 'M540.93 302.2C522.93 298 514.38 306 514.38 321V384', width: 22, length: 104 },
      { d: 'M491.93 325.7H539.93', width: 19, length: 49 },
    ],
  },
  {
    letter: 's',
    word: 'proffs',
    outline:
      'M591.62 333.57L579.34 338.8C578.98 337.83 578.52 336.93 577.97 336.1C574.01 330.19 568.24 330.19 565.81 330.19C564.38 330.19 559.68 331.68 559.68 335.25C559.68 340.28 564.83 341.07 574.06 343.59C583.74 346.22 591.92 350.62 591.92 362.65C591.92 371.92 583.54 381.29 568.18 381.29C551.76 381.29 544.44 371.64 542.39 366.72C541.96 365.67 541.6 364.59 541.33 363.48L553.33 357.94C553.77 359.15 554.32 360.27 555 361.31C557.42 365.03 561.59 368.44 568.38 368.44C574.42 368.44 575.98 364.81 575.98 363.14C575.98 357.24 566.64 356.67 560.16 354.5C555.97 353.1 543.68 349.72 543.68 336.28C543.68 325.39 553.61 317.02 566.86 317.02C579.2 317.02 587.62 323.9 590.44 330.19C590.93 331.27 591.32 332.4 591.62 333.57Z',
    strokes: [
      {
        d: 'M588.21 341C583.71 329.5 576.21 323.6 566.91 323.6C557.71 323.6 551.71 329 551.71 336.2C551.71 345.5 560.21 347.3 567.71 349.2C575.21 351 583.91 353.5 583.91 362.8C583.91 370 577.71 374.9 568.21 374.9C558.21 374.9 549.21 369 544.71 356.5',
        width: 20,
        length: 153,
      },
    ],
  },
];

/** The part of a curve from its start up to the share `t`, as a curve of its own. */
function upTo(curve: Curve, t: number): Curve {
  'worklet';
  const mix = (from: number, to: number) => from + (to - from) * t;
  const [x0, y0, x1, y1, x2, y2, x3, y3] = curve;
  const ax = mix(x0, x1);
  const ay = mix(y0, y1);
  const bx = mix(x1, x2);
  const by = mix(y1, y2);
  const dx = mix(ax, bx);
  const dy = mix(ay, by);
  const ex = mix(bx, mix(x2, x3));
  const ey = mix(by, mix(y2, y3));
  return [x0, y0, ax, ay, dx, dy, mix(dx, ex), mix(dy, ey)];
}

/** A curve in a path that already stands at its start. */
function along([, , x1, y1, x2, y2, x3, y3]: Curve): string {
  'worklet';
  const n = (value: number) => value.toFixed(2);
  return `C${n(x1)} ${n(y1)} ${n(x2)} ${n(y2)} ${n(x3)} ${n(y3)}`;
}

/** A curve in a path that already stands at its end. */
function back([x0, y0, x1, y1, x2, y2]: Curve): string {
  'worklet';
  const n = (value: number) => value.toFixed(2);
  return `C${n(x2)} ${n(y2)} ${n(x1)} ${n(y1)} ${n(x0)} ${n(y0)}`;
}

/** A path with nothing to draw. */
const nothing = 'M0 0';

/** A part of the mark, drawn from its start up to the share `t` of its way. */
function sidesUpTo({ a, b }: Sides, t: number): string {
  'worklet';
  if (t <= 0) return nothing;
  const near = upTo(a, t);
  const far = upTo(b, t);
  return `M${String(a[0])} ${String(a[1])}${along(near)}L${far[6].toFixed(2)} ${far[7].toFixed(2)}${back(far)}Z`;
}

/** The road, drawn from its foot up to the share `t` of its way. */
export function roadUpTo(t: number): string {
  'worklet';
  return sidesUpTo(logoMark.road, t);
}

/** The right edge of the road, drawn from its foot up to the share `t` of its way. */
export function rightEdgeUpTo(t: number): string {
  'worklet';
  return sidesUpTo(logoMark.rightEdge, t);
}

/**
 * The check: its wing up to the share `wing` of its way, and then the left edge of the road up
 * to the share `edge`. The two are one outline, so no seam shows where they meet.
 */
export function checkUpTo(wing: number, edge: number): string {
  'worklet';
  const { a, b } = logoMark.wing;
  if (edge <= 0) return sidesUpTo(logoMark.wing, wing);
  const near = upTo(logoMark.leftEdge.a, edge);
  const far = upTo(logoMark.leftEdge.b, edge);
  const end = `${far[6].toFixed(2)} ${far[7].toFixed(2)}`;
  return `M${String(a[0])} ${String(a[1])}${along(a)}${along(near)}L${end}${back(far)}${back(b)}Z`;
}

/** The share of the lane's middle that lies `s` along it. */
function laneShare(s: number): number {
  'worklet';
  const bend = 1.30846e-9 + s * (-1.225155e-11 + s * 1.180613e-14);
  return s * (2.848024e-3 + s * (9.207652e-7 + s * bend));
}

/** The point `side` halves of a line's width beside the lane's middle, `s` along it. */
function besideLane(s: number, side: 1 | -1): readonly [number, number] {
  'worklet';
  const [x0, y0, x1, y1, x2, y2, x3, y3] = lane.middle;
  const t = laneShare(s);
  const u = 1 - t;
  const x = u * u * u * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3;
  const y = u * u * u * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3;
  const dx = u * u * (x1 - x0) + 2 * u * t * (x2 - x1) + t * t * (x3 - x2);
  const dy = u * u * (y1 - y0) + 2 * u * t * (y2 - y1) + t * t * (y3 - y2);
  // The lines are thinner the farther away they lie.
  const half = (12.6108 + s * (-0.0408527 + s * 3.41734e-5)) / 2;
  const out = (side * half) / Math.hypot(dx, dy);
  const px = x - dy * out;
  const py = y + dx * out;
  // The nearest line is cut off with the road.
  return py > markFoot ? [px + (dx / dy) * (markFoot - py), markFoot] : [px, py];
}

/**
 * The lines of the road up to the share `t` of the road's way. With `ahead` at 0 they lie where
 * the logo has them, and as it falls towards 0 they stream towards the viewer, one line's place
 * for each whole number.
 */
export function laneUpTo(t: number, ahead: number): string {
  'worklet';
  const n = (value: number) => value.toFixed(2);
  const place = (lines: number) => lane.horizon - lane.reach * lane.shrink ** lines;
  let path = nothing;
  for (let line = -Math.floor(ahead) - 1; line < 8 - ahead; line += 1) {
    const from = place(line + ahead);
    const to = place(line + ahead + lane.line);
    // A line shows when it has reached the picture, on the part of the road that is drawn.
    if (to > 3 && laneShare(to) <= Math.min(1, t * 1.04)) {
      const start = Math.max(0, from);
      const [ax, ay] = besideLane(start, -1);
      const [bx, by] = besideLane(to, -1);
      const [cx, cy] = besideLane(to, 1);
      const [dx, dy] = besideLane(start, 1);
      const [lx, ly] = besideLane((start + to) / 2, -1);
      const [rx, ry] = besideLane((start + to) / 2, 1);
      const left = `${n(2 * lx - (ax + bx) / 2)} ${n(2 * ly - (ay + by) / 2)}`;
      const right = `${n(2 * rx - (cx + dx) / 2)} ${n(2 * ry - (cy + dy) / 2)}`;
      path += `M${n(ax)} ${n(ay)}Q${left} ${n(bx)} ${n(by)}`;
      path += `L${n(cx)} ${n(cy)}Q${right} ${n(dx)} ${n(dy)}Z`;
    }
  }
  return path;
}
