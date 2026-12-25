// The place: a crossroads without signs in a Swedish village. Greens and stone
// from the tour, with red cottages, birches and spruces round it.
const LANE = 1.15, ROAD = LANE, WALK = 0.52, KERB = 0.95;
const STONE = two('#bdb19b', '#eee6d8', { spec: 0 }), STONE_SIDE = two('#978c78', '#d6ccb9', { spec: 0 }), GRASS = two('#93b67a', '#c9e0b4', { spec: 0 }), GRASS_SIDE = two('#7d9f68', '#a9c793', { spec: 0 }), GRAVEL = two('#b7a88c', '#e6d9bf', { spec: 0 });
const ASPHALT = two('#363d49', '#5a6170', { spec: 0.03, shine: 6 }), MARK = two('#b9bcc4', '#fbfbf8', { spec: 0 });
const LEAF = two('#3f7a45', '#9ccb7c', { spec: 0 }), LEAF2 = two('#5a8f44', '#bcdc8a', { spec: 0 }), SPRUCE = two('#24513c', '#5f9874', { spec: 0 }), TRUNK = two('#5c4331', '#8a6a4d', { spec: 0 }), BIRCH = two('#b3aea2', '#fbf9f3', { spec: 0 }), BARK = two('#33363c', '#4d5158', { spec: 0 });

/** A quarter of the ground, from the corner (x, y) outwards, with its corner at the crossing rounded. */
function corner(sx, sy, from, r, far) {
  const pts = [[far, from], [far, far], [from, far]];
  for (let i = 0; i <= 10; i++) { const t = Math.PI + ((Math.PI / 2) * i) / 10; pts.push([from + r + r * Math.cos(t), from + r + r * Math.sin(t)]); }
  return pts.map(([x, y]) => [x * sx, y * sy]);
}
function seeded(seed) { let r = seed * 9301 + 49297; return () => (r = (r * 9301 + 49297) % 233280) / 233280; }

