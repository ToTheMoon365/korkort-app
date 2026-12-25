// Vectors, matrices and solids for the simulator's world. Right-handed: x to
// the right, y ahead of the learner's car, z up. A vehicle's own frame has u
// ahead, v to its left and z up. The solids are those of the welcome tour
// (vehicles.js), here as triangles, so that any camera can look at them.
const V = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  unit: (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  mix: (a, b, t) => a.map((x, i) => x + (b[i] - x) * t),
};
const M4 = {
  mul(a, b) { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; },
  persp(fovy, aspect, n, f) { const t = 1 / Math.tan(fovy / 2); return new Float32Array([t / aspect, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]); },
  look(e, c, up) { const z = V.unit(V.sub(e, c)), x = V.unit(V.cross(up, z)), y = V.cross(z, x); return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -V.dot(x, e), -V.dot(y, e), -V.dot(z, e), 1]); },
  // Stands at p, heads along the angle a from the x axis, and leans by pitch and roll.
  place(p, a, pitch = 0, k = 1) {
    const c = Math.cos(a), s = Math.sin(a), cp = Math.cos(pitch), sp = Math.sin(pitch);
    return new Float32Array([c * cp * k, s * cp * k, sp * k, 0, -s * k, c * k, 0, 0, -c * sp * k, -s * sp * k, cp * k, 0, p[0], p[1], p[2], 1]);
  },
  apply(m, p, w = 1) { return [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12] * w, m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13] * w, m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14] * w, m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15] * w]; },
};

const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const INK = rgb('#101620'), WHITE = [1, 1, 1];
/** A surface: its colour turned away from the light, in full light, and its gloss, as in the tour. */
function paint(base, o = {}) {
  const c = typeof base === 'string' ? rgb(base) : base;
  return { dark: V.mix(c, INK, o.shade ?? 0.34), light: V.mix(c, WHITE, o.lift ?? 0.14), spec: o.spec ?? 0.4, shine: o.shine ?? 26, lamp: o.lamp ?? 0 };
}
const two = (dark, light, o = {}) => ({ dark: rgb(dark), light: rgb(light), spec: o.spec ?? 0.08, shine: o.shine ?? 12, lamp: o.lamp ?? 0 });
/** The same surface a little darker (k < 0) or lighter (k > 0). */
const tone = (m, k) => ({ ...m, dark: V.mix(m.dark, k > 0 ? WHITE : INK, Math.abs(k)), light: V.mix(m.light, k > 0 ? WHITE : INK, Math.abs(k)) });
const GLASS = two('#1f2d3d', '#5d7690', { spec: 1, shine: 40 });
const TYRE = paint('#272d36', { shade: 0.3, lift: 0.07, spec: 0.05, shine: 8 });
const TRIM = paint('#39424f', { shade: 0.3, lift: 0.12, spec: 0.2, shine: 16 });
const CHROME = paint('#c9d1dc', { shade: 0.3, lift: 0.25, spec: 0.5, shine: 20 });
/** What a lamp is, for the shader: it glows by its own light when it is on. */
const LAMP = { none: 0, head: 1, tail: 2, left: 3, right: 4, window: 5, street: 6 };

