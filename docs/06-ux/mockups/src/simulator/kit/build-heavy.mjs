// The bus and the lorry, of our own shape: no maker's form, name or mark. node build-heavy.mjs [bus|truck]
import { DIR, Model, surface, tube, turned, joined } from './model.mjs';
import {
  box,
  bump,
  clamp,
  curve,
  disc,
  egg,
  limb,
  mix,
  outline,
  rounded,
  smax,
  smin,
  ss,
} from './solid.mjs';
const not =
    (f, d = 0) =>
    (x, y, z) =>
      d - f(x, y, z),
  which = process.argv.slice(2);
const rect = (x0, z0, x1, z1, r = 0.06) =>
  outline(
    rounded([
      [x0, z0, r],
      [x1, z0, r],
      [x1, z1, r],
      [x0, z1, r],
    ]),
  );
const near = (f, a, b, n = 40) => {
  for (let i = 0; i < n; i++) {
    const c = (a + b) / 2;
    if (f(c) < 0) a = c;
    else b = c;
  }
  return a;
};
/** A heavy wheel, with its face towards +y: a tyre, a steel dish and ten nuts. */
function wheel(m, R, deep) {
  const r = R * 0.6,
    w = 0.145,
    t = turned(
      [
        [r - 0.01, -w * 0.9],
        [r + 0.02, -w],
        [R - 0.05, -w * 1.02],
        [R - 0.012, -w * 0.9],
        [R, -w * 0.72],
        [R, -w * 0.42],
        [R - 0.014, -w * 0.38],
        [R - 0.014, -w * 0.3],
        [R, -w * 0.26],
        [R, w * 0.26],
        [R - 0.014, w * 0.3],
        [R - 0.014, w * 0.38],
        [R, w * 0.42],
        [R, w * 0.72],
        [R - 0.012, w * 0.9],
        [R - 0.05, w * 1.02],
        [r + 0.02, w],
        [r - 0.01, w * 0.9],
      ],
      36,
    );
  m.add('tyre', t.P, t.N, t.I, null, { wheel: 1, deep });
  const f = deep
      ? [
          [r, w * 0.92],
          [r - 0.012, w * 0.93],
          [r - 0.022, w * 0.8],
          [r - 0.03, w * 0.1],
          [r - 0.06, -w * 0.05],
          [r * 0.52, -w * 0.05],
          [r * 0.5, w * 0.5],
          [r * 0.44, w * 0.62],
          [0.001, w * 0.64],
        ]
      : [
          [r, w * 0.92],
          [r - 0.012, w * 0.93],
          [r - 0.024, w * 0.75],
          [r - 0.045, w * 0.55],
          [r - 0.07, w * 0.62],
          [r * 0.6, w * 0.95],
          [r * 0.5, w * 0.98],
          [r * 0.46, w * 1.25],
          [r * 0.36, w * 1.36],
          [0.001, w * 1.38],
        ],
    h = turned(f, 36);
  m.add('hub', h.P, h.N, h.I, null, { wheel: 1, deep });
  const nut = (x, y, z) => {
    const S = Math.PI / 5,
      a = Math.atan2(z, x),
      k = a - S * Math.round(a / S),
      q = Math.hypot(x, z);
    return disc(
      q * Math.cos(k) - r * 0.68,
      y - w * (deep ? -0.02 : 0.82),
      q * Math.sin(k),
      0.014,
      0.03,
      0.005,
    );
  };
  m.solid('steel', nut, {
    lo: [-R, -0.12, -R],
    hi: [R, 0.25, R],
    h: 0.013,
    error: 0.003,
    extra: { wheel: 1, deep },
  });
}
const plate = (m, x, z, s) => {
  const w = 0.26,
    h = 0.056,
    P = [],
    N = [];
  for (const [a, b] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ]) {
    P.push(x, a * w * s, z + b * h);
    N.push(s, 0, 0);
  }
  m.add('plate', P, N, [0, 1, 2, 0, 2, 3], null);
};

