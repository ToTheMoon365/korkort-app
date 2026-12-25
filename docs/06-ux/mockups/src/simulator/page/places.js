// The places: each one is worked out from a few numbers, as a real junction can be from map data.
import { bar, clamp, mix, ringDash, ss, wedge } from './flat.js';
const near = (u, c, w) => Math.exp(-(((u - c) / w) ** 2)),
  smin = (a, b, k) => {
    const h = Math.max(k - Math.abs(a - b), 0) / k;
    return Math.min(a, b) - h * h * k * 0.25;
  },
  smax = (a, b, k) => -smin(-a, -b, k),
  RAD = Math.PI / 180;
export const SIDE = { S: -90, E: 0, N: 90, W: 180 };

// ---------------------------------------------------------------- the way of someone who drives, cycles or walks
/** A curve from a point with its direction to another. */
const hermite = (p, a, q, b, n = 24) => {
  const L = Math.hypot(q[0] - p[0], q[1] - p[1]) * 1.12,
    out = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      t2 = t * t,
      t3 = t2 * t;
    out.push(
      [0, 1].map(
        (k) =>
          (2 * t3 - 3 * t2 + 1) * p[k] +
          (t3 - 2 * t2 + t) * a[k] * L +
          (3 * t2 - 2 * t3) * q[k] +
          (t3 - t2) * b[k] * L,
      ),
    );
  }
  return out;
};
/** A line of points by its length: where one is, which way it goes and how much it bends. */
export class Way {
  constructor(points, step = 0.25) {
    const src = points.filter(
        (p, i) => !i || Math.hypot(p[0] - points[i - 1][0], p[1] - points[i - 1][1]) > 1e-6,
      ),
      L = [0];
    for (let i = 1; i < src.length; i++)
      L.push(L[i - 1] + Math.hypot(src[i][0] - src[i - 1][0], src[i][1] - src[i - 1][1]));
    const n = Math.max(2, Math.round(L[L.length - 1] / step));
    this.length = L[L.length - 1];
    this.step = this.length / n;
    let j = 0,
      p = [];
    for (let i = 0; i <= n; i++) {
      const s = i * this.step;
      while (j < src.length - 2 && L[j + 1] < s) j++;
      const t = clamp((s - L[j]) / (L[j + 1] - L[j]), 0, 1);
      p.push([mix(src[j][0], src[j + 1][0], t), mix(src[j][1], src[j + 1][1], t)]);
    }
    for (let k = 0; k < 14; k++)
      p = p.map((q, i) =>
        i && i < n ? [0, 1].map((e) => q[e] * 0.5 + (p[i - 1][e] + p[i + 1][e]) * 0.25) : q,
      );
    this.p = p;
    this.a = p.map((q, i) => {
      const u = p[Math.max(0, i - 1)],
        v = p[Math.min(n, i + 1)];
      return Math.atan2(v[1] - u[1], v[0] - u[0]);
    });
    for (let i = 1; i <= n; i++)
      while (this.a[i] - this.a[i - 1] > Math.PI) this.a[i] -= 2 * Math.PI;
    for (let i = 1; i <= n; i++)
      while (this.a[i] - this.a[i - 1] < -Math.PI) this.a[i] += 2 * Math.PI;
    this.k = this.a.map(
      (q, i) =>
        (this.a[Math.min(n, i + 3)] - this.a[Math.max(0, i - 3)]) /
        ((Math.min(n, i + 3) - Math.max(0, i - 3)) * this.step),
    );
  }
  /** The place after s metres. Before the start and after the end it goes straight on. */
  at(s) {
    const n = this.p.length - 1,
      u = s / this.step,
      i = clamp(Math.floor(u), 0, n - 1),
      t = u - i,
      a = this.p[i],
      b = this.p[i + 1];
    if (t < 0 || t > 1) {
      const e = t < 0 ? 0 : n,
        w = this.a[e],
        d = s - e * this.step;
      return { x: this.p[e][0] + Math.cos(w) * d, y: this.p[e][1] + Math.sin(w) * d, a: w, k: 0 };
    }
    return {
      x: mix(a[0], b[0], t),
      y: mix(a[1], b[1], t),
      a: mix(this.a[i], this.a[i + 1], t),
      k: mix(this.k[i], this.k[i + 1], t),
    };
  }
  /** How far along the way the point is, and how far beside it. */
  near(x, y) {
    let best = 1e9,
      k = 0;
    for (let i = 0; i < this.p.length; i++) {
      const d = (this.p[i][0] - x) ** 2 + (this.p[i][1] - y) ** 2;
      if (d < best) {
        best = d;
        k = i;
      }
    }
    return { s: k * this.step, d: Math.sqrt(best) };
  }
}
const zebra = (paint, u, t, d0, d1, v0, v1) => {
  const n = Math.round((v1 - v0) / 1.0),
    w = (v1 - v0) / n;
  for (let i = 0; i < n; i++) {
    const v = v0 + (i + 0.5) * w;
    paint.push(
      bar(
        u[0] * d0 + t[0] * v,
        u[1] * d0 + t[1] * v,
        u[0] * d1 + t[0] * v,
        u[1] * d1 + t[1] * v,
        0.5,
      ),
    );
  }
};
const teeth = (paint, at, v0, v1) => {
  const n = Math.round((v1 - v0) / 0.62),
    w = (v1 - v0) / n;
  for (let i = 0; i < n; i++) {
    const a = at(v0 + (i + 0.14) * w),
      b = at(v0 + (i + 0.86) * w),
      m = at(v0 + (i + 0.5) * w, 0.62);
    paint.push(wedge([a, b, m]));
  }
};
const arrow = (paint, u, t, d, v, kinds) => {
  const P = (a, b) => [u[0] * (d - a) + t[0] * (v + b), u[1] * (d - a) + t[1] * (v + b)],
    line = (a, b, c, e, w) => paint.push(bar(...P(a, b), ...P(c, e), w));
  line(0, 0, 2.4, 0, 0.15);
  if (kinds.includes('straight')) {
    line(2.3, 0, 3.7, 0, 0.15);
    paint.push(wedge([P(3.6, -0.3), P(3.6, 0.3), P(4.7, 0)]));
  }
  for (const [k, s] of [
    ['left', -1],
    ['right', 1],
  ])
    if (kinds.includes(k)) {
      line(1.6, 0, 2.5, s * 0.55, 0.15);
      paint.push(wedge([P(2.05, s * 0.72), P(2.95, s * 0.36), P(2.98, s * 1.18)]));
    }
};

