import { DIR, Model, surface, turned } from './model.mjs';
import * as C from './car.mjs';
import { brake, nuts, rim, tyre } from './wheel.mjs';
import { box, disc, egg } from './solid.mjs';
import { writeFileSync } from 'node:fs';
const m = new Model('car'),
  lo = [-2.34, -1.02, 0.14],
  hi = [2.3, 1.02, 1.56],
  H = Number(process.argv[2] || 0.03);
const wheels = (x, y, z) => {
  const a = Math.abs(y) - C.CAR.track;
  return Math.min(
    disc(x - C.CAR.front, a, z - 0.34, 0.33, 0.1, 0.03),
    disc(x - C.CAR.rear, a, z - 0.34, 0.33, 0.1, 0.03),
  );
};
const shade = (x, y, z) => Math.min(C.body(x, y, z), wheels(x, y, z), C.interior(x, y, z), z),
  not =
    (f, d = 0) =>
    (x, y, z) =>
      d - f(x, y, z);
// The smooth skin first, and then every opening cut in it with a clean edge.
const skin = surface(C.shell, lo, hi, H),
  open = [not(C.headlamp), not(C.taillamp), not(C.intake), not(C.wells)];
m.piece('paint', C.shell, skin, {
  keep: [...open, not(C.glass), not(C.cladding), not(C.roofGlass)],
  ao: shade,
  error: 0.0022,
});
m.piece('plastic', C.shell, skin, { keep: [...open, C.cladding], ao: shade, error: 0.003 });
m.piece('gloss', C.shell, skin, { keep: C.roofGlass });
// Under the skin: the wells of the wheels, the pockets of the lamps, and the lining of the cabin.
const under = (x, y, z) => {
  const d = C.shell(x, y, z);
  return Math.max(
    d + 0.022,
    -C.wells(x, y, z),
    -Math.max(C.headlamp(x, y, z), -(d + 0.075)),
    -Math.max(C.intake(x, y, z), -(d + 0.07)),
    -Math.max(C.taillamp(x, y, z), -(d + 0.05)),
    z - 0.93,
  );
};
m.piece('dark', under, surface(under, lo, [2.3, 1.02, 0.98], 0.034), {
  keep: (x, y, z) => Math.max(C.shell(x, y, z) + 0.024, z - 0.925),
  ao: shade,
  error: 0.006,
});
const lining = (x, y, z) => C.cabin(x, y, z) + 0.05;
m.piece('dark', lining, surface(lining, [-2.2, -0.9, 0.9], [1.2, 0.9, 1.52], 0.034), {
  keep: [not(C.glass, -0.004), (x, y, z) => 0.95 - z],
  flip: true,
  error: 0.004,
});
const solid = (x, y, z) => Math.min(Math.max(C.shell(x, y, z), -C.wells(x, y, z)), wheels(x, y, z));
m.piece('caster', solid, surface(solid, [-2.4, -1.1, -0.05], hi, 0.09), { error: 0.02 });
const patch = (material, f, keep, o = {}) =>
  m.piece(material, f, surface(f, o.lo || lo, o.hi || hi, o.h || H), {
    keep,
    error: o.error ?? 0.0018,
    ao: o.ao,
    ...o,
  });
patch(
  'glass',
  (x, y, z) => C.cabin(x, y, z) + 0.011,
  (x, y, z) => C.glass(x, y, z) - 0.012,
  { lo: [-2.2, -0.9, 0.95], hi: [1.2, 0.9, 1.52] },
);
patch(
  'rubber',
  (x, y, z) => C.cabin(x, y, z) + 0.003,
  [(x, y, z) => C.glass(x, y, z) - 0.003, (x, y, z) => -(C.glass(x, y, z) + 0.013)],
  { lo: [-2.2, -0.9, 0.95], hi: [1.2, 0.9, 1.52], error: 0.002 },
);
patch(
  'gloss',
  (x, y, z) => C.shell(x, y, z) - 0.0016,
  (x, y, z) => Math.max(Math.abs(x + 0.296) - 0.036, 1.026 - z, z - 1.438, 0.4 - Math.abs(y)),
  { lo: [-1.4, -0.95, 0.98], hi: [0.2, 0.95, 1.52] },
);
patch(
  'lamp',
  (x, y, z) => C.shell(x, y, z) + 0.05,
  (x, y, z) => C.headlamp(x, y, z) - 0.002,
  { lo: [1.5, -0.95, 0.55], hi: [2.25, 0.95, 0.85], h: 0.012 },
);
const at = (y, z, d) => {
  let a = 1.4,
    b = 2.3;
  for (let i = 0; i < 40; i++) {
    const c = (a + b) / 2;
    if (C.shell(c, y, z) + d < 0) a = c;
    else b = c;
  }
  return a;
};
const beams = [
    [0.6, 0.678],
    [0.71, 0.692],
  ].map(([y, z]) => [at(y, z, 0.034), y, z]),
  bulb = (x, y, z) =>
    Math.min(...beams.map((q) => egg(x - q[0], Math.abs(y) - q[1], z - q[2], 0.02, 0.024, 0.019)));
