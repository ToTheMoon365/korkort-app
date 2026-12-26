// Shapes as distance functions, and the smooth meshes that they become.
// Metres, with x forward, y to the left and z up.
export const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
export const mix = (a, b, t) => a + (b - a) * t;
export const ss = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
export const smin = (a, b, k) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};
export const smax = (a, b, k) => -smin(-a, -b, k);
export const bump = (x, c, w) => Math.exp(-(((x - c) / w) ** 2));

export const ball = (x, y, z, r) => Math.sqrt(x * x + y * y + z * z) - r;
export const egg = (x, y, z, a, b, c) => {
  const k = Math.sqrt((x / a) ** 2 + (y / b) ** 2 + (z / c) ** 2),
    g = Math.sqrt((x / a / a) ** 2 + (y / b / b) ** 2 + (z / c / c) ** 2);
  return k < 1e-6 ? -Math.min(a, b, c) : (k * (k - 1)) / g;
};
export const box = (x, y, z, a, b, c, r = 0) => {
  const p = Math.abs(x) - a + r,
    q = Math.abs(y) - b + r,
    s = Math.abs(z) - c + r;
  return (
    Math.sqrt(Math.max(p, 0) ** 2 + Math.max(q, 0) ** 2 + Math.max(s, 0) ** 2) +
    Math.min(Math.max(p, q, s), 0) -
    r
  );
};
/** A limb between two points that goes from one radius to another. */
export const limb = (x, y, z, A, B, r1, r2 = r1) => {
  const bx = B[0] - A[0],
    by = B[1] - A[1],
    bz = B[2] - A[2],
    px = x - A[0],
    py = y - A[1],
    pz = z - A[2],
    t = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz), 0, 1);
  return Math.sqrt((px - bx * t) ** 2 + (py - by * t) ** 2 + (pz - bz * t) ** 2) - mix(r1, r2, t);
};
/** A disc or a tube round the y axis. */
export const disc = (x, y, z, r, h, k = 0) => {
  const p = Math.sqrt(x * x + z * z) - r + k,
    q = Math.abs(y) - h + k;
  return Math.sqrt(Math.max(p, 0) ** 2 + Math.max(q, 0) ** 2) + Math.min(Math.max(p, q), 0) - k;
};