/** Four roads that meet, without signs. */
export function crossing({ half = 3.3, turn = 6.5, lane = 1.65 } = {}) {
  const road = (x, y) => {
      const p = Math.abs(x) - half,
        q = Math.abs(y) - half;
      return p < turn && q < turn ? turn - Math.hypot(p - turn, q - turn) : Math.min(p, q);
    },
    paint = [];
  for (let s = half + turn + 0.6; s < 58; s += 4)
    for (const [a, b] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ])
      paint.push(bar(a * s, b * s, a * (s + 1), b * (s + 1), 0.12));
  const rut = (u) =>
      Math.max(...[-lane, lane].flatMap((c) => [near(u, c - 0.78, 0.3), near(u, c + 0.78, 0.3)])),
    track = (x, y) =>
      Math.max(
        rut(x) * ss(half + 0.6, half - 0.4, Math.abs(x)),
        rut(y) * ss(half + 0.6, half - 0.4, Math.abs(y)),
      ),
    walk = (x, y, d) => 2.55 - d;
  const way = (from, to) => {
    const f = SIDE[from] * RAD,
      g = SIDE[to] * RAD,
      u = [Math.cos(f), Math.sin(f)],
      v = [Math.cos(g), Math.sin(g)],
      r1 = [-u[1], u[0]],
      r2 = [v[1], -v[0]],
      P = (d) => [u[0] * d + r1[0] * lane, u[1] * d + r1[1] * lane],
      Q = (d) => [v[0] * d + r2[0] * lane, v[1] * d + r2[1] * lane],
      turnBy = Math.round((((g - f) / RAD + 540) % 360) - 180);
    if (Math.abs(turnBy) === 180) return new Way([P(70), Q(70)]);
    const right = turnBy === 90,
      d = right ? half + turn : 5.6,
      c = hermite(P(d), [-u[0], -u[1]], Q(d), v, 30);
    return new Way([P(70), ...c, Q(70)]);
  };
  return {
    kind: 'crossing',
    road,
    paint,
    track,
    walk,
    way,
    half,
    lane,
    line: half + 1.9,
    reach: 11.5,
    mid: [0, 0],
    arms: ['S', 'E', 'N', 'W'],
  };
}