patch('beam', bulb, [], { lo: [1.7, -0.85, 0.6], hi: [2.2, 0.85, 0.76], h: 0.006, error: 0.002 });
const band = (f, a, b) => (x, y, z) => {
  const d = f(x, y, z);
  return Math.max(a - d, d - b);
};
patch(
  'glow',
  (x, y, z) => C.shell(x, y, z) + 0.014,
  (x, y, z) =>
    Math.max(band(C.headlamp, -0.022, -0.008)(x, y, z), 0.688 + 0.12 * (Math.abs(y) - 0.4) - z),
  { lo: [1.5, -0.95, 0.55], hi: [2.25, 0.95, 0.85], h: 0.008 },
);
patch(
  'lens',
  (x, y, z) => C.shell(x, y, z) + 0.002,
  (x, y, z) => C.headlamp(x, y, z) - 0.001,
  { lo: [1.5, -0.95, 0.55], hi: [2.25, 0.95, 0.85], h: 0.012 },
);
patch(
  'tail',
  (x, y, z) => C.shell(x, y, z) + 0.002,
  (x, y, z) => C.taillamp(x, y, z) - 0.001,
  { lo: [-2.3, -0.95, 0.78], hi: [-1.7, 0.95, 1.02], h: 0.012 },
);
patch(
  'tailglow',
  (x, y, z) => C.shell(x, y, z) - 0.0012,
  (x, y, z) => Math.max(band(C.taillamp, -0.03, -0.014)(x, y, z), 0.915 - z),
  { lo: [-2.3, -0.95, 0.78], hi: [-1.7, 0.95, 1.02], h: 0.008 },
);
patch(
  'plastic',
  (x, y, z) => {
    let d = 9;
    for (const q of [0.345, 0.385])
      d = Math.min(d, box(x - 2.12, y, z - q, 0.035, 0.6, 0.009, 0.006));
    return Math.max(d, C.shell(x, y, z) + 0.012);
  },
  (x, y, z) => C.intake(x, y, z) - 0.004,
  { lo: [1.95, -0.65, 0.28], hi: [2.2, 0.65, 0.45], h: 0.009, error: 0.002 },
);
patch('paint', C.extras.handle, [], {
  lo: [-1.25, -0.96, 0.84],
  hi: [0, 0.96, 0.93],
  h: 0.009,
  ao: shade,
});
const mir = surface(C.extras.mirror, [0.55, -1.16, 0.93], [0.85, 1.16, 1.18], 0.011);
m.piece('paint', C.extras.mirror, mir, {
  keep: (x, y) => 0.654 - 0.12 * (Math.abs(y) - 1.0) * 0 - x,
  ao: shade,
});
m.piece('mirror', C.extras.mirror, mir, { keep: (x) => x - 0.654 });
patch('paint', C.extras.fin, [], { lo: [-1.6, -0.06, 1.38], hi: [-1.2, 0.06, 1.58], h: 0.01 });
patch('cloth', C.interior, [], {
  lo: [-1.5, -0.8, 0.3],
  hi: [1.1, 0.8, 1.3],
  h: 0.03,
  error: 0.006,
  ao: shade,
});
const plate = (material, x, z, s, tilt) => {
  const w = 0.26,
    h = 0.056,
    c = Math.cos(tilt),
    n = Math.sin(tilt),
    P = [],
    N = [],
    uv = [];
  for (const [a, b] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ]) {
    P.push(x + n * b * h * s, a * w * s, z + c * b * h);
    N.push(c * s, 0, -n * s);
  }
  m.add(material, P, N, [0, 1, 2, 0, 2, 3], null);
};
plate('plate', at(0, 0.5, 0) + 0.006, 0.505, 1, -0.05);
{
  let a = -2.4,
    b = -1.9;
  for (let i = 0; i < 40; i++) {
    const c = (a + b) / 2;
    if (C.shell(c, 0, 0.68) < 0) b = c;
    else a = c;
  }
  plate('plate', a - 0.006, 0.69, -1, 0.02);
}
// One wheel of its own, drawn four times.
const t = turned(tyre(), 30);
m.add('tyre', t.P, t.N, t.I, null, { wheel: 1 });
const w = { lo: [-0.25, -0.12, -0.25], hi: [0.25, 0.12, 0.25] };
m.solid('alloy', rim(), {
  ...w,
  h: 0.0085,
  error: 0.003,
  ao: (x, y, z) => Math.min(rim()(x, y, z), brake(x, y, z)),
  reach: 0.12,
  extra: { wheel: 1 },
});
m.solid('steel', brake, { ...w, h: 0.012, error: 0.004, extra: { wheel: 1 } });
m.together().save(DIR, {
  wheels: [
    [C.CAR.front, 0.8],
    [C.CAR.front, -0.8],
    [C.CAR.rear, 0.8],
    [C.CAR.rear, -0.8],
  ],
  radius: C.CAR.radius,
});
// The lines between the doors, as distances: 0 to 32 mm in each point.
const W = 1024,
  map = Buffer.alloc(W * 1024, 255),
  put = (row, h, list, u0, u1, v0, v1) => {
    for (let j = 0; j < h; j++)
      for (let i = 0; i < W; i++) {
        const u = u0 + ((i + 0.5) / W) * (u1 - u0),
          v = v0 + ((j + 0.5) / h) * (v1 - v0);
        let d = 9;
        for (const f of list) d = Math.min(d, f(u, v));
        map[(row + j) * W + i] = Math.min(255, Math.round((d / 0.032) * 255));
      }
  };
put(0, 384, C.seams.side, -2.4, 2.4, 0, 1.8);
put(384, 256, C.seams.top, -2.4, 2.4, 0, 1);
put(640, 384, C.seams.back, 0, 1, 0, 1.6);
writeFileSync(`${DIR}/car-seams.raw`, map);