function leafy(m, x, y, z, k, seed, o = {}) {
  const rnd = seeded(seed), birch = o.birch, mat = birch ? LEAF2 : LEAF, h = (birch ? 1.15 : 0.72) * k, R = 0.62 * k;
  if (birch) { limb(m, [[x, y, z], [x + 0.03 * k, y, z + h * 1.35]], 0.1 * k, BIRCH, 8); for (let i = 0; i < 5; i++) { const zz = z + h * (0.12 + 0.2 * i), a = rnd() * 6.3; box(m, [x + 0.04 * Math.cos(a) * k - 0.02 * k, y - 0.056 * k, zz], [x + 0.04 * Math.cos(a) * k + 0.03 * k, y - 0.04 * k, zz + 0.022 * k], BARK); } }
  else limb(m, [[x, y, z], [x, y, z + h * 1.1]], 0.15 * k, TRUNK, 8);
  const c = [x, y, z + h + R * (birch ? 0.85 : 0.6)], n = birch ? 11 : 10;
  puff(m, c, [R * 0.8, R * 0.8, R * (birch ? 1.1 : 0.8)], mat, seed);
  for (let i = 0; i < n; i++) { const a = i * 2.39996 + rnd() * 0.4, t = (i + 0.5) / n, e = birch ? 1.15 - 2 * t : 0.8 - 1.25 * t, w = Math.sqrt(Math.max(0.12, 1 - e * e * 0.7)) * (birch ? 0.5 : 0.72), q = R * (0.36 + rnd() * 0.15); puff(m, [c[0] + Math.cos(a) * R * w, c[1] + Math.sin(a) * R * w, c[2] + e * R * (birch ? 0.85 : 0.6)], [q, q, q * 0.94], tone(mat, (rnd() - 0.55) * 0.12), seed + i * 3.1); }
}
function spruce(m, x, y, z, k, seed) {
  const rnd = seeded(seed), tilt = rnd() * 6.3;
  limb(m, [[x, y, z], [x, y, z + 0.35 * k]], 0.13 * k, TRUNK, 7);
  const tiers = [[0.22, 0.6, 0.78], [0.62, 0.48, 0.72], [1.0, 0.35, 0.62], [1.34, 0.22, 0.52]], n = 14;
  tiers.forEach(([z0, r, h], t) => {
    const mat = tone(SPRUCE, t * 0.035);
    for (let i = 0; i < n; i++) {
      const a = tilt + (6.2832 * i) / n, b = tilt + (6.2832 * (i + 1)) / n, wob = (q) => r * k * (1 + 0.09 * Math.sin(q * 5 + t)), p = [x + Math.cos(a) * wob(a), y + Math.sin(a) * wob(a), z + z0 * k], q = [x + Math.cos(b) * wob(b), y + Math.sin(b) * wob(b), z + z0 * k], top = [x, y, z + (z0 + h) * k];
      const na = V.unit([Math.cos(a), Math.sin(a), r / h]), nb = V.unit([Math.cos(b), Math.sin(b), r / h]), nt = V.unit([Math.cos((a + b) / 2), Math.sin((a + b) / 2), r / h]);
      m.tri(p, q, top, na, nb, nt, mat, -0.08, -0.08, 0.06); m.tri(q, p, [x, y, z + (z0 + 0.1) * k], [0, 0, -1], [0, 0, -1], [0, 0, -1], mat, -0.2, -0.2, -0.3);
    }
  });
}
const bush = (m, x, y, z, k, seed, mat = LEAF) => { const rnd = seeded(seed); for (let i = 0; i < 5; i++) puff(m, [x + (rnd() - 0.5) * 0.5 * k, y + (rnd() - 0.5) * 0.34 * k, z + 0.13 * k], [0.23 * k, 0.21 * k, 0.21 * k], tone(mat, (rnd() - 0.5) * 0.12), seed + i); };
/** A white fence of boards from (x0, y0) to (x1, y1). */
function fence(m, x0, y0, x1, y1, z, h = 0.36) {
  const L = Math.hypot(x1 - x0, y1 - y0), a = Math.atan2(y1 - y0, x1 - x0), c = Math.cos(a), s = Math.sin(a), white = two('#c5c8cc', '#ffffff', { spec: 0 }), before = m.base;
  m.base = (p) => [x0 + p[0] * c - p[1] * s, y0 + p[0] * s + p[1] * c, z + p[2]];
  for (const q of [0.3, 0.74]) box(m, [0, -0.012, h * q], [L, 0.012, h * q + 0.035], white);
  const n = Math.round(L / 0.115); for (let i = 0; i <= n; i++) { const u = (L * i) / n; box(m, [u - 0.026, -0.026, 0], [u + 0.026, -0.012, h * 0.93], white); m.tri([u - 0.026, -0.026, h * 0.93], [u + 0.026, -0.026, h * 0.93], [u, -0.02, h], [0, -1, 0.2], [0, -1, 0.2], [0, -1, 0.2], white); m.tri([u + 0.026, -0.012, h * 0.93], [u - 0.026, -0.012, h * 0.93], [u, -0.02, h], [0, 1, 0.2], [0, 1, 0.2], [0, 1, 0.2], white); }
  m.base = before;
}
/** Small flowers in the grass. */
function flowers(m, x, y, z, r, n, seed) { const rnd = seeded(seed), kinds = ['#ffffff', '#ffd95e', '#f4a6b5', '#9fb7ea']; for (let i = 0; i < n; i++) { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * r, k = kinds[Math.floor(rnd() * 4)]; ball(m, [x + Math.cos(a) * d, y + Math.sin(a) * d, z + 0.05 + rnd() * 0.03], [0.024, 0.024, 0.018], two(k, k, { spec: 0 }), 6, 4); } }
/** A flagpole with the Swedish flag, which waves with the time t. */
function flag(m, x, y, z, t = 0) {
  const pole = two('#c4c8ce', '#ffffff', { spec: 0.1 }), blue = two('#0f4e8a', '#2d7cc4', { spec: 0 }), gold = two('#d8a900', '#ffd43a', { spec: 0 }), H = 3.1, W = 1.0, h = 0.62, n = 22, us = [0, 5 / 16, 7 / 16, 1], vs = [0, 0.4, 0.6, 1];
  if (t === null) { limb(m, [[x, y, z], [x, y, z + H]], 0.055, pole, 8); ball(m, [x, y, z + H + 0.03], [0.05, 0.05, 0.05], gold, 10, 8); return; }
  const P = (u, v) => { const w = Math.sin(u * 5.4 - t * 3.1) * 0.10 * u, d = -0.12 * u * u; return [x + 0.03 + u * W * 0.985, y + w, z + H - 0.1 - h * (1 - v) + d]; };
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const mat = i === 1 || j === 1 ? gold : blue, k = Math.ceil((us[i + 1] - us[i]) * n); for (let q = 0; q < k; q++) { const u0 = us[i] + ((us[i + 1] - us[i]) * q) / k, u1 = us[i] + ((us[i + 1] - us[i]) * (q + 1)) / k, a = P(u0, vs[j]), b = P(u1, vs[j]), c = P(u1, vs[j + 1]), d = P(u0, vs[j + 1]), nn = V.unit(V.cross(V.sub(b, a), V.sub(d, a))); m.quad(a, b, c, d, nn, mat); } }
}