/** A street with a bay for parked cars on the right. */
export function street({ half = 3.3, lane = 1.65, bay = 2.15, from = -17, to = 13 } = {}) {
  const wide = (y) => half + bay * ss(from - 2.6, from, y) * ss(to + 2.6, to, y),
    road = (x, y) => Math.max(-x - half, x - wide(y)),
    paint = [];
  for (let y = -58; y < 58; y += 4) paint.push(bar(0, y, 0, y + 1, 0.12));
  for (let y = from; y < to; y += 1.5) paint.push(bar(half, y, half, y + 0.75, 0.1));
  for (let y = from; y <= to + 0.1; y += 6) paint.push(bar(half, y, half + bay, y, 0.1));
  const track = (x, y) =>
      Math.max(...[-lane, lane].flatMap((c) => [near(x, c - 0.78, 0.3), near(x, c + 0.78, 0.3)])),
    walk = (x, y, d) => (x > 0 ? Math.min(half + bay + 2.35 - x, 9) + 0.5 : 2.55 - d);
  const way = (a, b, o = {}) => {
    const x = a === 'S' ? lane : -lane,
      s = a === 'S' ? 1 : -1;
    return new Way([
      [x, -70 * s],
      [x, 70 * s],
    ]);
  };
  return {
    kind: 'street',
    road,
    paint,
    track,
    walk,
    way,
    half,
    lane,
    bay,
    from,
    to,
    reach: 12,
    mid: [1.5, -9],
    arms: ['S', 'N'],
  };
}

