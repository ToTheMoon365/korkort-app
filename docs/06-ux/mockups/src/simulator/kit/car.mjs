// A small family car of our own: no maker's shape, name or mark.
import {
  bump,
  box,
  clamp,
  curve,
  disc,
  egg,
  limb,
  line,
  mix,
  outline,
  rounded,
  smax,
  smin,
  ss,
} from './solid.mjs';

export const CAR = {
  front: 1.33,
  rear: -1.35,
  radius: 0.34,
  track: 0.8,
  half: 0.915,
  long: [-2.23, 2.19],
  top: 1.5,
};
const lowerLine = outline(
  curve([
    [1.92, 0.2],
    [2.1, 0.262],
    [2.17, 0.4],
    [2.183, 0.55],
    [2.155, 0.672],
    [2.07, 0.765],
    [1.82, 0.848],
    [1.42, 0.915],
    [1.04, 0.962],
    [0.6, 0.982],
    [-0.4, 0.998],
    [-1.4, 1.028],
    [-1.92, 1.05],
    [-2.13, 1.02],
    [-2.19, 0.86],
    [-2.225, 0.64],
    [-2.205, 0.42],
    [-2.09, 0.262],
    [-1.88, 0.2],
    [-1.2, 0.19],
    [0, 0.185],
    [1.2, 0.19],
  ]),
);
const roofLine = outline(
  curve([
    [1.24, 0.86],
    [1.0, 1.0],
    [0.64, 1.208],
    [0.3, 1.372],
    [0.02, 1.452],
    [-0.45, 1.497],
    [-1.05, 1.484],
    [-1.52, 1.432],
    [-1.83, 1.366],
    [-1.95, 1.24],
    [-2.09, 1.04],
    [-2.08, 0.86],
    [-1.2, 0.8],
    [0.2, 0.8],
  ]),
);
const bow = (x, a) =>
  x + 0.17 * (a / 0.9) ** 2.4 * ss(0.8, 2.0, x) - 0.12 * (a / 0.9) ** 2.6 * ss(0.9, 2.0, -x);
const axle = (x, z) =>
  Math.min(Math.hypot(x - CAR.front, z - CAR.radius), Math.hypot(x - CAR.rear, z - CAR.radius));
export function wide(x, z) {
  const a = axle(x, z);
  return (
    0.905 -
    0.12 * ss(1.35, 2.25, x) -
    0.085 * ss(1.35, 2.3, -x) -
    0.05 * ss(0.44, 0.19, z) -
    0.055 * ss(0.8, 1.04, z) +
    0.011 * bump(z, 0.835 - 0.022 * x, 0.028) -
    0.02 * bump(z, 0.6, 0.13) * ss(1.0, 0.7, Math.abs(x)) +
    0.024 * ss(0.56, 0.41, a)
  );
}
const wideTop = (x, z) => {
  const t = clamp((z - 1.0) / 0.4, -0.5, 1.4);
  return (
    0.808 -
    0.1 * t -
    0.078 * Math.max(t, 0) ** 2 -
    0.07 * ss(0.5, 2.0, -x) -
    0.045 * ss(0.1, 1.1, x)
  );
};
export const lower = (x, y, z) => {
  const a = Math.abs(y),
    k = 0.075 + 0.2 * ss(1.65, 2.15, Math.abs(x));
  return smax(
    lowerLine(
      bow(x, a),
      z + 0.036 * (a / 0.9) ** 2 * ss(0.7, 0.9, z) - 0.007 * bump(a, 0.5, 0.07) * ss(0.9, 1.5, x),
    ),
    a - wide(x, z),
    k,
  );
};
export const cabin = (x, y, z) => {
  const a = Math.abs(y);
  return smax(
    roofLine(
      x + 0.13 * (a / 0.75) ** 2.2 * ss(-0.2, 0.8, x) - 0.07 * (a / 0.75) ** 2.2 * ss(1.0, 1.9, -x),
      z + 0.05 * (a / 0.6) ** 2.2 * ss(1.2, 1.45, z),
    ),
    a - wideTop(x, z),
    0.1,
  );
};
const shell = (x, y, z) => smin(lower(x, y, z), cabin(x, y, z), 0.03);

// ------------------------------------------------ the openings, seen from the side, from the front and from behind
const sideFront = outline(
    rounded([
      [0.93, 1.028, 0.03],
      [0.36, 1.342, 0.09],
      [-0.02, 1.418, 0.3],
      [-0.262, 1.434, 0.03],
      [-0.262, 1.032, 0.03],
    ]),
  ),
  sideRear = outline(
    rounded([
      [-0.33, 1.034, 0.03],
      [-0.33, 1.435, 0.03],
      [-0.85, 1.43, 0.3],
      [-1.245, 1.39, 0.03],
      [-1.245, 1.055, 0.03],
    ]),
  ),
  sideLast = outline(
    rounded([
      [-1.305, 1.06, 0.02],
      [-1.305, 1.382, 0.03],
      [-1.5, 1.342, 0.12],
      [-1.76, 1.13, 0.05],
      [-1.74, 1.075, 0.03],
    ]),
  );