/** The signed distance to a closed outline in the plane, negative inside. */
export function outline(points) {
  const n = points.length,
    X = Float64Array.from(points, (p) => p[0]),
    Y = Float64Array.from(points, (p) => p[1]);
  return (u, v) => {
    let d = 1e18,
      s = 1;
    for (let i = 0, j = n - 1; i < n; j = i++) {
      const ex = X[j] - X[i],
        ey = Y[j] - Y[i],
        wx = u - X[i],
        wy = v - Y[i],
        t = clamp((wx * ex + wy * ey) / (ex * ex + ey * ey), 0, 1),
        bx = wx - ex * t,
        by = wy - ey * t;
      d = Math.min(d, bx * bx + by * by);
      const c1 = v >= Y[i],
        c2 = v < Y[j],
        c3 = ex * wy > ey * wx;
      if ((c1 && c2 && c3) || (!c1 && !c2 && !c3)) s = -s;
    }
    return s * Math.sqrt(d);
  };
}
/** The distance to an open line in the plane. */
export function line(points) {
  return (u, v) => {
    let d = 1e18;
    for (let i = 1; i < points.length; i++) {
      const [ax, ay] = points[i - 1],
        ex = points[i][0] - ax,
        ey = points[i][1] - ay,
        wx = u - ax,
        wy = v - ay,
        t = clamp((wx * ex + wy * ey) / (ex * ex + ey * ey || 1), 0, 1);
      d = Math.min(d, (wx - ex * t) ** 2 + (wy - ey * t) ** 2);
    }
    return Math.sqrt(d);
  };
}
/** A smooth curve through points (Catmull-Rom). */
export function curve(p, closed = true, steps = 8) {
  const n = p.length,
    out = [],
    at = (i) => (closed ? p[(i + n) % n] : p[clamp(i, 0, n - 1)]);
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = at(i - 1),
      b = at(i),
      c = at(i + 1),
      d = at(i + 2),
      t01 = Math.hypot(b[0] - a[0], b[1] - a[1]) ** 0.5 || 1e-4,
      t12 = Math.hypot(c[0] - b[0], c[1] - b[1]) ** 0.5 || 1e-4,
      t23 = Math.hypot(d[0] - c[0], d[1] - c[1]) ** 0.5 || 1e-4;
    const m = (k) => [
        t12 * ((b[k] - a[k]) / t01 - (c[k] - a[k]) / (t01 + t12)) + (c[k] - b[k]),
        t12 * ((d[k] - c[k]) / t23 - (d[k] - b[k]) / (t12 + t23)) + (c[k] - b[k]),
      ],
      [m1x, m2x] = m(0),
      [m1y, m2y] = m(1);
    for (let s = 0; s < steps; s++) {
      const t = s / steps,
        t2 = t * t,
        t3 = t2 * t,
        q = (k, m1, m2) =>
          (2 * t3 - 3 * t2 + 1) * b[k] +
          (t3 - 2 * t2 + t) * m1 +
          (-2 * t3 + 3 * t2) * c[k] +
          (t3 - t2) * m2;
      out.push([q(0, m1x, m2x), q(1, m1y, m2y)]);
    }
  }
  if (!closed) out.push(p[n - 1].slice(0, 2));
  return out;
}
/** An outline with a rounded corner at each point: [u, v, radius]. */
export function rounded(p, steps = 6) {
  const n = p.length,
    out = [];
  for (let i = 0; i < n; i++) {
    const a = p[(i + n - 1) % n],
      b = p[i],
      c = p[(i + 1) % n],
      r = b[2] || 0,
      la = Math.hypot(a[0] - b[0], a[1] - b[1]),
      lc = Math.hypot(c[0] - b[0], c[1] - b[1]),
      k = Math.min(r, la * 0.48, lc * 0.48);
    if (!k) {
      out.push([b[0], b[1]]);
      continue;
    }
    const s = [b[0] + ((a[0] - b[0]) / la) * k, b[1] + ((a[1] - b[1]) / la) * k],
      e = [b[0] + ((c[0] - b[0]) / lc) * k, b[1] + ((c[1] - b[1]) / lc) * k];
    for (let j = 0; j <= steps; j++) {
      const t = j / steps;
      out.push([0, 1].map((q) => (1 - t) ** 2 * s[q] + 2 * t * (1 - t) * b[q] + t * t * e[q]));
    }
  }
  return out;
}

/** The slope of a distance function: the way out of the shape. */
export function slope(f, x, y, z, e = 0.0015) {
  const a = f(x + e, y, z) - f(x - e, y, z),
    b = f(x, y + e, z) - f(x, y - e, z),
    c = f(x, y, z + e) - f(x, y, z - e),
    l = Math.sqrt(a * a + b * b + c * c) || 1;
  return [a / l, b / l, c / l, l / (2 * e)];
}

