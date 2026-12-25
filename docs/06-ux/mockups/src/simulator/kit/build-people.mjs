// People of soft shapes, in pieces that move at the joints, and a bicycle of round tubes.
import { DIR, Model, joined, tube, turned } from './model.mjs';
import { box, egg, limb, smax, smin, ss, mix, bump } from './solid.mjs';
function person(name, k = 1, o = {}) {
  const m = new Model(name),
    S = (f) => (x, y, z) => f(x / k, y / k, z / k) * k,
    part = (material, piece, f, lo, hi, h = 0.016, extra = {}) =>
      m.solid(material, S(f), {
        lo: lo.map((v) => v * k),
        hi: hi.map((v) => v * k),
        h: h * k,
        error: 0.0022,
        extra: { piece },
        ao: extra.ao && S(extra.ao),
        reach: 0.3,
        keep: extra.keep,
      });
  const slim = o.child ? 0.9 : 1,
    head = o.child ? 1.18 : 1;
  // From the hips to the neck, with the joint of the hips at the origin.
  const torso = (x, y, z) => {
    const a = Math.abs(y);
    let d = smin(
      egg(x + 0.005, y, z - 0.02, 0.118 * slim, 0.158 * slim, 0.12),
      egg(x, y, z - 0.19, 0.105 * slim, 0.14 * slim, 0.16),
      0.1,
    );
    d = smin(d, egg(x + 0.004, y, z - 0.37, 0.118 * slim, 0.172 * slim, 0.17), 0.1);
    d = smin(
      d,
      limb(x, a, z, [-0.005, 0.06, 0.505], [-0.01, 0.165 * slim, 0.462], 0.06, 0.056),
      0.06,
    );
    return d;
  };
  const jacket = (x, y, z) => {
    const a = Math.abs(y),
      an = Math.atan2(y, x);
    let d = smin(
      torso(x, y, z) - 0.013,
      smin(
        limb(
          x,
          a,
          z,
          [0, 0.045 * slim, 0.36],
          [0.004, 0.052 * slim, -0.03],
          0.118 * slim,
          0.119 * slim,
        ),
        limb(x, a, z, [0, 0, 0.36], [0.004, 0, -0.03], 0.118 * slim, 0.119 * slim),
        0.05,
      ),
      0.04,
    );
    d += 0.0024 * Math.sin(z * 55 + Math.sin(an * 3) * 1.4) * ss(0.4, 0.08, z);
    const collar = Math.max(
      Math.abs(Math.hypot(x + 0.004, y) - 0.064) - 0.011,
      Math.abs(z - 0.532) - 0.026,
    );
    return smin(smax(d, -(z + 0.1), 0.02), collar, 0.02);
  };
  const skullAt = (x, y, z) => {
    const q = z / head,
      u = x / head,
      a = Math.abs(y) / head;
    let d = smin(
      egg(u, a, q - 0.135, 0.098, 0.077, 0.108),
      egg(u - 0.022, a, q - 0.058, 0.066, 0.054, 0.064),
      0.05,
    );
    d = smin(d, egg(u - 0.096, a, q - 0.09, 0.018, 0.012, 0.022), 0.014);
    d = smin(d, egg(u + 0.004, a - 0.078, q - 0.105, 0.02, 0.011, 0.03), 0.012);
    d = smin(d, limb(u, a, q, [-0.012, 0, -0.06], [0, 0, 0.05], 0.05, 0.048), 0.03);
    d += 0.004 * bump(q, 0.052, 0.006) * bump(a, 0, 0.022) * (u > 0.05 ? 1 : 0);
    return d * head;
  };
  const face = (x, y, z) => {
    const u = x / head,
      q = z / head;
    return Math.max(u - 0.036 + 0.25 * Math.max(0, q - 0.17), 0) > 0 && q < 0.178 ? -1 : 1;
  };
  const hair = (x, y, z) => {
    const u = x / head,
      a = Math.abs(y) / head,
      q = z / head;
    let d = egg(u + 0.009, a, q - 0.143, 0.113, 0.0925, 0.115);
    const face = Math.max(
        0.047 + 0.45 * Math.max(0, q - 0.135) - u - 0.012 * Math.cos(a * 34 + 0.6),
        q - 0.2,
      ),
      low = 0.03 + 0.07 * ss(-0.055, 0.0, u) - q;
    d = smax(smax(d, -face, 0.012), low, 0.012);
    if (o.long)
      d = smin(d, smax(egg(u + 0.05, a, q - 0.05, 0.062, 0.088, 0.13), u - 0.012, 0.02), 0.03);
    d += 0.0016 * Math.sin(Math.atan2(y, x) * 46 + q * 30);
    return d * head;
  };
  part(o.jacket || 'jacket', 'torso', jacket, [-0.2, -0.26, -0.1], [0.2, 0.26, 0.6], 0.017, {
    ao: jacket,
  });
  part('skin', 'head', skullAt, [-0.16, -0.13, -0.08], [0.16, 0.13, 0.32], 0.011);
  part(
    'eye',
    'head',
    (x, y, z) =>
      egg(x - 0.089 * head, Math.abs(y) - 0.031 * head, z - 0.116 * head, 0.007, 0.0105, 0.0125),
    [0.05, -0.07, 0.08],
    [0.13, 0.07, 0.18],
    0.005,
  );
  if (o.helmet) {
    const cap = (x, y, z) => {
      const a = Math.abs(y);
      let d = egg(x + 0.01, a, z - 0.142, 0.138, 0.106, 0.122);
      d = Math.max(
        d,
        -egg(x + 0.004, a, z - 0.13, 0.108, 0.088, 0.108),
        0.13 -
          z -
          0.12 * Math.min(0, x + 0.02) * 0 +
          0.045 * ss(0.02, -0.12, x) * -1 +
          0.02 * ss(0.05, 0.13, x),
      );
      for (const c of [0, 0.045])
        d = smax(d, -Math.max(Math.abs(a - c) - 0.009, 0.205 - z, Math.abs(x) - 0.095), 0.008);
      return d;
    };
    part('helmet', 'head', cap, [-0.17, -0.13, 0.05], [0.16, 0.13, 0.29], 0.0105);
  } else if (o.hat)
    part(
      'hat',
      'head',
      (x, y, z) => {
        const d =
          egg(x + 0.008, y, z - 0.15 * head, 0.112 * head, 0.092 * head, 0.118 * head) +
          0.0018 * Math.sin(Math.atan2(y, x) * 40);
        return Math.min(
          Math.max(d, 0.155 * head - z - 0.03 * ss(0, -0.1, x)),
          egg(x + 0.01, y, z - 0.285 * head, 0.032, 0.032, 0.03),
        );
      },
      [-0.16, -0.14, 0.08],
      [0.16, 0.14, 0.4],
      0.011,
    );
  else part('hair', 'head', hair, [-0.17, -0.13, -0.12], [0.16, 0.13, 0.3], 0.011);
  // Limbs hang down from their joint.
  const cloth = (x, y, z, L, a, b) =>
    limb(x, y, z, [0, 0, 0], [0, 0, -L], a, b) + 0.0022 * Math.sin(z * 70) * ss(-L * 0.6, -L, z);
  part(
    'trousers',
    'thigh',
    (x, y, z) => cloth(x, y, z, 0.43, 0.083 * slim, 0.062 * slim),
    [-0.12, -0.12, -0.53],
    [0.12, 0.12, 0.12],
  );
  part(
    'trousers',
    'shin',
    (x, y, z) => Math.max(cloth(x, y, z, 0.41, 0.062 * slim, 0.055 * slim), -(z + 0.385)),
    [-0.1, -0.1, -0.47],
    [0.1, 0.1, 0.1],
  );
  part(
    'shoe',
    'foot',
    (x, y, z) => {
      const u = x - 0.045;
      return Math.max(
        smin(
          egg(u, y, z + 0.028, 0.135, 0.046, 0.05),
          limb(x, y, z, [-0.01, 0, 0.04], [-0.01, 0, -0.02], 0.042, 0.044),
          0.03,
        ),
        -(z + 0.062),
      );
    },
    [-0.14, -0.07, -0.09],
    [0.22, 0.07, 0.11],
    0.012,
  );
  part(
    'sole',
    'foot',
    (x, y, z) =>
      Math.max(egg(x - 0.045, y, z + 0.062, 0.142, 0.05, 0.05), Math.abs(z + 0.068) - 0.012),
    [-0.14, -0.07, -0.1],
    [0.22, 0.07, -0.03],
    0.01,
  );
  part(
    o.jacket || 'jacket',
    'upper',
    (x, y, z) => cloth(x, y, z, 0.27, 0.058 * slim, 0.048 * slim),
    [-0.09, -0.09, -0.36],
    [0.09, 0.09, 0.09],
  );
  part(
    o.jacket || 'jacket',
    'fore',
    (x, y, z) => Math.max(cloth(x, y, z, 0.24, 0.047 * slim, 0.041 * slim), -(z + 0.232)),
    [-0.08, -0.08, -0.32],
    [0.08, 0.08, 0.08],
    0.014,
  );
  part(
    'skin',
    'fore',
    (x, y, z) =>
      smin(
        limb(x, y, z, [0, 0, -0.2], [0.004, 0, -0.27], 0.026, 0.03),
        smin(
          egg(x - 0.012, y, z + 0.305, 0.034, 0.02, 0.05),
          limb(x, y, z, [0.02, 0, -0.27], [0.042, -0.004, -0.31], 0.012, 0.01),
          0.012,
        ),
        0.02,
      ),
    [-0.06, -0.05, -0.38],
    [0.08, 0.05, -0.16],
    0.009,
  );
  if (o.pack)
    part(
      'pack',
      'torso',
      (x, y, z) => {
        const a = Math.abs(y);
        return Math.min(
          smin(
            box(x + 0.215, y, z - 0.29, 0.085, 0.13, 0.19, 0.06),
            box(x + 0.3, y, z - 0.21, 0.03, 0.095, 0.085, 0.03),
            0.015,
          ),
          Math.max(
            Math.abs(jacket(x, y, z) - 0.004) - 0.007,
            Math.abs(a - 0.095) - 0.018,
            0.12 - z,
          ),
        );
      },
      [-0.36, -0.2, 0.05],
      [0.2, 0.2, 0.62],
      0.014,
    );
  if (o.vest)
    part(
      'vest',
      'torso',
      (x, y, z) => jacket(x, y, z) - 0.006,
      [-0.22, -0.28, -0.02],
      [0.22, 0.28, 0.58],
      0.017,
      { keep: (x, y, z) => Math.max(Math.abs(y / k) - 0.15 + 0.0 * z, 0.0 - z / k, z / k - 0.52) },
    );
  m.save(DIR, {
    k,
    thigh: 0.43 * k,
    shin: 0.41 * k,
    upper: 0.27 * k,
    fore: 0.3 * k,
    neck: 0.555 * k,
    shoulder: [-0.008 * k, 0.205 * slim * k, 0.455 * k],
    hip: 0.088 * slim * k,
  });
}
person('rider', 1, { helmet: true });
person('adult', 1, { long: true });
person('child', 0.72, { child: true, hat: true, pack: true });
person('man', 1.05, {});
{
  // The bicycle: the middle of the wheels at x = ±0.54.
  const m = new Model('bike'),
    t = (material, pts, r, seg = 9, extra) => {
      const q = tube(pts, r, seg);
      m.add(material, q.P, q.N, q.I, null, extra);
    },
    arc = (c, r, a, b, n) =>
      Array.from({ length: n + 1 }, (_, i) => {
        const w = a + ((b - a) * i) / n;
        return [c + Math.cos(w) * r, 0, 0.34 + Math.sin(w) * r];
      });
  const bb = [-0.1, 0, 0.285],
    head = [0.345, 0, 0.8],
    top = [0.315, 0, 0.93],
    seat = [-0.235, 0, 0.86],
    R = [-0.54, 0, 0.34],
    F = [0.54, 0, 0.34],
    side = (p, y) => [p[0], y, p[2]];
  const frame = [
    tube([head, bb], 0.02, 10),
    tube(
      [
        [0.325, 0, 0.885],
        [-0.19, 0, 0.66],
      ],
      0.016,
      10,
    ),
    tube([bb, seat], 0.017, 10),
    tube([[0.352, 0, 0.77], top], 0.022, 10),
    ...[-1, 1].flatMap((s) => [
      tube([side(bb, s * 0.03), side(R, s * 0.062)], 0.0105, 8),
      tube([[-0.195, s * 0.018, 0.69], side(R, s * 0.062)], 0.009, 8),
      tube(
        [
          [0.355, s * 0.03, 0.74],
          [0.385, s * 0.055, 0.66],
          [0.47, s * 0.058, 0.44],
          side(F, s * 0.058),
        ],
        [0.014, 0.014, 0.012, 0.01],
        8,
      ),
    ]),
  ];
  const f = joined(frame);
  m.add('frame', f.P, f.N, f.I);
  t('steel', [seat, [-0.255, 0, 0.955]], 0.0125);
  t('steel', [top, [0.3, 0, 1.0], [0.33, 0, 1.045]], 0.0125);
  t(
    'steel',
    [
      [0.2, -0.29, 1.055],
      [0.3, -0.24, 1.068],
      [0.345, -0.12, 1.055],
      [0.335, 0, 1.045],
      [0.345, 0.12, 1.055],
      [0.3, 0.24, 1.068],
      [0.2, 0.29, 1.055],
    ],
    0.011,
  );
  for (const s of [-1, 1])
    t(
      'grip',
      [
        [0.29, s * 0.246, 1.066],
        [0.19, s * 0.295, 1.054],
      ],
      0.0165,
    );
  for (const [c, a, b] of [
    [-0.54, 0.35, 3.0],
    [0.54, 0.95, 3.35],
  ]) {
    const P = [],
      N = [],
      I = [],
      pts = arc(c, 0.375, a, b, 20);
    pts.forEach((p, i) => {
      const w = a + ((b - a) * i) / 20,
        n = [Math.cos(w), 0, Math.sin(w)];
      for (const [y, d] of [
        [-0.031, -0.012],
        [-0.02, 0],
        [0.02, 0],
        [0.031, -0.012],
      ]) {
        P.push(p[0] + n[0] * d, y, p[2] + n[2] * d);
        N.push(n[0] * 0.8, y * 16, n[2] * 0.8);
      }
    });
    for (let i = 0; i < 20; i++)
      for (let j = 0; j < 3; j++) {
        const q = i * 4 + j;
        I.push(q, q + 1, q + 4, q + 1, q + 5, q + 4);
      }
    m.add('frame', P, N, I, null, { both: 1 });
  }
  t(
    'steel',
    [
      [-0.3, 0, 0.75],
      [-0.86, 0, 0.75],
    ],
    0.007,
    6,
  );
  for (const s of [-1, 1]) {
    t(
      'steel',
      [
        [-0.3, s * 0.05, 0.75],
        [-0.86, s * 0.05, 0.75],
      ],
      0.006,
      6,
    );
    t(
      'steel',
      [
        [-0.84, s * 0.05, 0.75],
        [-0.545, s * 0.075, 0.35],
      ],
      0.005,
      6,
    );
  }
  m.solid(
    'saddle',
    (x, y, z) =>
      smin(
        egg(x + 0.33, y, z - 0.985, 0.115, 0.095, 0.035),
        egg(x + 0.2, y, z - 0.98, 0.12, 0.034, 0.028),
        0.04,
      ),
    { lo: [-0.48, -0.12, 0.92], hi: [-0.04, 0.12, 1.05], h: 0.012, error: 0.002 },
  );
  m.solid('plastic', (x, y, z) => box(x + 0.32, y + 0.035, z - 0.31, 0.27, 0.008, 0.05, 0.008), {
    lo: [-0.65, -0.06, 0.24],
    hi: [0.02, 0, 0.38],
    h: 0.012,
    error: 0.002,
  });
  m.solid('lampwhite', (x, y, z) => egg(x - 0.4, y, z - 0.9, 0.022, 0.03, 0.03), {
    lo: [0.34, -0.05, 0.85],
    hi: [0.45, 0.05, 0.95],
    h: 0.008,
    error: 0.001,
  });
  m.solid('lampred', (x, y, z) => box(x + 0.875, y, z - 0.72, 0.012, 0.035, 0.02, 0.01), {
    lo: [-0.91, -0.06, 0.68],
    hi: [-0.84, 0.06, 0.76],
    h: 0.007,
    error: 0.001,
  });
  const ty = turned(
    Array.from({ length: 13 }, (_, i) => {
      const a = (2 * Math.PI * i) / 12;
      return [0.345 - 0.019 * Math.cos(a) * -1 * -1, 0.019 * Math.sin(a)];
    }),
    48,
  );
  m.add('tyre', ty.P, ty.N, ty.I, null, { wheel: 1, both: 1 });
  const ri = turned(
    [
      [0.318, -0.012],
      [0.326, -0.012],
      [0.33, 0],
      [0.326, 0.012],
      [0.318, 0.012],
      [0.314, 0],
      [0.318, -0.012],
    ],
    48,
  );
  m.add('alloy', ri.P, ri.N, ri.I, null, { wheel: 1, both: 1 });
  const hu = tube(
    [
      [0, -0.045, 0],
      [0, 0.045, 0],
    ],
    0.017,
    10,
  );
  m.add('steel', hu.P, hu.N, hu.I, null, { wheel: 1 });
  const cr = joined([
    tube(
      [
        [0, 0.055, 0],
        [0.165, 0.065, 0],
      ],
      0.009,
      8,
    ),
    tube(
      [
        [0, -0.055, 0],
        [-0.165, -0.065, 0],
      ],
      0.009,
      8,
    ),
    tube(
      [
        [0, -0.06, 0],
        [0, 0.06, 0],
      ],
      0.012,
      8,
    ),
  ]);
  m.add('steel', cr.P, cr.N, cr.I, null, { crank: 1 });
  m.save(DIR, {
    wheels: [
      [0.54, 0],
      [-0.54, 0],
    ],
    radius: 0.364,
    hubs: 0.34,
    crank: [bb[0], bb[2], 0.165],
  });
}