const sideGlass = (x, y, z) =>
  Math.max(Math.min(sideFront(x, z), sideRear(x, z), sideLast(x, z)), 0.4 - Math.abs(y));
const frontGlass = (x, y, z) => {
  const a = Math.abs(y);
  return Math.max(
    smax(
      smax(a - (wideTop(x, z) - 0.062), z - 1.392 + 0.05 * (a / 0.6) ** 2, 0.09),
      0.985 + 0.02 * (a / 0.7) ** 2 - z,
      0.05,
    ),
    0.12 - x,
  );
};
const backGlass = (x, y, z) => {
  const a = Math.abs(y);
  return Math.max(
    smax(smax(a - (wideTop(x, z) - 0.075), z - 1.335, 0.08), 1.085 - z, 0.08),
    x + 1.7,
  );
};
export const glass = (x, y, z) =>
  Math.min(sideGlass(x, y, z), frontGlass(x, y, z), backGlass(x, y, z));
export const roofGlass = (x, y, z) => Math.max(box(x + 0.62, y, 0, 0.62, 0.44, 1, 0.09), 1.3 - z);
const lampLine = outline(
    rounded([
      [0.36, 0.688, 0.02],
      [0.6, 0.722, 0.1],
      [1.0, 0.79, 0.02],
      [1.0, 0.71, 0.02],
      [0.66, 0.632, 0.05],
      [0.42, 0.634, 0.03],
    ]),
  ),
  tailLine = outline(
    rounded([
      [0.3, 0.93, 0.02],
      [0.6, 0.96, 0.1],
      [1.0, 0.965, 0.02],
      [1.0, 0.84, 0.02],
      [0.7, 0.83, 0.05],
      [0.3, 0.885, 0.02],
    ]),
  );
export const headlamp = (x, y, z) => Math.max(lampLine(Math.abs(y), z), 1.62 - x),
  taillamp = (x, y, z) => Math.max(tailLine(Math.abs(y), z), x + 1.84);
const intakeLine = outline(
  rounded([
    [-0.56, 0.3, 0.03],
    [-0.62, 0.43, 0.03],
    [0.62, 0.43, 0.03],
    [0.56, 0.3, 0.03],
  ]),
);
export const intake = (x, y, z) => Math.max(intakeLine(y, z), 1.9 - x);
const wells = (x, y, z) =>
  Math.max(
    Math.min(Math.hypot(x - CAR.front, z - 0.35), Math.hypot(x - CAR.rear, z - 0.35)) - 0.392,
    0.5 - Math.abs(y),
  );
const inside = (x, y, z) =>
  Math.max(
    Math.min(cabin(x, y, z) + 0.05, Math.max(lower(x, y, z) + 0.09, Math.abs(x + 0.35) - 1.3)),
    0.36 - z,
  );
/** The painted body, hollow, with its openings. */
export const body = (x, y, z) =>
  Math.max(
    shell(x, y, z),
    -inside(x, y, z),
    -glass(x, y, z),
    -wells(x, y, z),
    -Math.max(headlamp(x, y, z), -(shell(x, y, z) + 0.07)),
    -Math.max(intake(x, y, z), -(shell(x, y, z) + 0.06)),
    -Math.max(taillamp(x, y, z), -(shell(x, y, z) + 0.035)),
  );
/** Where the body is dark plastic and not paint. */
export const cladding = (x, y, z) => {
  const a = Math.min(Math.hypot(x - CAR.front, z - 0.35), Math.hypot(x - CAR.rear, z - 0.35));
  return Math.min(
    Math.max(a - 0.43, 0.3 - Math.abs(y)),
    z - 0.29 - 0.075 * ss(1.55, 1.9, Math.abs(x)),
  );
};
export { shell, wells, inside };
const handle = (x, y, z) =>
  Math.min(
    ...[-0.13, -1.09].map((h) => {
      const w = wide(h, 0.885);
      return box(
        x - h,
        Math.abs(y) - w - 0.006,
        z - 0.885 - 0.01 * (h < -1 ? 1 : 0),
        0.095,
        0.014,
        0.016,
        0.013,
      );
    }),
  );