/** A roundabout with one or two lanes, and with a crossing for people who walk at each arm. */
export function roundabout({
  lanes = 1,
  island = lanes > 1 ? 9.2 : 7,
  apron = 1.5,
  width = lanes > 1 ? 4.0 : 5.2,
  arms = ['S', 'E', 'N', 'W'],
  split = 2.4,
  lane = 3.4,
  wide = {},
} = {}) {
  const inner = island + apron,
    outer = inner + width * lanes,
    tail = 15,
    zebraAt = [outer + 5.2, outer + 8.2],
    paint = [],
    A = arms.map((name) => {
      const a = SIDE[name] * RAD,
        n = wide[name] ?? lanes;
      return { name, a, u: [Math.cos(a), Math.sin(a)], t: [-Math.sin(a), Math.cos(a)], n };
    });
  const gapAt = (d) => (split / 2) * ss(outer + tail + 13, outer + tail - 1, d),
    hw = (arm, d) => gapAt(d) + arm.n * lane + 0.15;
  const splitter = (d, v) => {
    const e = outer + 0.9,
      half = mix(split / 2 - 0.1, 0.42, clamp((d - e) / (tail - 1), 0, 1)),
      body = smax(smax(Math.abs(v) - half, e - d, 0.8), d - outer - tail, 0.7);
    return smax(body, -Math.max(zebraAt[0] - 0.1 - d, d - zebraAt[1] - 0.1), 0.25);
  };
  const road = (x, y) => {
    const r = Math.hypot(x, y);
    let d = r - outer,
      isl = 9;
    for (const arm of A) {
      const s = x * arm.u[0] + y * arm.u[1],
        v = x * arm.t[0] + y * arm.t[1];
      if (s > -2) {
        d = smin(d, Math.max(Math.abs(v) - hw(arm, s), 2 - s), 7.5);
        if (s > outer - 1 && s < outer + tail + 2) isl = Math.min(isl, splitter(s, v));
      }
    }
    return Math.max(d, inner - r, -isl);
  };
  for (const arm of A) {
    const { u, t, n } = arm,
      at = (v, out = 0) => {
        const q = Math.sqrt(Math.max((outer + 0.35) ** 2 - v * v, 1)) + out + 0.18;
        return [u[0] * q + t[0] * v, u[1] * q + t[1] * v];
      };
    teeth(paint, at, split / 2 + 0.15, split / 2 + n * lane - 0.05);
    zebra(paint, u, t, zebraAt[0], zebraAt[1], split / 2 + 0.1, split / 2 + n * lane + 0.05);
    zebra(paint, u, t, zebraAt[0], zebraAt[1], -split / 2 - n * lane - 0.05, -split / 2 - 0.1);
    const P = (d, v) => [u[0] * d + t[0] * v, u[1] * d + t[1] * v];
    for (let d = outer + tail + 0.6; d < 58; d += 4) {
      const g = gapAt(d);
      if (g > 0.35) {
        paint.push(
          bar(...P(d, g), ...P(d + 4, gapAt(d + 4)), 0.12),
          bar(...P(d, -g), ...P(d + 4, -gapAt(d + 4)), 0.12),
        );
      } else paint.push(bar(...P(d, 0), ...P(d + 1, 0), 0.12));
    }
    if (n > 1)
      for (const s of [1, -1])
        for (let d = zebraAt[1] + 1; d < 58; d += s > 0 && d < outer + tail ? 1.8 : 4) {
          const v = gapAt(d) + lane;
          paint.push(
            bar(
              ...P(d, s * v),
              ...P(d + (s > 0 && d < outer + tail ? 1.8 : 1), s * (gapAt(d + 1) + lane)),
              0.12,
            ),
          );
        }
    if (n > 1)
      for (const [k, kinds] of [
        [0, ['straight', 'left']],
        [1, ['straight', 'right']],
      ])
        for (const d of [zebraAt[1] + 7.2])
          arrow(paint, u, t, d, gapAt(d) + (k + 0.5) * lane, kinds);
  }
  if (lanes > 1) {
    const r = inner + width,
      n = Math.round((2 * Math.PI * r) / 4);
    for (let i = 0; i < n; i++)
      paint.push(
        ringDash(0, 0, r, 0.12, (2 * Math.PI * (i + 0.12)) / n, (2 * Math.PI * (i + 0.5)) / n),
      );
  }
  paint.push(
    ...[...Array(72)].map((_, i) =>
      ringDash(0, 0, inner + 0.22, 0.1, (Math.PI * i) / 36, (Math.PI * (i + 1.02)) / 36),
    ),
  );
  const ringAt = (k) => inner + width * (k + 0.5) - (lanes > 1 ? 0 : 0.15),
    track = (x, y) => {
      const r = Math.hypot(x, y);
      let m = 0;
      for (let k = 0; k < lanes; k++)
        for (const e of [-0.78, 0.78])
          m = Math.max(m, near(r, ringAt(k) + e, 0.32) * ss(outer + 0.4, outer - 0.4, r));
      for (const arm of A) {
        const s = x * arm.u[0] + y * arm.u[1],
          v = Math.abs(x * arm.t[0] + y * arm.t[1]);
        if (s > outer - 2)
          for (let k = 0; k < arm.n; k++)
            for (const e of [-0.78, 0.78])
              m = Math.max(
                m,
                near(v, gapAt(s) + lane * (k + 0.5) + e, 0.3) * ss(outer - 1.5, outer + 1.5, s),
              );
      }
      return m;
    };
  // The walk is a slope of a metre with 0.5 at its edge, so that the edge is sharp in any map.
  const walk = (x, y, d) => {
    const r = Math.hypot(x, y);
    if (r < inner + 0.5) return r - island + 0.5;
    let w = Math.min(d - 1.6, 4.3 - d) + 0.5;
    for (const arm of A) {
      const s = x * arm.u[0] + y * arm.u[1],
        v = Math.abs(x * arm.t[0] + y * arm.t[1]);
      if (s > outer - 1 && s < outer + tail + 2 && v < split / 2 + 0.6) return 1;
      if (v < hw(arm, s) + 3) w = Math.max(w, Math.min(s - zebraAt[0], zebraAt[1] - s) + 0.6);
    }
    return w;
  };
  const arm = (name) => A.find((q) => q.name === name);
  /** The way through the roundabout: in from one arm, round against the clock and out at another. */
  const way = (from, to, o = {}) => {
    const f = arm(from),
      g = arm(to),
      kin = o.lane ?? 0,
      kring = o.ring ?? kin,
      kout = o.out ?? kring,
      r = lanes > 1 ? ringAt(lanes > 1 ? kring : 0) : ringAt(0),
      offIn = (d) => gapAt(d) + lane * (kin + 0.5),
      offOut = (d) => gapAt(d) + lane * (kout + 0.5),
      P = (d) => [f.u[0] * d + f.t[0] * offIn(d), f.u[1] * d + f.t[1] * offIn(d)],
      Q = (d) => [g.u[0] * d - g.t[0] * offOut(d), g.u[1] * d - g.t[1] * offOut(d)];
    const e = (lanes > 1 ? 10.5 : 9.2) / r;
    let a0 = f.a + e,
      a1 = g.a - e;
    while (a1 < a0 - 0.35) a1 += 2 * Math.PI;
    if (a1 < a0) a1 = a0 = (a0 + a1) / 2;
    const T = (a) => [-Math.sin(a), Math.cos(a)],
      C = (a) => [Math.cos(a) * r, Math.sin(a) * r],
      d0 = outer + 1.8,
      pts = [];
    for (let d = 70; d > d0 + 0.5; d -= 1) pts.push(P(d));
    pts.push(...hermite(P(d0), [-f.u[0], -f.u[1]], C(a0), T(a0)));
    const n = Math.max(1, Math.round((a1 - a0) / 0.05));
    for (let i = 1; i < n; i++) pts.push(C(a0 + ((a1 - a0) * i) / n));
    pts.push(...hermite(C(a1), T(a1), Q(d0), g.u));
    for (let d = d0 + 1; d < 70; d += 1) pts.push(Q(d));
    const w = new Way(pts);
    w.yieldAt = w.near(...P(outer + 1.0)).s;
    w.zebraIn = w.near(...P(zebraAt[1] + 0.9)).s;
    w.zebraOut = w.near(...Q(zebraAt[0] - 0.6)).s;
    w.leave = w.near(...C(a1)).s;
    w.enter = w.near(...C(a0)).s;
    return w;
  };
  /** Across an arm at the zebra: from the side of those who drive in, or from the other. */
  const across = (name, back = false) => {
    const q = arm(name),
      d = (zebraAt[0] + zebraAt[1]) / 2,
      w = hw(q, d) + 5.5,
      P = (v) => [q.u[0] * d + q.t[0] * v, q.u[1] * d + q.t[1] * v];
    const way = new Way(back ? [P(-w), P(w)] : [P(w), P(-w)]);
    way.kerb = 5.5;
    way.over = 2 * w - 5.5;
    return way;
  };
  return {
    kind: 'roundabout',
    road,
    paint,
    track,
    walk,
    way,
    across,
    inner,
    outer,
    island,
    zebraAt,
    split,
    lane,
    lanes,
    arms: A,
    reach: outer,
    mid: [0, -3.4],
    hw,
    gapAt,
    tail,
  };
}