/** The surface where the function is zero, as triangles, with every corner moved onto the surface. */
export function surface(f, lo, hi, h, slack = 1.35) {
  const N = [0, 1, 2].map((k) => Math.ceil((hi[k] - lo[k]) / h)),
    [nx, ny, nz] = N,
    px = nx + 1,
    py = ny + 1,
    G = new Float32Array(px * py * (nz + 1)).fill(NaN),
    at = (i, j, k) => i + px * (j + py * k),
    B = 6,
    R = ((B * h * Math.sqrt(3)) / 2) * slack;
  const value = (i, j, k) => {
    const q = at(i, j, k);
    let v = G[q];
    if (v !== v) {
      v = f(lo[0] + i * h, lo[1] + j * h, lo[2] + k * h);
      G[q] = v;
    }
    return v;
  };
  const cell = new Int32Array(nx * ny * nz).fill(-1),
    cat = (i, j, k) => i + nx * (j + ny * k),
    P = [],
    live = [];
  for (let bk = 0; bk < nz; bk += B)
    for (let bj = 0; bj < ny; bj += B)
      for (let bi = 0; bi < nx; bi += B) {
        if (
          Math.abs(
            f(lo[0] + (bi + B / 2) * h, lo[1] + (bj + B / 2) * h, lo[2] + (bk + B / 2) * h),
          ) > R
        )
          continue;
        for (let k = bk; k < Math.min(nz, bk + B); k++)
          for (let j = bj; j < Math.min(ny, bj + B); j++)
            for (let i = bi; i < Math.min(nx, bi + B); i++) {
              const v = [0, 1, 2, 3, 4, 5, 6, 7].map((c) =>
                  value(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2)),
                ),
                neg = v.filter((q) => q < 0).length;
              if (!neg || neg === 8) continue;
              let sx = 0,
                sy = 0,
                sz = 0,
                n = 0;
              for (let c = 0; c < 8; c++)
                for (const b of [1, 2, 4])
                  if (!(c & b)) {
                    const u = v[c],
                      w = v[c | b];
                    if (u < 0 !== w < 0) {
                      const t = u / (u - w);
                      sx += (c & 1) + (b === 1 ? t : 0);
                      sy += ((c >> 1) & 1) + (b === 2 ? t : 0);
                      sz += (c >> 2) + (b === 4 ? t : 0);
                      n++;
                    }
                  }
              let x = lo[0] + (i + sx / n) * h,
                y = lo[1] + (j + sy / n) * h,
                z = lo[2] + (k + sz / n) * h;
              const x0 = x,
                y0 = y,
                z0 = z;
              for (let it = 0; it < 4; it++) {
                const d = f(x, y, z),
                  [a, b, c, g] = slope(f, x, y, z, h * 0.08),
                  m = clamp(d / Math.max(g, 0.3), -h, h);
                x -= a * m;
                y -= b * m;
                z -= c * m;
              }
              if (Math.hypot(x - x0, y - y0, z - z0) > h * 1.2) {
                x = x0;
                y = y0;
                z = z0;
              }
              cell[cat(i, j, k)] = P.length / 3;
              P.push(x, y, z);
              live.push([i, j, k]);
            }
      }
  const I = [],
    C = (i, j, k) =>
      i < 0 || j < 0 || k < 0 || i >= nx || j >= ny || k >= nz ? -1 : cell[cat(i, j, k)];
  const quad = (a, b, c, d, flip) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    if (flip) [b, d] = [d, b];
    const L = (u, w) =>
      (P[3 * u] - P[3 * w]) ** 2 +
      (P[3 * u + 1] - P[3 * w + 1]) ** 2 +
      (P[3 * u + 2] - P[3 * w + 2]) ** 2;
    if (L(a, c) <= L(b, d)) I.push(a, b, c, a, c, d);
    else I.push(a, b, d, b, c, d);
  };
  for (const [i, j, k] of live) {
    const v = value(i, j, k) < 0;
    if (j && k && v !== value(i + 1, j, k) < 0)
      quad(C(i, j - 1, k - 1), C(i, j, k - 1), C(i, j, k), C(i, j - 1, k), !v);
    if (i && k && v !== value(i, j + 1, k) < 0)
      quad(C(i - 1, j, k - 1), C(i - 1, j, k), C(i, j, k), C(i, j, k - 1), !v);
    if (i && j && v !== value(i, j, k + 1) < 0)
      quad(C(i - 1, j - 1, k), C(i, j - 1, k), C(i, j, k), C(i - 1, j, k), !v);
  }
  return { P, I };
}
/** Keeps the part of a surface where g is negative, with a clean edge. */
export function cut(m, g) {
  const n = m.P.length / 3,
    V = Array.from({ length: n }, (_, i) => g(m.P[3 * i], m.P[3 * i + 1], m.P[3 * i + 2])),
    P = [],
    I = [],
    map = new Map(),
    edge = new Map();
  const keep = (i) => {
    if (!map.has(i)) {
      map.set(i, P.length / 3);
      P.push(m.P[3 * i], m.P[3 * i + 1], m.P[3 * i + 2]);
    }
    return map.get(i);
  };
  const mid = (a, b) => {
    const key = a < b ? a * 4194304 + b : b * 4194304 + a;
    if (edge.has(key)) return edge.get(key);
    let lo = V[a] < 0 ? a : b,
      hi = V[a] < 0 ? b : a,
      t0 = 0,
      t1 = 1;
    const q = (t, k) => mix(m.P[3 * lo + k], m.P[3 * hi + k], t);
    for (let s = 0; s < 14; s++) {
      const t = (t0 + t1) / 2;
      if (g(q(t, 0), q(t, 1), q(t, 2)) < 0) t0 = t;
      else t1 = t;
    }
    const id = P.length / 3;
    P.push(q(t0, 0), q(t0, 1), q(t0, 2));
    edge.set(key, id);
    return id;
  };
  for (let t = 0; t < m.I.length; t += 3) {
    const c = [m.I[t], m.I[t + 1], m.I[t + 2]],
      inside = c.map((i) => V[i] < 0),
      k = inside.filter(Boolean).length;
    if (!k) continue;
    if (k === 3) {
      I.push(...c.map(keep));
      continue;
    }
    const r = k === 1 ? inside.indexOf(true) : inside.indexOf(false),
      a = c[r],
      b = c[(r + 1) % 3],
      d = c[(r + 2) % 3];
    if (k === 1) I.push(keep(a), mid(a, b), mid(a, d));
    else {
      const e = mid(a, b),
        h = mid(a, d),
        B = keep(b),
        D = keep(d);
      I.push(e, B, D, e, D, h);
    }
  }
  return { P, I };
}
/** Fewer triangles where the surface is even. */
export function lighter(m, simplifier, normals, error, share = 0) {
  const pos = Float32Array.from(m.P),
    idx = Uint32Array.from(m.I),
    [ids] = simplifier.simplifyWithAttributes(
      idx,
      pos,
      3,
      normals,
      3,
      [0.35, 0.35, 0.35],
      null,
      Math.floor((idx.length * share) / 3) * 3,
      error,
      ['LockBorder', 'ErrorAbsolute'],
    ),
    map = new Map(),
    P = [],
    I = [];
  for (const i of ids) {
    if (!map.has(i)) {
      map.set(i, P.length / 3);
      P.push(pos[3 * i], pos[3 * i + 1], pos[3 * i + 2]);
    }
    I.push(map.get(i));
  }
  return { P, I };
}
/** How open each point is to the sky and the surroundings, from 0 to 1. */
export function openness(f, x, y, z, n, reach = 0.5) {
  let sum = 0,
    all = 0;
  const [nx, ny, nz] = n,
    t = Math.abs(nz) < 0.9 ? [0, 0, 1] : [1, 0, 0];
  let ux = ny * t[2] - nz * t[1],
    uy = nz * t[0] - nx * t[2],
    uz = nx * t[1] - ny * t[0];
  const l = Math.hypot(ux, uy, uz);
  ux /= l;
  uy /= l;
  uz /= l;
  const vx = ny * uz - nz * uy,
    vy = nz * ux - nx * uz,
    vz = nx * uy - ny * ux;
  for (const [el, m] of [
    [0, 1],
    [0.7, 6],
    [1.2, 7],
  ])
    for (let i = 0; i < m; i++) {
      const a = (2 * Math.PI * i) / m + el,
        c = Math.cos(el),
        s = Math.sin(el),
        dx = nx * c + (ux * Math.cos(a) + vx * Math.sin(a)) * s,
        dy = ny * c + (uy * Math.cos(a) + vy * Math.sin(a)) * s,
        dz = nz * c + (uz * Math.cos(a) + vz * Math.sin(a)) * s,
        w = Math.max(c, 0.25);
      let d = 0.012,
        free = 1;
      for (let k = 0; k < 9 && d < reach; k++) {
        const q = f(x + dx * d, y + dy * d, z + dz * d);
        free = Math.min(free, clamp((q / d) * 2.2 + 0.05, 0, 1));
        if (free < 0.02) break;
        d += Math.max(q * 0.8, 0.012);
      }
      sum += free * w;
      all += w;
    }
  return sum / all;
}