const mirror = (x, y, z) => {
  const a = Math.abs(y);
  return smin(
    smax(
      smin(
        box(
          x - 0.69 + 0.12 * (a - 1.0),
          a - 1.005,
          z - 1.07 - 0.05 * (a - 1.0),
          0.075,
          0.118,
          0.07,
          0.05,
        ),
        egg(x - 0.72, a - 0.99, z - 1.07, 0.09, 0.11, 0.07),
        0.03,
      ),
      0.648 - x,
      0.012,
    ),
    limb(x, a, z, [0.72, 0.84, 0.985], [0.71, 0.92, 1.015], 0.024, 0.02),
    0.025,
  );
};
const fin = (x, y, z) =>
  smax(egg(x + 1.4, y, z - 1.435, 0.13, 0.035, 0.1), -(x + 1.4) * 0.5 - 0.055, 0.02);
export const extras = { handle, mirror, fin };
export const mirrorGlass = (x, y, z) => Math.max(Math.abs(y) < 0.9 ? 1 : -1, x - 0.655);

// ------------------------------------------------ the lines of the doors, which the drawing puts on the paint
export const seams = {
  side: [
    line(
      curve(
        [
          [0.95, 1.0],
          [0.9, 0.8],
          [0.87, 0.55],
          [0.83, 0.36],
          [0.8, 0.3],
        ],
        false,
      ),
    ),
    line([
      [-0.296, 1.44],
      [-0.3, 0.98],
      [-0.315, 0.3],
    ]),
    line(
      curve(
        [
          [-1.275, 1.4],
          [-1.275, 1.06],
          [-1.25, 0.95],
          [-1.05, 0.79],
          [-0.93, 0.62],
          [-0.9, 0.42],
          [-0.9, 0.3],
        ],
        false,
      ),
    ),
    line([
      [0.8, 0.3],
      [-0.9, 0.3],
    ]),
    line(
      curve(
        [
          [0.95, 0.985],
          [1.3, 0.93],
          [1.72, 0.852],
          [1.86, 0.79],
        ],
        false,
      ),
    ),
    (u, v) => Math.abs(box(u + 1.62, v - 0.86, 0, 0.075, 0.075, 1, 0.025)),
  ],
  top: [
    line(
      curve(
        [
          [1.02, 0],
          [1.0, 0.45],
          [0.95, 0.8],
        ],
        false,
      ),
    ),
    line(
      curve(
        [
          [2.12, 0],
          [2.09, 0.3],
          [1.93, 0.6],
        ],
        false,
      ),
    ),
    line(
      curve(
        [
          [1.93, 0.6],
          [1.5, 0.735],
          [0.95, 0.8],
        ],
        false,
      ),
    ),
    (u, v) => Math.abs(box(u + 0.62, v, 0, 0.632, 0.452, 1, 0.095)),
  ],
  back: [
    line(
      curve(
        [
          [0, 0.5],
          [0.45, 0.505],
          [0.56, 0.58],
          [0.62, 0.8],
          [0.68, 1.06],
        ],
        false,
      ),
    ),
  ],
};

// ------------------------------------------------ the inside, and whoever drives
const seat = (x, y, z) => {
  const a = Math.abs(y) - 0.36,
    back = (cx) => {
      const t = (z - 0.62) * 0.22;
      return smin(
        box(x - cx + 0.2 + t, a, z - 0.78, 0.055, 0.22, 0.3, 0.05),
        box(x - cx + 0.29, a, z - 1.17, 0.04, 0.12, 0.075, 0.035),
        0.03,
      );
    };
  return Math.min(
    smin(back(0.0), box(x - 0.08, a, z - 0.5, 0.26, 0.23, 0.07, 0.05), 0.05),
    smin(
      box(x + 1.03 + (z - 0.6) * 0.25, y, z - 0.8, 0.06, 0.6, 0.27, 0.05),
      box(x + 0.82, y, z - 0.52, 0.24, 0.6, 0.07, 0.05),
      0.05,
    ),
  );
};
const dash = (x, y, z) => {
  const a = Math.abs(y);
  return smin(
    smax(box(x - 0.84, y, z - 0.83, 0.17, 0.72, 0.12, 0.06), a - 0.76, 0.03),
    box(x - 0.58, y - 0.36, z - 0.93, 0.05, 0.16, 0.04, 0.03),
    0.04,
  );
};
const wheelIn = (x, y, z) => {
  const c = Math.cos(0.42),
    s = Math.sin(0.42),
    u = (x - 0.4) * c + (z - 0.86) * s,
    w = -(x - 0.4) * s + (z - 0.86) * c,
    v = y - 0.36,
    r = Math.hypot(v, w);
  return Math.min(
    Math.hypot(r - 0.178, u) - 0.016,
    box(u, v, w, 0.012, 0.17, 0.02, 0.01),
    Math.hypot(u, v, w) - 0.05,
  );
};
export const interior = (x, y, z) =>
  Math.min(
    seat(x, y, z),
    dash(x, y, z),
    wheelIn(x, y, z),
    box(x + 0.35, y, z - 0.36, 1.4, 0.74, 0.03, 0.02),
  );
export { mix, disc };