/** A cottage of wooden boards with white corners, turned by a quarter when `turn` is odd. */
function house(m, x, y, z, o = {}) {
  const w = o.w ?? 2.6, d = o.d ?? 1.9, h = o.h ?? 1.18, wall = paint(o.colour || '#a8402f', { shade: 0.26, lift: 0.06, spec: 0 }), white = two('#cfd0d2', '#ffffff', { spec: 0 }), roof = paint(o.roof || '#474e5b', { shade: 0.3, lift: 0.1, spec: 0.06 }), plinth = paint('#b9b7b0', { spec: 0 });
  const pane = { ...two('#37506b', '#a9c4dc', { spec: 0.35 }), lamp: LAMP.window }, a = ((o.turn ?? 0) * Math.PI) / 2, c = Math.cos(a), s = Math.sin(a), before = m.base;
  m.base = (p) => [x + p[0] * c - p[1] * s, y + p[0] * s + p[1] * c, z + p[2]];
  const X = w / 2, Y = d / 2, ridge = h + Y * 0.86, e = 0.2;
  box(m, [-X, -Y, 0], [X, Y, 0.1], plinth); box(m, [-X, -Y, 0.1], [X, Y, h], wall);
  const board = tone(wall, -0.13);
  for (let u = -X + 0.13; u < X - 0.05; u += 0.13) for (const v of [-Y - 0.004, Y + 0.004]) m.quad([u, v, 0.1], [u + 0.018, v, 0.1], [u + 0.018, v, h], [u, v, h], [0, Math.sign(v), 0], board);
  for (let u = -Y + 0.13; u < Y - 0.05; u += 0.13) for (const v of [-X - 0.004, X + 0.004]) { const t = h + (Y - Math.abs(u)) * 0.86; m.quad([v, u, 0.1], [v, u + 0.018, 0.1], [v, u + 0.018, t - 0.03], [v, u, t - 0.03], [Math.sign(v), 0, 0], board); }
  for (const q of [-1, 1]) { m.tri([q * X, -Y, h], [q * X, Y, h], [q * X, 0, ridge], [q, 0, 0], [q, 0, 0], [q, 0, 0], wall); for (const r of [-1, 1]) box(m, [q * X - 0.05 + (q > 0 ? 0 : 0) - (q < 0 ? 0.02 : 0), r * Y - 0.05, 0.1], [q * X + 0.05 + (q > 0 ? 0.02 : 0), r * Y + 0.05, h + 0.02], white); }
  for (const r of [-1, 1]) {
    const lo = [r * (Y + e), h - e * 0.86], hi = [0, ridge], n = V.unit([0, r * 0.86, 1]), t = 0.07;
    m.quad([-X - e, lo[0], lo[1] + t], [X + e, lo[0], lo[1] + t], [X + e, 0, hi[1] + t], [-X - e, 0, hi[1] + t], n, roof, [-0.05, -0.05, 0.05, 0.05]);
    m.quad([-X - e, lo[0], lo[1]], [X + e, lo[0], lo[1]], [X + e, lo[0], lo[1] + t], [-X - e, lo[0], lo[1] + t], [0, r, 0], white);
    for (const q of [-1, 1]) m.quad([q * (X + e), lo[0], lo[1] - 0.02], [q * (X + e), 0, hi[1] - 0.02], [q * (X + e), 0, hi[1] + t], [q * (X + e), lo[0], lo[1] + t], [q, 0, 0], white);
    m.quad([-X - e, lo[0], lo[1]], [X + e, lo[0], lo[1]], [X + e, 0, hi[1]], [-X - e, 0, hi[1]], V.mul(n, -1), roof, [-0.3, -0.3, -0.3, -0.3]);
  }
  box(m, [X * 0.3, -0.12, ridge - 0.28], [X * 0.3 + 0.26, 0.12, ridge + 0.34], paint('#b06a4e', { spec: 0 })); box(m, [X * 0.3 - 0.03, -0.15, ridge + 0.34], [X * 0.3 + 0.29, 0.15, ridge + 0.4], roof);
  const win = (u, z0, side, W = 0.36, H = 0.44) => { const v = -Y - 0.012, f = side === 'front' ? (p) => [p[0], v - p[1], p[2]] : (p) => [side === 'right' ? X + 0.012 + p[1] : -X - 0.012 - p[1], side === 'right' ? p[0] : -p[0], p[2]], n = side === 'front' ? [0, -1, 0] : [side === 'right' ? 1 : -1, 0, 0], q = (u0, u1, a0, a1, l, mt) => m.quad(f([u0, l, a0]), f([u1, l, a0]), f([u1, l, a1]), f([u0, l, a1]), n, mt); q(u - W / 2 - 0.05, u + W / 2 + 0.05, z0 - 0.05, z0 + H + 0.05, 0, white); q(u - W / 2, u + W / 2, z0, z0 + H, 0.004, pane); q(u - 0.014, u + 0.014, z0, z0 + H, 0.008, white); q(u - W / 2, u + W / 2, z0 + H * 0.58, z0 + H * 0.58 + 0.026, 0.008, white); };
  const doorM = paint(o.door || '#3f6f8c', { spec: 0.1 });
  win(-X * 0.62, 0.42, 'front'); win(X * 0.62, 0.42, 'front'); win(0, 0.42, 'left'); win(0, 0.42, 'right'); win(0, h + 0.12, 'left', 0.26, 0.28); win(0, h + 0.12, 'right', 0.26, 0.28);
  m.quad([-0.24, -Y - 0.012, 0.1], [0.24, -Y - 0.012, 0.1], [0.24, -Y - 0.012, 0.98], [-0.24, -Y - 0.012, 0.98], [0, -1, 0], white); m.quad([-0.18, -Y - 0.018, 0.12], [0.18, -Y - 0.018, 0.12], [0.18, -Y - 0.018, 0.92], [-0.18, -Y - 0.018, 0.92], [0, -1, 0], doorM);
  box(m, [-0.34, -Y - 0.34, 0], [0.34, -Y, 0.09], plinth);
  m.base = before;
}
function hedge(m, x0, y0, x1, y1, z, h = 0.34, w = 0.3) {
  const L = Math.hypot(x1 - x0, y1 - y0), n = Math.max(3, Math.round(L / 0.12)), rnd = seeded(Math.round(x0 * 91 + y0 * 57 + 400)), dx = (x1 - x0) / L, dy = (y1 - y0) / L;
  for (let i = 0; i <= n; i++) { const t = (L * i) / n, q = (i % 2 ? 1 : -1) * w * 0.16 + (rnd() - 0.5) * 0.05; puff(m, [x0 + dx * t - dy * q, y0 + dy * t + dx * q, z + h * (0.44 + rnd() * 0.05)], [w * 0.5, w * 0.5, h * (0.52 + rnd() * 0.05)], tone(LEAF, -0.05 + (rnd() - 0.5) * 0.1), i * 2.3 + x0, { coarse: true, rough: 0.13, low: -0.14, high: 0.08 }); }
}
/** The edge of the woods far away, seen only from the driver's seat. */
function woods() {
  const m = new Mesh(), rnd = seeded(77), n = 230;
  for (const [R, k, base] of [[25, 1, 0.0], [20.5, 0.8, 0.0]]) for (let i = 0; i < n; i++) {
    const a = (6.2832 * i) / n + rnd() * 0.01, x = Math.cos(a) * R, y = Math.sin(a) * R; if (Math.abs(x) < 1.9 || Math.abs(y) < 1.9) continue;
    const h = (1.6 + rnd() * 1.5) * k, w = 0.42 + rnd() * 0.22, tx = -Math.sin(a) * w, ty = Math.cos(a) * w, nn = [-Math.cos(a), -Math.sin(a), 0.5], mat = tone(SPRUCE, (rnd() - 0.5) * 0.16); m.tri([x - tx, y - ty, base], [x + tx, y + ty, base], [x, y, h], V.unit(nn), V.unit(nn), V.unit(nn), mat, -0.12, -0.12, 0.05);
  }
  return m;
}
function lampPost(m, x, y, z, toX, toY) {
  const l = Math.hypot(toX, toY) || 1, d = [toX / l, toY / l], pole = paint('#6d7785', { spec: 0.3 });
  limb(m, [[x, y, z], [x, y, z + 2.3], [x + d[0] * 0.12, y + d[1] * 0.12, z + 2.42], [x + d[0] * 0.5, y + d[1] * 0.5, z + 2.46]], 0.055, pole, 8);
  ball(m, [x + d[0] * 0.62, y + d[1] * 0.62, z + 2.45], [0.17, 0.12, 0.045], pole, 12, 6); ball(m, [x + d[0] * 0.62, y + d[1] * 0.62, z + 2.425], [0.13, 0.09, 0.03], { ...two('#d8d2bf', '#fffdf4'), lamp: LAMP.street }, 12, 6);
  return [x + d[0] * 0.62, y + d[1] * 0.62, z + 2.4];
}