const STRIDE = 15;
class Mesh {
  constructor() { this.d = []; this.base = null; }
  vert(p, n, m, k = 0) {
    const q = this.base ? this.base(p) : p, r = this.base ? V.unit(V.sub(this.base(V.add(p, n)), q)) : n, t = k ? tone(m, k) : m;
    this.d.push(q[0], q[1], q[2], r[0], r[1], r[2], ...t.dark, ...t.light, t.spec, t.shine, t.lamp);
  }
  tri(a, b, c, na, nb, nc, m, ka = 0, kb = 0, kc = 0) { this.vert(a, na, m, ka); this.vert(b, nb, m, kb); this.vert(c, nc, m, kc); }
  quad(a, b, c, d, n, m, k = [0, 0, 0, 0]) { const N = Array.isArray(n[0]) ? n : [n, n, n, n]; this.tri(a, b, c, N[0], N[1], N[2], m, k[0], k[1], k[2]); this.tri(a, c, d, N[0], N[2], N[3], m, k[0], k[2], k[3]); }
  /** A flat polygon of 3D points in one plane, given by its 2D shape. */
  flat(pts2, to3, n, m, kOf) {
    const c = pts2.reduce((q, p) => [q[0] + p[0] / pts2.length, q[1] + p[1] / pts2.length], [0, 0]), side = pts2.map((p, i) => { const q = pts2[(i + 1) % pts2.length]; return (p[0] - c[0]) * (q[1] - c[1]) - (p[1] - c[1]) * (q[0] - c[0]); }), sum = side.reduce((x, y) => x + y, 0);
    if (side.every((x) => x * Math.sign(sum) > -0.05 * Math.abs(sum))) { pts2.forEach((p, i) => { const q = pts2[(i + 1) % pts2.length]; this.tri(to3(c), to3(p), to3(q), n, n, n, m, ...(kOf ? [kOf(c), kOf(p), kOf(q)] : [])); }); return; }
    for (const [a, b, c] of earcut(pts2)) this.tri(to3(pts2[a]), to3(pts2[b]), to3(pts2[c]), n, n, n, m, ...(kOf ? [kOf(pts2[a]), kOf(pts2[b]), kOf(pts2[c])] : []));
  }
  array() { return new Float32Array(this.d); }
}

/** Cuts a simple polygon into triangles. */
function earcut(pts) {
  const n = pts.length, idx = [...Array(n).keys()], out = [];
  let area = 0; for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; }
  if (area < 0) idx.reverse();
  const cr = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  let guard = 0;
  while (idx.length > 3 && guard++ < 5000) {
    let cut = false;
    for (let i = 0; i < idx.length; i++) {
      const ia = idx[(i + idx.length - 1) % idx.length], ib = idx[i], ic = idx[(i + 1) % idx.length], a = pts[ia], b = pts[ib], c = pts[ic];
      const s = cr(a, b, c);
      if (s < -1e-12) continue;
      if (s > 1e-12 && idx.some((k) => k !== ia && k !== ib && k !== ic && cr(a, b, pts[k]) > 1e-9 && cr(b, c, pts[k]) > 1e-9 && cr(c, a, pts[k]) > 1e-9)) continue;
      if (s > 1e-12) out.push([ia, ib, ic]);
      idx.splice(i, 1); cut = true; break;
    }
    if (!cut) break;
  }
  if (idx.length === 3) out.push(idx);
  return out;
}
/** Keeps the part of a polygon to the left of the line from p to q. */
function clip(poly, p, q) {
  const side = (a) => (q[0] - p[0]) * (a[1] - p[1]) - (q[1] - p[1]) * (a[0] - p[0]), out = [];
  poly.forEach((a, i) => { const b = poly[(i + 1) % poly.length], sa = side(a), sb = side(b); if (sa >= 0) out.push(a); if (sa * sb < 0) { const t = sa / (sa - sb); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } });
  return out;
}
/** Draws a polygon in by d on every side. */
function inset(poly, d) {
  const n = poly.length;
  return poly.map((b, i) => {
    const a = poly[(i + n - 1) % n], c = poly[(i + 1) % n], e1 = [b[0] - a[0], b[1] - a[1]], e2 = [c[0] - b[0], c[1] - b[1]], l1 = Math.hypot(...e1) || 1, l2 = Math.hypot(...e2) || 1;
    const m = [-e1[1] / l1 - e2[1] / l2, e1[0] / l1 + e2[0] / l2], l = Math.hypot(...m) || 1, k = Math.min(3, 2 / l);
    return [b[0] + (m[0] / l) * d * k * (l / 2 > 0.3 ? 1 : 0.5), b[1] + (m[1] / l) * d * k * (l / 2 > 0.3 ? 1 : 0.5)];
  });
}