if (!which.length || which.includes('bus')) {
  const m = new Model('bus'),
    F = 3.15,
    B = -2.75,
    R = 0.47,
    W = 1.275,
    lo = [-6.0, -1.34, 0.2],
    hi = [6.0, 1.34, 3.2],
    H = 0.05;
  const lean = (z) => 0.2 * ss(0.95, 3.0, z),
    shell = (x, y, z) => {
      const a = Math.abs(y),
        k = ss(4.6, 5.9, x),
        q = ss(5.2, 5.95, -x);
      return box(
        x +
          (0.2 * (a / W) ** 2.5 + lean(z)) * k -
          0.05 * (a / W) ** 2.5 * q -
          0.05 * ss(1, 3, z) * q,
        a + 0.05 * ss(1.1, 3.0, z) + 0.02 * ss(0.55, 0.3, z),
        z - 1.72,
        5.9,
        W,
        1.4,
        0.2,
      );
    };
  const wells = (x, y, z) =>
    Math.max(
      Math.min(Math.hypot(x - F, z - R), Math.hypot(x - B, z - R)) - 0.58,
      0.72 - Math.abs(y),
      z - 1.12,
    );
  const leftBand = rect(-5.35, 1.12, 5.1, 2.58, 0.1),
    rightBand = rect(-5.35, 1.12, 5.36, 2.58, 0.1),
    doorA = rect(4.28, 0.36, 5.36, 2.58, 0.08),
    doorB = rect(-0.62, 0.36, 0.78, 2.58, 0.08),
    frontBand = (y, z) => box(y, z - 1.86, 0, 1.24, 0.98, 1, 0.14);
  const panesL = [
      [-5.28, -4.0],
      [-3.94, -2.55],
      [-2.49, -1.1],
      [-1.04, 0.35],
      [0.41, 1.8],
      [1.86, 3.25],
      [3.31, 4.12],
      [4.2, 5.02],
    ].map(([a, b], i) => rect(a, i === 7 ? 1.18 : 1.2, b, 2.5, 0.06)),
    panesR = [
      [-5.28, -4.0],
      [-3.94, -2.55],
      [-2.49, -0.72],
      [0.88, 2.4],
      [2.46, 4.18],
    ].map(([a, b]) => rect(a, 1.2, b, 2.5, 0.06)),
    leaves = [
      [4.36, 4.79],
      [4.85, 5.28],
      [-0.55, 0.05],
      [0.11, 0.71],
    ].map(([a, b]) => rect(a, 0.5, b, 2.5, 0.05));
  const all = (list) => (x, z) => {
      let d = 9;
      for (const f of list) d = Math.min(d, f(x, z));
      return d;
    },
    L = all(panesL),
    Rr = all([...panesR, ...leaves]);
  const front = (x, y, z) => Math.max(box(y, z - 1.78, 0, 1.16, 0.74, 1, 0.12), 4.9 - x),
    back = (x, y, z) => Math.max(box(y, z - 2.05, 0, 0.98, 0.42, 1, 0.1), x + 5.4),
    sign = (x, y, z) => Math.max(box(y, z - 2.72, 0, 0.92, 0.12, 1, 0.03), 4.9 - x);
  const glass = (x, y, z) =>
    Math.min(
      Math.max(y > 0 ? L(x, z) : Rr(x, z), 0.95 - Math.abs(y)),
      front(x, y, z),
      back(x, y, z),
    );
  const band = (x, y, z) =>
    Math.min(
      Math.max(
        y > 0 ? leftBand(x, z) : Math.min(rightBand(x, z), doorA(x, z), doorB(x, z)),
        0.95 - Math.abs(y),
      ),
      Math.max(frontBand(y, z), 4.95 - x),
      Math.max(box(y, z - 2.05, 0, 1.05, 0.5, 1, 0.12), x + 5.4),
    );
  const lampF = (x, y, z) =>
      Math.max(
        outline(
          rounded([
            [0.66, 0.62, 0.04],
            [1.02, 0.6, 0.05],
            [1.3, 0.68, 0.02],
            [1.3, 0.84, 0.02],
            [1.0, 0.8, 0.08],
            [0.68, 0.74, 0.03],
          ]),
        )(Math.abs(y), z),
        5.1 - x,
      ),
    lampB = (x, y, z) =>
      Math.max(
        Math.min(
          box(Math.abs(y) - 1.1, z - 1.08, 0, 0.07, 0.34, 1, 0.03),
          box(Math.abs(y) - 1.0, z - 2.86, 0, 0.12, 0.035, 1, 0.02),
        ),
        x + 5.4,
      );
  const inside = (x, y, z) => box(x, y, z - 1.72, 5.72, 1.19, 1.28, 0.12),
    body = (x, y, z) =>
      Math.max(shell(x, y, z), -inside(x, y, z), -glass(x, y, z), -wells(x, y, z)),
    wheelsAt = (x, y, z) => {
      const a = Math.abs(y) - 1.08;
      return Math.min(
        disc(x - F, a, z - R, R - 0.01, 0.14, 0.03),
        disc(x - B, a, z - R, R - 0.01, 0.14, 0.03),
      );
    };
  const seats = (x, y, z) => {
    let d = box(x + 0.1, y, z - 0.38, 5.5, 1.18, 0.03, 0.01);
    const a = Math.abs(y);
    for (const s of [-4.75, -3.9, -1.65, 1.45, 2.3]) {
      const h = s < -2 ? 0.3 : 0;
      if (s === -1.65 || s > 0 || true)
        d = Math.min(
          d,
          smin(
            box(x - s + 0.24, a - 0.72, z - 1.02 - h, 0.05, 0.42, 0.42, 0.05),
            box(x - s, a - 0.72, z - 0.72 - h, 0.24, 0.42, 0.06, 0.05),
            0.04,
          ),
        );
    }
    return Math.min(
      d,
      box(x + 4.3, y, z - 0.52, 1.4, 1.16, 0.16, 0.02),
      smin(
        box(x - 4.6, y - 0.6, z - 0.95, 0.24, 0.24, 0.07, 0.04),
        box(x - 4.36, y - 0.6, z - 1.35, 0.06, 0.24, 0.42, 0.05),
        0.04,
      ),
      box(x - 5.35, y - 0.3, z - 0.85, 0.2, 0.8, 0.32, 0.08),
    );
  };
  const shade = (x, y, z) => Math.min(body(x, y, z), wheelsAt(x, y, z), seats(x, y, z), z),
    open = [not(wells), not(lampF), not(lampB)],
    skin = surface(shell, lo, hi, H);
  const stripe = (x, y, z) => Math.max(z - (0.92 + 0.1 * ss(-5, 5, x)), 0.42 - z);
  m.piece('paint', shell, skin, {
    keep: [...open, not(band), not(stripe), (x, y, z) => 0.42 - z],
    ao: shade,
    error: 0.002,
  });
  m.piece('second', shell, skin, { keep: [...open, not(band), stripe], ao: shade, error: 0.002 });
  m.piece('plastic', shell, skin, {
    keep: [not(wells), not(band), (x, y, z) => z - 0.42],
    ao: shade,
    error: 0.002,
  });
  m.piece('gloss', shell, skin, { keep: [band, not(glass), not(sign)], error: 0.002 });
  const patch = (mat, f, keep, o) =>
    m.piece(mat, f, surface(f, o.lo || lo, o.hi || hi, o.h || H), {
      keep,
      error: o.error ?? 0.002,
      ...o,
    });
  patch(
    'glass',
    (x, y, z) => shell(x, y, z) + 0.012,
    (x, y, z) => glass(x, y, z) - 0.012,
    {},
  );
  patch('lamp', (x, y, z) => shell(x, y, z) + 0.03, lampF, {
    lo: [5.0, -1.3, 0.5],
    hi: [6, 1.3, 0.95],
    h: 0.03,
  });
  patch(
    'glow',
    (x, y, z) => shell(x, y, z) + 0.012,
    (x, y, z) => Math.max(lampF(x, y, z) + 0.035, 0.71 - z - 0.05 * (Math.abs(y) - 1)),
    { lo: [5.0, -1.3, 0.5], hi: [6, 1.3, 0.95], h: 0.025 },
  );
  patch('lens', (x, y, z) => shell(x, y, z) + 0.001, lampF, {
    lo: [5.0, -1.3, 0.5],
    hi: [6, 1.3, 0.95],
    h: 0.03,
  });
  patch('tail', (x, y, z) => shell(x, y, z) - 0.004, lampB, {
    lo: [-6, -1.3, 0.7],
    hi: [-5.4, 1.3, 2.95],
    h: 0.03,
  });
  patch(
    'tailglow',
    (x, y, z) => shell(x, y, z) - 0.007,
    (x, y, z) => Math.max(lampB(x, y, z) + 0.022, 1.12 - z),
    { lo: [-6, -1.3, 0.7], hi: [-5.4, 1.3, 1.45], h: 0.02 },
  );
  const under = (x, y, z) => Math.max(shell(x, y, z) + 0.025, -wells(x, y, z), z - 0.5);
  patch(
    'dark',
    (x, y, z) => Math.max(shell(x, y, z) + 0.03, -wells(x, y, z)),
    (x, y, z) =>
      Math.max(
        shell(x, y, z) + 0.032,
        z - 1.14,
        Math.max(0.64 - Math.abs(y), Math.min(Math.abs(x - F), Math.abs(x - B)) - 0.62),
      ),
    { h: 0.06, ao: shade, error: 0.008 },
  );
  patch('lining', inside, [not(glass, -0.004), (x, y, z) => 0.4 - z], {
    flip: true,
    h: 0.09,
    error: 0.006,
  });
  patch('cloth', seats, [], {
    lo: [-5.8, -1.25, 0.3],
    hi: [5.7, 1.25, 1.95],
    h: 0.06,
    ao: shade,
    error: 0.008,
  });
  const poles = [];
  for (const [x, y] of [
    [1.1, 0.42],
    [-1.2, 0.42],
    [1.1, -0.42],
    [-1.2, -0.42],
    [3.0, -0.45],
    [-3.4, 0.35],
  ])
    poles.push(
      tube(
        [
          [x, y, 0.4],
          [x, y, 2.98],
        ],
        0.017,
        7,
        false,
      ),
    );
  for (const s of [-1, 1])
    poles.push(
      tube(
        [
          [-5, s * 0.42, 2.72],
          [3.4, s * 0.42, 2.72],
        ],
        0.017,
        7,
        false,
      ),
    );
  const p = joined(poles);
  m.add('pole', p.P, p.N, p.I);
  const x0 = near((x) => shell(x, 0, 2.72), 4, 6.2) - 0.03,
    y1 = 0.9,
    z1 = 0.11,
    tilt = 0.0;
  m.add(
    'board',
    [x0, -y1, 2.72 - z1, x0, y1, 2.72 - z1, x0, y1, 2.72 + z1, x0, -y1, 2.72 + z1],
    [1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0],
    [0, 1, 2, 0, 2, 3],
    null,
    { uv: 1 },
  );
  const arm = joined(
    [-1, 1].map((s) =>
      tube(
        [
          [5.45, s * 1.12, 2.78],
          [5.95, s * 1.28, 2.82],
          [6.12, s * 1.36, 2.7],
          [6.12, s * 1.36, 2.55],
        ],
        0.022,
        8,
      ),
    ),
  );
  m.add('plastic', arm.P, arm.N, arm.I);
  m.solid(
    'plastic',
    (x, y, z) => box(x - 6.13, Math.abs(y) - 1.36, z - 2.28, 0.05, 0.1, 0.26, 0.04),
    { lo: [6, -1.6, 1.95], hi: [6.3, 1.6, 2.6], h: 0.025, error: 0.002 },
  );
  m.solid(
    'gloss',
    (x, y, z) =>
      Math.min(
        box(x - 5.35, y + 0.05, z - 1.15, 0.03, 0.02, 0.02),
        limb(x, Math.abs(y), z, [5.72, 0.12, 1.12], [5.62, 0.75, 1.22], 0.012),
      ),
    { lo: [5.3, -0.9, 1], hi: [5.9, 0.9, 1.4], h: 0.012, error: 0.002 },
  );
  plate(m, near((x) => shell(x, 0, 0.5), 4, 6.2) + 0.006, 0.5, 1);
  plate(m, -near((x) => shell(-x, 0, 0.72), 4, 6.2) - 0.006, 0.72, -1);
  const solid = (x, y, z) => Math.min(Math.max(shell(x, y, z), -wells(x, y, z)), wheelsAt(x, y, z));
  m.piece('caster', solid, surface(solid, [-6.1, -1.4, -0.05], [6.1, 1.4, 3.2], 0.13), {
    error: 0.03,
  });
  wheel(m, R, false);
  m.together().save(DIR, {
    wheels: [
      [F, 1.1],
      [F, -1.1],
      [B, 1.1],
      [B, -1.1],
    ],
    radius: R,
    long: [-5.95, 5.95],
    half: 1.29,
  });
}