/** The crossroads: the ground, which takes the shadows, and what stands on it. */
function village() {
  const ground = new Mesh(), things = new Mesh(), F = 60;
  ground.quad([-F, -F, 0], [F, -F, 0], [F, F, 0], [-F, F, 0], [0, 0, 1], ASPHALT);
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
    slab(ground, corner(sx, sy, ROAD, KERB, F), 0, 0.07, STONE, STONE_SIDE);
    slab(ground, corner(sx, sy, ROAD + 0.07, KERB - 0.04, F), 0.07, 0.075, tone(STONE, -0.05));
    slab(ground, corner(sx, sy, ROAD + 0.13, KERB - 0.08, F), 0.075, 0.08, STONE);
    slab(ground, corner(sx, sy, ROAD + WALK, KERB - 0.2, F), 0.08, 0.13, GRASS, GRASS_SIDE);
  }
  for (let q = 2.35; q < F; q += 1.05) for (const s of [-1, 1]) { const a = s * q, b = s * (q + 0.55), lo = Math.min(a, b), hi = Math.max(a, b); ground.quad([-0.04, lo, 0.006], [0.04, lo, 0.006], [0.04, hi, 0.006], [-0.04, hi, 0.006], [0, 0, 1], MARK); ground.quad([lo, -0.04, 0.006], [hi, -0.04, 0.006], [hi, 0.04, 0.006], [lo, 0.04, 0.006], [0, 0, 1], MARK); }
  const g = 0.13, t = things, flagAt = [2.75, 3.75, g];
  // North-east: the red cottage with its fence, its path and its flag.
  house(t, 4.05, 5.0, g, {}); flag(t, ...flagAt, null); leafy(t, 5.85, 3.55, g, 0.92, 3, { birch: true }); leafy(t, 2.45, 6.9, g, 1.0, 13);
  fence(t, 2.0, 2.12, 3.72, 2.12, g); fence(t, 4.38, 2.12, 9.5, 2.12, g); fence(t, 2.0, 2.12, 2.0, 6.2, g);
  slab(ground, [[3.78, 2.0], [4.32, 2.0], [4.32, 3.9], [3.78, 3.9]], 0.13, 0.136, GRAVEL); bush(t, 3.2, 3.75, g, 0.8, 2); bush(t, 4.95, 3.75, g, 0.8, 5, LEAF2); flowers(t, 2.9, 2.75, g, 0.75, 26, 3); flowers(t, 5.3, 2.7, g, 0.7, 22, 8);
  // North-west: the yellow house behind its hedge.
  house(t, -4.25, 5.3, g, { colour: '#e9c46f', roof: '#a4553d', door: '#4d7a5a', w: 2.7 }); leafy(t, -2.5, 3.35, g, 1.02, 7); leafy(t, -2.55, 7.7, g, 0.95, 17, { birch: true });
  hedge(t, -6.9, 2.2, -4.7, 2.2, g, 0.32, 0.26); hedge(t, -3.9, 2.2, -2.15, 2.2, g, 0.32, 0.26); slab(ground, [[-4.52, 2.0], [-3.98, 2.0], [-3.98, 4.2], [-4.52, 4.2]], 0.13, 0.136, GRAVEL); bush(t, -5.3, 4.1, g, 0.9, 4); flowers(t, -3.2, 2.85, g, 0.6, 20, 5);
  // Further away, until the ground fades into the page.
  house(t, 8.7, 5.3, g, { colour: '#8fb0c4', roof: '#4a515e', w: 2.4 }); house(t, -8.9, 5.5, g, {}); house(t, 4.9, 11.0, g, { colour: '#ece7dc', roof: '#8f4a38' }); house(t, -4.9, 11.6, g, { colour: '#a8402f' });
  leafy(t, 7.0, 3.4, g, 0.85, 11); leafy(t, -6.9, 3.6, g, 1.0, 5, { birch: true }); leafy(t, 2.6, 10.2, g, 1.0, 37, { birch: true }); leafy(t, -2.6, 12.4, g, 1.05, 41);
  [[6.6, 7.4, 1.5], [7.8, 8.6, 1.8], [-6.7, 7.9, 1.7], [-7.9, 7.2, 1.4], [3.0, 13.5, 1.8], [-6.6, 13.4, 2.0], [7.4, 12.6, 2], [11.6, 7.4, 1.8], [-12, 7.6, 1.9], [11, 3.6, 1.3], [-11.2, 3.7, 1.4], [2.8, 17, 2], [-2.9, 17.4, 2.2]].forEach(([x, y, k], i) => spruce(t, x, y, g, k, i + 2));
  // South: low, so that nothing stands between the learner and the road.
  hedge(t, 2.2, -2.2, 6.4, -2.2, g, 0.26, 0.26); hedge(t, 2.2, -2.2, 2.2, -5.4, g, 0.26, 0.26); hedge(t, -6.4, -2.2, -2.2, -2.2, g, 0.26, 0.26); flowers(t, -2.9, -3.1, g, 0.9, 34, 11); flowers(t, 3.3, -3.4, g, 0.9, 34, 14); bush(t, -3.9, -3.9, g, 1.0, 6); bush(t, 4.2, -4.2, g, 1.0, 9, LEAF2);
  leafy(t, -5.6, -3.7, g, 0.9, 19); leafy(t, 6.0, -3.9, g, 0.9, 23, { birch: true });
  const lights = [lampPost(t, -1.42, 2.35, 0.08, 1, -0.35), lampPost(t, 1.42, 7.6, 0.08, -1, 0), lampPost(t, 7.6, 1.42, 0.08, 0, -1), lampPost(t, -7.4, -1.42, 0.08, 0, 1)];
  return { ground, things, lights, flagAt };
}