/** A closed profile in (u, z), counter-clockwise, each corner rounded by r, as in vehicles.js. */
function shape(points, o = {}) {
  const n = points.length, tags0 = o.tags || points.map(() => 'body'), seg = o.seg ?? 4, pts = [], tags = [];
  for (let i = 0; i < n; i++) {
    const a = points[(i + n - 1) % n], b = points[i], c = points[(i + 1) % n], ri = Array.isArray(o.r) ? o.r[i] : (o.r ?? 0.04);
    const la = Math.hypot(a[0] - b[0], a[1] - b[1]), lc = Math.hypot(c[0] - b[0], c[1] - b[1]);
    const d1 = [(a[0] - b[0]) / la, (a[1] - b[1]) / la], d2 = [(c[0] - b[0]) / lc, (c[1] - b[1]) / lc];
    const phi = Math.acos(Math.max(-1, Math.min(1, d1[0] * d2[0] + d1[1] * d2[1]))), t = Math.min(ri / Math.tan(phi / 2), la * 0.5, lc * 0.5);
    const tin = tags0[(i + n - 1) % n], tout = tags0[i];
    if (!(ri > 0) || !(t > 1e-4) || phi > Math.PI - 0.02) { pts.push(b); tags.push(tout); continue; }
    const corner = tin === 'glass' ? tout : tout === 'glass' ? tin : tout, p1 = [b[0] + d1[0] * t, b[1] + d1[1] * t], p2 = [b[0] + d2[0] * t, b[1] + d2[1] * t];
    for (let k = 0; k <= seg; k++) { const s = k / seg, w0 = (1 - s) * (1 - s), w1 = 2 * (1 - s) * s, w2 = s * s; pts.push([w0 * p1[0] + w1 * b[0] + w2 * p2[0], w0 * p1[1] + w1 * b[1] + w2 * p2[1]]); tags.push(k < seg ? corner : tout); }
  }
  const P = [], T = [];
  pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; if (Math.hypot(p[0] - q[0], p[1] - q[1]) < 1e-6) return; P.push(p); T.push(tags[i]); });
  return { pts: P, tags: T };
}
const ring = (cu, cz, r, n = 24) => Array.from({ length: n }, (_, i) => { const t = (2 * Math.PI * i) / n; return [cu + r * Math.cos(t), cz + r * Math.sin(t)]; });
const ramp = (x, a, b) => Math.max(0, Math.min(1, (x - a) / (b - a)));

