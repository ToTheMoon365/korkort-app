// Gathers the parts of a model and writes them as one small file that the page reads.
import { mkdirSync, writeFileSync } from 'node:fs';
import { cut, lighter, openness, slope, surface } from './solid.mjs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
if (!process.env.OUT) throw new Error('Run build.sh, which says where the models go');
/** Where the models are written. */
export const DIR = join(process.env.OUT, 'models');
const { MeshoptSimplifier } = await import(
  pathToFileURL(join(process.env.OUT, 'vendor', 'meshopt_simplifier.js')).href
);
await MeshoptSimplifier.ready;
export const simplifier = MeshoptSimplifier;

export class Model {
  constructor(name) {
    this.name = name;
    this.parts = [];
    this.t0 = Date.now();
  }
  /** Adds the surface of f, or a piece of it, in a material. Options: lo, hi, h, keep (negative stays), error, ao (the function that shades), reach. */
  solid(material, f, o) {
    const m = o.mesh || surface(f, o.lo, o.hi, o.h, o.slack);
    return this.piece(material, f, m, o);
  }
  piece(material, f, mesh, o = {}) {
    let m = mesh;
    for (const g of [o.keep || []].flat()) m = cut(m, g);
    if (!m.I.length) {
      console.log('  empty', material);
      return m;
    }
    const norm = (q) => {
      const n = new Float32Array(q.P.length);
      for (let i = 0; i < q.P.length; i += 3) {
        const s = slope(f, q.P[i], q.P[i + 1], q.P[i + 2], o.fine || 0.002);
        n[i] = s[0];
        n[i + 1] = s[1];
        n[i + 2] = s[2];
      }
      return n;
    };
    const l = o.error === 0 ? m : lighter(m, MeshoptSimplifier, norm(m), o.error ?? 0.0012),
      N = norm(l),
      A = new Float32Array(l.P.length / 3).fill(1);
    if (o.flip) {
      for (let i = 0; i < N.length; i++) N[i] = -N[i];
      for (let i = 0; i < l.I.length; i += 3) [l.I[i], l.I[i + 1]] = [l.I[i + 1], l.I[i]];
    }
    if (o.ao)
      for (let i = 0; i < A.length; i++)
        A[i] = openness(
          o.ao,
          l.P[3 * i],
          l.P[3 * i + 1],
          l.P[3 * i + 2],
          [N[3 * i], N[3 * i + 1], N[3 * i + 2]],
          o.reach || 0.5,
        );
    this.add(material, l.P, N, l.I, A, o.extra);
    return m;
  }
  add(material, P, N, I, A, extra) {
    this.parts.push({
      material,
      P: Float32Array.from(P),
      N: Float32Array.from(N),
      I: Uint32Array.from(I),
      A: A ? Float32Array.from(A) : new Float32Array(P.length / 3).fill(1),
      extra,
    });
  }
  /** Makes one part of those in the same material that move together, so that they are drawn at once. */
  together() {
    const groups = Map.groupBy(this.parts, (p) => p.material + JSON.stringify(p.extra ?? ''));
    this.parts = [...groups.values()].map((list) => {
      const { P, N, I } = joined(list),
        A = list.flatMap((p) => [...p.A]);
      return {
        ...list[0],
        P: Float32Array.from(P),
        N: Float32Array.from(N),
        I: Uint32Array.from(I),
        A: Float32Array.from(A),
      };
    });
    return this;
  }
  save(dir, meta = {}) {
    const head = { name: this.name, meta, parts: [] },
      chunks = [];
    let at = 0;
    const push = (b) => {
      chunks.push(b);
      at += b.byteLength;
      while (at % 4) {
        chunks.push(Buffer.alloc(1));
        at++;
      }
    };
    for (const p of this.parts) {
      const n = p.P.length / 3,
        NA = new Int8Array(n * 4);
      for (let i = 0; i < n; i++) {
        for (let k = 0; k < 3; k++)
          NA[4 * i + k] = Math.round(Math.max(-1, Math.min(1, p.N[3 * i + k])) * 127);
        NA[4 * i + 3] = Math.round(Math.max(0, Math.min(1, p.A[i])) * 127);
      }
      const e = { material: p.material, n, i: p.I.length, ...(p.extra || {}) };
      e.p = at;
      push(Buffer.from(p.P.buffer));
      e.na = at;
      push(Buffer.from(NA.buffer));
      e.ix = at;
      const I = n < 65536 ? Uint16Array.from(p.I) : p.I;
      e.wide = n >= 65536;
      push(Buffer.from(I.buffer));
      head.parts.push(e);
    }
    mkdirSync(dir, { recursive: true });
    const h = Buffer.from(JSON.stringify(head)),
      pad = Buffer.alloc((4 - ((h.length + 4) % 4)) % 4, 32),
      len = Buffer.alloc(4);
    len.writeUInt32LE(h.length + pad.length);
    writeFileSync(`${dir}/${this.name}.bin`, Buffer.concat([len, h, pad, ...chunks]));
    console.log(
      this.name,
      this.parts.map((p) => `${p.material}:${p.I.length / 3}`).join(' '),
      '| triangles',
      this.parts.reduce((s, p) => s + p.I.length / 3, 0),
      '| kB',
      Math.round((at + h.length) / 1024),
      '|',
      ((Date.now() - this.t0) / 1000).toFixed(1),
      's',
    );
  }
}
/** A shape turned round the y axis: the profile is [radius, y]. */
export function turned(profile, seg, centre = [0, 0, 0], sign = 1) {
  const P = [],
    N = [],
    I = [],
    m = profile.length;
  for (let i = 0; i <= seg; i++) {
    const a = (2 * Math.PI * i) / seg,
      c = Math.cos(a),
      s = Math.sin(a);
    for (let j = 0; j < m; j++) {
      const p = profile[j],
        q = profile[Math.max(0, j - 1)],
        r = profile[Math.min(m - 1, j + 1)],
        dr = r[0] - q[0],
        dy = r[1] - q[1],
        l = Math.hypot(dr, dy) || 1;
      P.push(centre[0] + p[0] * c, centre[1] + p[1] * sign, centre[2] + p[0] * s);
      N.push((dy / l) * c, (-dr / l) * sign, (dy / l) * s);
    }
  }
  for (let i = 0; i < seg; i++)
    for (let j = 0; j < m - 1; j++) {
      const a = i * m + j,
        b = a + 1,
        c = a + m,
        d = c + 1;
      if (sign > 0) I.push(a, b, c, b, d, c);
      else I.push(a, c, b, b, c, d);
    }
  return { P, N, I };
}
export { cut, surface };
/** A tube along points, with a radius for each point or one for all, and round ends. */
export function tube(points, radius, seg = 10, caps = true) {
  const P = [],
    N = [],
    I = [],
    n = points.length,
    R = (i) => (Array.isArray(radius) ? radius[i] : radius),
    sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
    unit = (a) => {
      const l = Math.hypot(...a) || 1;
      return a.map((x) => x / l);
    },
    cross = (a, b) => [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0],
    ];
  let u = null;
  for (let i = 0; i < n; i++) {
    const t = unit(sub(points[Math.min(n - 1, i + 1)], points[Math.max(0, i - 1)]));
    if (!u) u = unit(cross(t, Math.abs(t[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0]));
    else {
      const d = u[0] * t[0] + u[1] * t[1] + u[2] * t[2];
      u = unit([u[0] - d * t[0], u[1] - d * t[1], u[2] - d * t[2]]);
    }
    const v = cross(t, u);
    for (let j = 0; j <= seg; j++) {
      const a = (2 * Math.PI * j) / seg,
        c = Math.cos(a),
        s = Math.sin(a),
        q = [0, 1, 2].map((k) => u[k] * c + v[k] * s);
      P.push(...points[i].map((x, k) => x + q[k] * R(i)));
      N.push(...q);
    }
  }
  for (let i = 0; i < n - 1; i++)
    for (let j = 0; j < seg; j++) {
      const a = i * (seg + 1) + j,
        b = a + seg + 1;
      I.push(a, a + 1, b, a + 1, b + 1, b);
    }
  if (caps)
    for (const e of [0, n - 1]) {
      const t = unit(sub(points[e], points[e ? n - 2 : 1])),
        c = P.length / 3;
      P.push(...points[e].map((x, k) => x + t[k] * R(e) * 0.4));
      N.push(...t);
      for (let j = 0; j < seg; j++) {
        const a = e * (seg + 1) + j;
        if (e) I.push(a, a + 1, c);
        else I.push(a + 1, a, c);
      }
    }
  return { P, N, I };
}
export const joined = (list) => {
  const P = [],
    N = [],
    I = [];
  for (const m of list) {
    const b = P.length / 3;
    for (const v of m.P) P.push(v);
    for (const v of m.N) N.push(v);
    for (const i of m.I) I.push(i + b);
  }
  return { P, N, I };
};