if (!which.length || which.includes('truck')) {
  const m = new Model('truck'),
    F = 2.95,
    B = -2.35,
    R = 0.48,
    H = 0.036,
    A = 1.225;
  const cab = (x, y, z) => {
    const a = Math.abs(y),
      k = ss(3.0, 4.2, x);
    return smax(
      box(
        x - 3.2 + (0.17 * (a / A) ** 2.6 + 0.2 * ss(1.55, 2.95, z) + 0.03 * ss(0.85, 0.5, z)) * k,
        a + 0.045 * ss(1.6, 2.9, z),
        z - 1.78,
        1.12,
        A,
        1.32,
        0.14,
      ),
      0.18 * (x - 3.0) + z - 3.13,
      0.2,
    );
  };
  const wells = (x, y, z) => Math.max(Math.hypot(x - F, z - R) - 0.6, 0.7 - Math.abs(y), z - 1.12),
    front = (x, y, z) => Math.max(box(y, z - 2.13, 0, 1.12, 0.47, 1, 0.12), 3.5 - x),
    sideLine = outline(
      rounded([
        [2.62, 1.72, 0.05],
        [3.86, 1.62, 0.08],
        [3.74, 2.52, 0.12],
        [2.62, 2.52, 0.08],
      ]),
    ),
    side = (x, y, z) => Math.max(sideLine(x, z), 0.9 - Math.abs(y)),
    glass = (x, y, z) => Math.min(front(x, y, z), side(x, y, z));
  const grille = (x, y, z) =>
      Math.max(
        outline(
          rounded([
            [-0.82, 0.92, 0.06],
            [0.82, 0.92, 0.06],
            [0.9, 1.5, 0.08],
            [-0.9, 1.5, 0.08],
          ]),
        )(y, z),
        3.7 - x,
      ),
    lampF = (x, y, z) =>
      Math.max(
        outline(
          rounded([
            [0.74, 0.62, 0.04],
            [1.24, 0.66, 0.04],
            [1.24, 0.86, 0.03],
            [1.0, 0.85, 0.06],
            [0.74, 0.79, 0.04],
          ]),
        )(Math.abs(y), z),
        3.6 - x,
      ),
    bumper = (x, y, z) => z - 0.88 + 0.05 * ss(3.6, 4.2, x);
  const load = (x, y, z) => box(x + 1.27, y, z - 2.32, 3.03, 1.262, 1.27, 0.035),
    frame = (x, y, z) =>
      Math.min(
        box(x + 0.3, Math.abs(y) - 0.42, z - 0.86, 3.9, 0.05, 0.13, 0.02),
        box(x + 0.35, Math.abs(y) - 1.12, z - 0.72, 0.42, 0.1, 0.24, 0.08),
        box(x + 0.2, Math.abs(y) - 1.2, z - 0.62, 1.35, 0.016, 0.05, 0.01),
        box(x + 0.2, Math.abs(y) - 1.2, z - 0.86, 1.35, 0.016, 0.05, 0.01),
        box(x + 4.22, y, z - 0.6, 0.05, 1.15, 0.07, 0.02),
        box(x + 1.27, y, z - 1.02, 3.0, 1.2, 0.03, 0.01),
        box(x + 1.27, Math.abs(y) - 0.55, z - 0.98, 3.0, 0.04, 0.06, 0.01),
      );
  const mud = (x, y, z) =>
      Math.max(
        Math.abs(Math.hypot(x - B, z - R) - 0.58) - 0.014,
        0.86 - Math.abs(y),
        Math.abs(y) - 1.24,
        0.42 - z,
      ),
    wheelsAt = (x, y, z) => {
      const a = Math.abs(y) - 1.07;
      return Math.min(
        disc(x - F, a, z - R, R, 0.14, 0.03),
        disc(x - B, a + 0.05, z - R, R, 0.2, 0.03),
      );
    };
  const inside = (x, y, z) => box(x - 3.18, y, z - 1.95, 1.0, 1.13, 0.98, 0.1),
    seat = (x, y, z) => {
      const a = Math.abs(y) - 0.62;
      return Math.min(
        smin(
          box(x - 2.72, a, z - 1.75, 0.07, 0.25, 0.42, 0.06),
          box(x - 3.02, a, z - 1.36, 0.28, 0.25, 0.08, 0.05),
          0.05,
        ),
        box(x - 3.92, y, z - 1.42, 0.22, 1.05, 0.16, 0.08),
      );
    },
    shade = (x, y, z) =>
      Math.min(
        Math.max(cab(x, y, z), -inside(x, y, z), -glass(x, y, z), -wells(x, y, z)),
        load(x, y, z),
        wheelsAt(x, y, z),
        frame(x, y, z),
        z,
      );
  const lo = [2.0, -1.3, 0.4],
    hi = [4.4, 1.3, 3.2],
    skin = surface(cab, lo, hi, H),
    open = [not(wells), not(glass), not(lampF), not(grille)],
    line = (x, y, z) => {
      const a = Math.abs(y);
      if (a < 0.9) return 9;
      return Math.min(Math.abs(Math.max(Math.abs(x - 3.2) - 0.66, z - 2.64, 0.98 - z)), 9);
    };
  const patch = (mat, f, keep, o) =>
      m.piece(mat, f, surface(f, o.lo || lo, o.hi || hi, o.h || H), {
        keep,
        error: o.error ?? 0.002,
        ...o,
      }),
    band = (x, y, z) =>
      Math.min(
        Math.max(box(y, z - 2.13, 0, 1.2, 0.55, 1, 0.14), 3.45 - x),
        Math.max(sideLine(x, z) - 0.035, 0.9 - Math.abs(y)),
      );
  m.piece('paint', cab, skin, {
    keep: [...open, not(band), not(bumper), (x, y, z) => 0.006 - line(x, y, z)],
    ao: shade,
  });
  m.piece('dark', cab, skin, {
    keep: [...open, not(band), not(bumper), (x, y, z) => line(x, y, z) - 0.006],
    error: 0.002,
  });
  m.piece('plastic', cab, skin, { keep: [not(wells), not(lampF), not(grille), bumper], ao: shade });
  m.piece('gloss', cab, skin, { keep: [...open, band] });
  patch(
    'glass',
    (x, y, z) => cab(x, y, z) + 0.012,
    (x, y, z) => glass(x, y, z) - 0.012,
    {},
  );
  patch(
    'dark',
    (x, y, z) => cab(x, y, z) + 0.06,
    (x, y, z) => grille(x, y, z) - 0.03,
    { lo: [3.5, -1, 0.85], hi: [4.4, 1, 1.6] },
  );
  patch(
    'plastic',
    (x, y, z) => {
      let d = 9;
      for (let k = 0; k < 6; k++)
        d = Math.min(d, box(z - 0.985 - k * 0.092, y, 0, 0.026, 2, 1, 0.01));
      return Math.max(d, cab(x, y, z) + 0.004, -(cab(x, y, z) + 0.04));
    },
    (x, y, z) => grille(x, y, z) - 0.006,
    { lo: [3.6, -1, 0.85], hi: [4.4, 1, 1.6], h: 0.02 },
  );
  const lampBox = { lo: [3.4, -1.3, 0.55], hi: [4.4, 1.3, 0.95], h: 0.025 };
  patch(
    'lamp',
    (x, y, z) => cab(x, y, z) + 0.035,
    (x, y, z) => lampF(x, y, z) - 0.002,
    lampBox,
  );
  patch(
    'glow',
    (x, y, z) => cab(x, y, z) + 0.014,
    (x, y, z) => Math.max(Math.abs(lampF(x, y, z) + 0.03) - 0.012, 0.7 - z),
    { ...lampBox, h: 0.015 },
  );
  patch('lens', (x, y, z) => cab(x, y, z) + 0.001, lampF, lampBox);
  m.solid(
    'beam',
    (x, y, z) =>
      egg(
        x - near((q) => cab(q, 0.98, 0.72), 3, 4.6) + 0.02,
        Math.abs(y) - 0.96,
        z - 0.725,
        0.025,
        0.075,
        0.045,
      ),
    { lo: [3.8, -1.2, 0.6], hi: [4.4, 1.2, 0.85], h: 0.016, error: 0.002 },
  );
  patch(
    'dark',
    (x, y, z) => Math.max(cab(x, y, z) + 0.03, -wells(x, y, z)),
    (x, y, z) => Math.max(cab(x, y, z) + 0.032, z - 1.14),
    { ao: shade, error: 0.006, h: 0.05 },
  );
  patch('lining', inside, [not(glass, -0.004), (x, y, z) => 1.12 - z], {
    flip: true,
    h: 0.08,
    error: 0.006,
  });
  patch('cloth', seat, [], {
    lo: [2.5, -1.1, 1.2],
    hi: [4.2, 1.1, 2.3],
    h: 0.05,
    ao: shade,
    error: 0.006,
  });
  m.solid(
    'gloss',
    (x, y, z) => {
      const a = Math.abs(y);
      return Math.max(
        Math.abs(cab(x, y, z) - 0.055) - 0.01,
        Math.abs(z - 2.76) - 0.07,
        a - 1.05,
        3.5 - x,
      );
    },
    { lo: [3.4, -1.1, 2.6], hi: [4.4, 1.1, 2.9], h: 0.02, error: 0.002 },
  );
  const seam = (x, y, z) => {
      const a = Math.abs(y);
      let d = 9;
      if (a > 1.2) for (let k = 0; k <= 5; k++) d = Math.min(d, Math.abs(x + 4.18 - k * 1.166));
      if (x < -4.2) d = Math.min(d, a, Math.abs(a - 1.18));
      return d;
    },
    box1 = surface(load, [-4.4, -1.34, 0.98], [1.85, 1.34, 3.66], 0.055),
    trim = (x, y, z) => Math.min(1.15 - z, z - 3.5, x + 4.26, 1.72 - x),
    edges = (x, y, z) => Math.max(z - 3.52, 1.14 - z, Math.min(Math.abs(y) - 1.2, 9), -9),
    rim = (x, y, z) => {
      const p = [Math.abs(x + 1.27) - 2.96, Math.abs(y) - 1.2, Math.abs(z - 2.32) - 1.2].sort(
        (a, b) => b - a,
      );
      return -p[1];
    },
    stripe = (x, y, z) => {
      const u = z - 1.55 - 0.16 * (x + 1.2) * 0.35;
      return Math.max(
        Math.min(Math.abs(u - 0.02) - 0.14, Math.abs(u - 0.32) - 0.05),
        1.2 - Math.abs(y),
      );
    };
  m.piece('trim', load, box1, { keep: rim, ao: shade });
  m.piece('second', load, box1, { keep: [not(rim), stripe], ao: shade });
  m.piece('load', load, box1, { keep: [not(rim), not(stripe)], ao: shade });
  {
    const P = [],
      N = [],
      I = [],
      strip = (x0, y0, x1, y1, n) => {
        const b = P.length / 3;
        for (const [x, y, z] of [
          [x0, y0, 1.13],
          [x1, y1, 1.13],
          [x1, y1, 3.51],
          [x0, y0, 3.51],
        ]) {
          P.push(x, y, z);
          N.push(...n);
        }
        I.push(b, b + 1, b + 2, b, b + 2, b + 3);
      };
    for (let k = 1; k <= 4; k++) {
      const x = -4.18 + k * 1.166;
      strip(x - 0.007, -1.2645, x + 0.007, -1.2645, [0, -1, 0]);
      strip(x + 0.007, 1.2645, x - 0.007, 1.2645, [0, 1, 0]);
    }
    strip(-4.3025, 0.008, -4.3025, -0.008, [-1, 0, 0]);
    m.add('steel', P, N, I);
  }
  m.solid('steel', frame, {
    lo: [-4.4, -1.3, 0.4],
    hi: [3.7, 1.3, 1.1],
    h: 0.036,
    error: 0.004,
    ao: shade,
  });
  m.solid('plastic', mud, {
    lo: [B - 0.7, -1.3, 0.35],
    hi: [B + 0.7, 1.3, 1.15],
    h: 0.024,
    error: 0.003,
    ao: shade,
  });
  m.solid(
    'steel',
    (x, y, z) => {
      let d = 9;
      for (const h of [0.35, 0.75])
        d = Math.min(d, limb(x, Math.abs(y), z, [-4.32, h, 1.15], [-4.32, h, 3.45], 0.014));
      return d;
    },
    { lo: [-4.4, -0.9, 1.1], hi: [-4.2, 0.9, 3.5], h: 0.02, error: 0.003 },
  );
  m.solid(
    'tail',
    (x, y, z) => box(x + 4.29, Math.abs(y) - 0.95, z - 0.62, 0.03, 0.2, 0.055, 0.015),
    { lo: [-4.4, -1.3, 0.5], hi: [-4.2, 1.3, 0.75], h: 0.018, error: 0.002 },
  );
  m.solid(
    'tailglow',
    (x, y, z) => box(x + 4.318, Math.abs(y) - 1.02, z - 0.62, 0.006, 0.1, 0.035, 0.004),
    { lo: [-4.4, -1.3, 0.5], hi: [-4.25, 1.3, 0.75], h: 0.012, error: 0.002 },
  );
  const arm = joined(
    [-1, 1].map((s) =>
      tube(
        [
          [3.86, s * 1.16, 2.6],
          [4.02, s * 1.42, 2.62],
          [4.05, s * 1.5, 2.52],
        ],
        0.018,
        8,
      ),
    ),
  );
  m.add('plastic', arm.P, arm.N, arm.I);
  m.solid(
    'plastic',
    (x, y, z) =>
      Math.min(
        box(x - 4.06, Math.abs(y) - 1.5, z - 2.28, 0.05, 0.11, 0.24, 0.045),
        box(x - 4.06, Math.abs(y) - 1.5, z - 1.93, 0.05, 0.1, 0.08, 0.04),
      ),
    { lo: [3.9, -1.7, 1.75], hi: [4.2, 1.7, 2.6], h: 0.022, error: 0.002 },
  );
  m.solid(
    'steel',
    (x, y, z) =>
      Math.min(
        box(x - 2.35, Math.abs(y) - 1.1, z - 0.62, 0.2, 0.1, 0.02, 0.01),
        box(x - 2.35, Math.abs(y) - 1.06, z - 0.95, 0.2, 0.1, 0.02, 0.01),
      ),
    { lo: [2.1, -1.3, 0.5], hi: [2.6, 1.3, 1.05], h: 0.02, error: 0.003 },
  );
  plate(m, near((x) => cab(x, 0, 0.62), 3, 4.6) + 0.006, 0.62, 1);
  plate(m, -4.32, 0.78, -1);
  const solid = (x, y, z) =>
    Math.min(
      Math.max(cab(x, y, z), -wells(x, y, z)),
      load(x, y, z),
      wheelsAt(x, y, z),
      frame(x, y, z),
    );
  m.piece('caster', solid, surface(solid, [-4.5, -1.4, -0.05], [4.5, 1.4, 3.7], 0.12), {
    error: 0.03,
  });
  wheel(m, R, false);
  wheel(m, R, true);
  m.together().save(DIR, {
    wheels: [
      [F, 1.07],
      [F, -1.07],
      [B, 1.07, 1],
      [B, -1.07, 1],
    ],
    radius: R,
    long: [-4.32, 4.3],
    half: 1.29,
  });
}