/** The profile extruded across v in [vc - hw, vc + hw], its side edges rounded by r. Returns the flat side as a polygon. */
function solid(mesh, pr, o) {
  const { pts, tags } = pr, n = pts.length, { hw, vc = 0, mats } = o, segs = o.segs ?? 3, rOf = typeof o.r === 'function' ? o.r : () => o.r ?? 0.05;
  const sideMat = o.sideMat || mats.body, en = [], vn = [], rr = [], core = [];
  for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n], du = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(du, dz); en.push(l > 1e-9 ? [dz / l, -du / l] : [0, 0]); }
  for (let i = 0; i < n; i++) { const p = en[(i + n - 1) % n], q = en[i], s = [p[0] + q[0], p[1] + q[1]], l = Math.hypot(s[0], s[1]) || 1; vn.push([s[0] / l, s[1] / l]); }
  for (let i = 0; i < n; i++) { rr.push(Math.max(0, Math.min(rOf(pts[i]), hw * 0.95))); core.push([pts[i][0] - rr[i] * vn[i][0], pts[i][1] - rr[i] * vn[i][1]]); }
  const smooth = en.map((q, i) => { const p = en[(i + n - 1) % n]; return p[0] * q[0] + p[1] * q[1] > 0.77; });
  const P = (u, v, z) => [u, vc + v, z];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, a = pts[i], b = pts[j], m = mats[tags[i]] || mats.body, wa = hw - rr[i], wb = hw - rr[j], na = smooth[i] ? vn[i] : en[i], nb = smooth[j] ? vn[j] : en[i], N = (q) => [q[0], 0, q[1]];
    mesh.quad(P(a[0], -wa, a[1]), P(b[0], -wb, b[1]), P(b[0], wb, b[1]), P(a[0], wa, a[1]), [N(na), N(nb), N(nb), N(na)], m);
  }
  const zs = core.map((c) => c[1]), z0 = Math.min(...zs), z1 = Math.max(...zs), kOf = (p) => { const t = ramp(p[1], z0, z1); return t > 0.5 ? (o.sideLift ?? 0.08) * (t - 0.5) * 2 : -(o.sideDrop ?? 0.14) * (0.5 - t) * 2; };
  for (const s of [-1, 1]) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      if (rr[i] < 1e-4 && rr[j] < 1e-4) continue;
      const top = tags[i] === 'glass' ? sideMat : mats[tags[i]] || mats.body, ni = smooth[i] ? vn[i] : en[i], nj = smooth[j] ? vn[j] : en[i];
      const F = (x, t) => P(core[x][0] + rr[x] * Math.cos(t) * vn[x][0], s * (hw - rr[x] + rr[x] * Math.sin(t)), core[x][1] + rr[x] * Math.cos(t) * vn[x][1]);
      const Nn = (q, t) => [q[0] * Math.cos(t), s * Math.sin(t), q[1] * Math.cos(t)];
      for (let k = 0; k < segs; k++) { const t0 = (Math.PI / 2) * (k / segs), t1 = (Math.PI / 2) * ((k + 1) / segs), m = (t0 + t1) / 2 < Math.PI / 4 ? top : sideMat; mesh.quad(F(i, t0), F(j, t0), F(j, t1), F(i, t1), [Nn(ni, t0), Nn(nj, t0), Nn(nj, t1), Nn(ni, t1)], m); }
    }
    mesh.flat(core, (p) => P(p[0], s * hw, p[1]), [0, s, 0], sideMat, kOf);
  }
  return { core, hw, vc, pts, mesh, kOf };
}
/** A flat shape on one side of a solid: s = 1 is the left, -1 the right. */
const onSide = (part, s, poly, m, lift = 0.004, kOf) => { if (poly.length > 2) part.mesh.flat(poly, (p) => [p[0], part.vc + s * (part.hw + lift), p[1]], [0, s, 0], m, kOf); };
/** The front-most (or rear-most) u of a profile at the height z. */
function endU(pts, z, front) {
  let best = front ? -Infinity : Infinity;
  pts.forEach((a, i) => { const b = pts[(i + 1) % pts.length]; if (a[1] === b[1] || (a[1] - z) * (b[1] - z) > 0) return; const u = a[0] + ((z - a[1]) / (b[1] - a[1])) * (b[0] - a[0]); best = front ? Math.max(best, u) : Math.min(best, u); });
  return best;
}
/** A patch on the front or the rear, between the heights z0 and z1 and across v0 to v1. */
function endPatch(mesh, pts, front, z0, z1, v0, v1, m, lift = 0.007) {
  const o = front ? lift : -lift, n = 4;
  for (let k = 0; k < n; k++) {
    const a = z0 + ((z1 - z0) * k) / n, b = z0 + ((z1 - z0) * (k + 1)) / n, ua = endU(pts, a, front) + o, ub = endU(pts, b, front) + o, nn = V.unit([(front ? 1 : -1) * (b - a), 0, (front ? 1 : -1) * (ua - ub)]);
    mesh.quad([ua, v0, a], [ua, v1, a], [ub, v1, b], [ub, v0, b], nn, m);
  }
}
/** A round bar through points, with round joints. */
function limb(mesh, pts, w, m, sides = 10) {
  const r = w / 2;
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i], b = pts[i + 1], d = V.unit(V.sub(b, a)), x = V.unit(V.cross(d, Math.abs(d[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0])), y = V.cross(d, x);
    for (let k = 0; k < sides; k++) {
      const t0 = (2 * Math.PI * k) / sides, t1 = (2 * Math.PI * (k + 1)) / sides, n0 = V.add(V.mul(x, Math.cos(t0)), V.mul(y, Math.sin(t0))), n1 = V.add(V.mul(x, Math.cos(t1)), V.mul(y, Math.sin(t1)));
      mesh.quad(V.add(a, V.mul(n0, r)), V.add(a, V.mul(n1, r)), V.add(b, V.mul(n1, r)), V.add(b, V.mul(n0, r)), [n0, n1, n1, n0], m);
    }
  }
  for (const p of pts) ball(mesh, p, [r, r, r], m, sides, 5);
}
/** An ellipsoid, or its cap over z >= from. */
function ball(mesh, c, r, m, nu = 14, nv = 9, from = -1) {
  const a0 = Math.asin(from), P = (i, j) => { const t = (2 * Math.PI * i) / nu, a = a0 + ((Math.PI / 2 - a0) * j) / nv, q = [Math.cos(a) * Math.cos(t), Math.cos(a) * Math.sin(t), Math.sin(a)]; return { p: [c[0] + r[0] * q[0], c[1] + r[1] * q[1], c[2] + r[2] * q[2]], n: V.unit([q[0] / r[0], q[1] / r[1], q[2] / r[2]]) }; };
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = P(i, j), b = P(i + 1, j), d = P(i + 1, j + 1), e = P(i, j + 1); mesh.quad(a.p, b.p, d.p, e.p, [a.n, b.n, d.n, e.n], m); }
}
/** A box with its lower corner at a and its upper at b, and rounded upright edges when r > 0. */
function box(mesh, a, b, m, k = 0) {
  const [x0, y0, z0] = a, [x1, y1, z1] = b, K = [k, k, k, k];
  mesh.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], m, K);
  mesh.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0], m, K);
  mesh.quad([x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1], [1, 0, 0], m, K);
  mesh.quad([x1, y1, z0], [x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [0, 1, 0], m, K);
  mesh.quad([x0, y1, z0], [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [-1, 0, 0], m, K);
}
/** A shape in the plane (x, y), raised from z0 to z1. */
function slab(mesh, poly, z0, z1, top, side) {
  mesh.flat(poly, (p) => [p[0], p[1], z1], [0, 0, 1], top);
  let area = 0; poly.forEach((a, i) => { const b = poly[(i + 1) % poly.length]; area += a[0] * b[1] - b[0] * a[1]; });
  const ps = area < 0 ? [...poly].reverse() : poly;
  if (side) ps.forEach((a, i) => { const b = ps[(i + 1) % ps.length], n = V.unit([b[1] - a[1], a[0] - b[0], 0]); mesh.quad([a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1], [a[0], a[1], z1], n, side); });
}

/** A crown of leaves: a ball with a lumpy skin, lighter at its top. */
const icosphere = (levels) => {
  const t = (1 + Math.sqrt(5)) / 2; let v = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(V.unit), f = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  for (let k = 0; k < levels; k++) { const at = new Map(), mid = (a, b) => { const key = a < b ? a * 9999 + b : b * 9999 + a; if (!at.has(key)) { v.push(V.unit(V.add(v[a], v[b]))); at.set(key, v.length - 1); } return at.get(key); }; f = f.flatMap(([a, b, c]) => { const x = mid(a, b), y = mid(b, c), z = mid(c, a); return [[a, x, z], [b, y, x], [c, z, y], [x, y, z]]; }); }
  return { v, f };
};
const ICO1 = icosphere(1), ICO2 = icosphere(2);
function puff(mesh, c, r, m, seed, o = {}) {
  const { v, f } = o.coarse ? ICO1 : ICO2, s = seed * 1.7, rough = o.rough ?? 0.1, n = (q) => Math.sin(q[0] * 5.1 + s) * Math.sin(q[1] * 4.7 + s * 1.3) + 0.6 * Math.sin(q[2] * 7.3 + q[0] * 4.1 + s * 2.1), P = v.map((q) => { const k = 1 + rough * n(q); return [c[0] + r[0] * q[0] * k, c[1] + r[1] * q[1] * k, c[2] + r[2] * q[2] * k]; }), N = v.map(() => [0, 0, 0]);
  for (const [a, b, d] of f) { const x = V.cross(V.sub(P[b], P[a]), V.sub(P[d], P[a])); for (const i of [a, b, d]) N[i] = V.add(N[i], x); }
  const U = N.map(V.unit), K = v.map((q) => (o.low ?? -0.1) + ((o.high ?? 0.07) - (o.low ?? -0.1)) * (q[2] + 1) / 2);
  for (const [a, b, d] of f) mesh.tri(P[a], P[b], P[d], U[a], U[b], U[d], m, K[a], K[b], K[d]);
}
