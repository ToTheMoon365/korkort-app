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
/** How far a point is from the line between two others. */
const beside = ([ax, ay], [bx, by], x, y) => {
  const ux = bx - ax,
    uy = by - ay,
    t = clamp(((x - ax) * ux + (y - ay) * uy) / (ux * ux + uy * uy || 1), 0, 1);
  return Math.hypot(x - ax - ux * t, y - ay - uy * t);
};

/** The ground that a line with a width covers, one shape for each stretch of it. */
const strips = ({ line, width }) =>
  line.slice(1).map((q, i) => {
    const p = line[i],
      half = width / 2;
    return {
      box: [
        Math.min(p[0], q[0]) - half,
        Math.min(p[1], q[1]) - half,
        Math.max(p[0], q[0]) + half,
        Math.max(p[1], q[1]) + half,
      ],
      d: (x, y) => beside(p, q, x, y) - half,
    };
  });
/** How far it is to the nearest of many shapes, and `room` when none is that near. The shapes lie in squares, so that only a few are measured. */
const nearest = (shapes, room, size = 8) => {
  const squares = new Map(),
    of = (v) => Math.floor(v / size);
  for (const s of shapes)
    for (let i = of(s.box[0] - room); i <= of(s.box[2] + room); i++)
      for (let j = of(s.box[1] - room); j <= of(s.box[3] + room); j++) {
        const key = i * 1000 + j;
        if (!squares.has(key)) squares.set(key, []);
        squares.get(key).push(s);
      }
  return (x, y) => {
    let d = room;
    for (const s of squares.get(of(x) * 1000 + of(y)) || []) d = Math.min(d, s.d(x, y));
    return d;
  };
};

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
  /**
   * How far along the way the point is, how far from it, and how far to its left, which is below zero to
   * its right. The way goes straight on before the start and after the end.
   */
  near(x, y) {
    const n = this.p.length;
    let best = 1e9,
      k = 0;
    const look = (from, to, by) => {
      for (let i = from; i < to; i += by) {
        const d = (this.p[i][0] - x) ** 2 + (this.p[i][1] - y) ** 2;
        if (d < best) {
          best = d;
          k = i;
        }
      }
    };
    // The nearest of every eighth point, and then of those round it.
    look(0, n, 8);
    look(Math.max(0, k - 7), Math.min(n, k + 8), 1);
    const beside = (i) => {
      const c = Math.cos(this.a[i]),
        v = Math.sin(this.a[i]),
        dx = x - this.p[i][0],
        dy = y - this.p[i][1];
      return [dx * c + dy * v, dy * c - dx * v];
    };
    let d = Math.sqrt(best),
      at = k * this.step,
      side = beside(k)[1];
    for (const e of [0, n - 1]) {
      const [on, off] = beside(e);
      if ((e ? on > 0 : on < 0) && Math.abs(off) < d) {
        d = Math.abs(off);
        at = e * this.step + on;
        side = off;
      }
    }
    return { s: at, d, side };
  }
}
/**
 * One of the roads that meet in a roundabout, from the middle and outwards: straight at an angle, or
 * along a line of points from map data. A point on it is d metres out and v metres to the left of
 * that way, which is the side of those who drive in.
 */
class Arm {
  constructor({ name, angle = SIDE[name], line, ...rest }) {
    Object.assign(this, rest, { name });
    this.a = line ? Math.atan2(line[0][1], line[0][0]) : angle * RAD;
    this.u = [Math.cos(this.a), Math.sin(this.a)];
    this.t = [-this.u[1], this.u[0]];
    this.way = line && new Way([[0, 0], ...line], 1.5);
  }
  P(d, v) {
    if (!this.way) return [this.u[0] * d + this.t[0] * v, this.u[1] * d + this.t[1] * v];
    const q = this.way.at(d);
    return [q.x - Math.sin(q.a) * v, q.y + Math.cos(q.a) * v];
  }
  /** Which way the road goes there, outwards. */
  angleAt(d) {
    return this.way ? this.way.at(d).a : this.a;
  }
  /** How far out a point is, and how far to the side. */
  local(x, y) {
    if (!this.way) return [x * this.u[0] + y * this.u[1], x * this.t[0] + y * this.t[1]];
    const { p, a, step } = this.way,
      n = p.length;
    let best = 1e9,
      k = 0;
    const look = (from, to, by) => {
      for (let i = from; i < to; i += by) {
        const d = (p[i][0] - x) ** 2 + (p[i][1] - y) ** 2;
        if (d < best) {
          best = d;
          k = i;
        }
      }
    };
    // The nearest of every eighth point, and then of those round it.
    look(0, n, 8);
    look(Math.max(0, k - 7), Math.min(n, k + 8), 1);
    const c = Math.cos(a[k]),
      s = Math.sin(a[k]),
      X = x - p[k][0],
      Y = y - p[k][1];
    return [k * step + X * c + Y * s, Y * c - X * s];
  }
}
const zebra = (paint, arm, d0, d1, v0, v1) => {
  const n = Math.round((v1 - v0) / 1.0),
    w = (v1 - v0) / n;
  for (let i = 0; i < n; i++) {
    const v = v0 + (i + 0.5) * w;
    paint.push(bar(...arm.P(d0, v), ...arm.P(d1, v), 0.5));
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
const arrow = (paint, arm, d, v, kinds) => {
  const P = (a, b) => arm.P(d - a, v + b),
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

/**
 * Four roads that meet, with a sign on those that have one: a road that gives way or stops has its line
 * too. `turned` says how many quarters the gardens and houses round it are turned, so that the same
 * crossing looks like another one.
 */
export function crossing({ half = 3.3, turn = 6.5, lane = 1.65, signs = {}, turned = 0 } = {}) {
  const line = half + 1.9,
    road = (x, y) => {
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
  /** A point on one of the roads: d metres out, and v metres to the side of those who drive in. */
  const P = (name, d, v) => {
    const c = Math.cos(SIDE[name] * RAD),
      n = Math.sin(SIDE[name] * RAD);
    return [c * d - n * v, n * d + c * v];
  };
  for (const [name, sign] of Object.entries(signs)) {
    if (sign === 'b1-1')
      teeth(paint, (v, out = 0) => P(name, line - 0.9 + out, v), 0.1, half - 0.1);
    if (sign === 'b2-1')
      paint.push(bar(...P(name, line - 0.5, 0.1), ...P(name, line - 0.5, half - 0.1), 0.4));
  }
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
    line,
    signs,
    turned,
    /** Where the sign of a road stands, and which way it faces. */
    post: (name) => ({ at: P(name, half + 4.9, half + 1.25), turn: SIDE[name] * RAD + Math.PI }),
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
    // Its lamps are out, so in the dark one sees only as far as the headlights reach.
    unlit: true,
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

/**
 * A roundabout with one or two lanes, and with a crossing for people who walk at each arm. An arm is
 * a side of the world, or an object with its line, lanes, island and crossing from map data. `paths`
 * are walks and cycle tracks from the map, and take the place of the walk that follows the road.
 * `yards` are ways of asphalt beside the roads, and `parking` the spaces for parked cars.
 */
export function roundabout({
  lanes = 1,
  island = lanes > 1 ? 9.2 : 7,
  apron = 1.5,
  width = lanes > 1 ? 4.0 : 5.2,
  arms = ['S', 'E', 'N', 'W'],
  split = 2.4,
  lane = 3.4,
  wide = {},
  paths = null,
  yards = [],
  parking = [],
  mid = [0, -3.4],
  ...rest
} = {}) {
  const inner = island + apron,
    outer = inner + width * lanes,
    paint = [],
    A = arms.map((q) => {
      const o = typeof q === 'string' ? { name: q } : q,
        arm = new Arm({ split, lane, tail: 15, n: wide[o.name] ?? lanes, ...o });
      arm.zebraAt = o.zebra
        ? [Math.max(o.zebra - 1.5, outer + 2.4), Math.max(o.zebra + 1.5, outer + 5.4)]
        : [outer + 5.2, outer + 8.2];
      return arm;
    });
  /** Half the island between the two ways of an arm, where it is still that wide. */
  const gapAt = (arm, d) => (arm.split / 2) * ss(outer + arm.tail + 13, outer + arm.tail - 1, d),
    hw = (arm, d) => gapAt(arm, d) + arm.n * arm.lane + 0.15;
  const splitter = (arm, d, v) => {
    if (!arm.split) return 9;
    const e = outer + 0.9,
      half = mix(arm.split / 2 - 0.1, 0.42, clamp((d - e) / (arm.tail - 1), 0, 1)),
      body = smax(smax(Math.abs(v) - half, e - d, 0.8), d - outer - arm.tail, 0.7);
    return smax(body, -Math.max(arm.zebraAt[0] - 0.1 - d, d - arm.zebraAt[1] - 0.1), 0.25);
  };
  /** How far it is to the asphalt beside the roads. */
  const yard = nearest([...yards.flatMap(strips), ...parking.map(wedge)], 7);
  for (const space of parking)
    space.forEach((p, i) => {
      const q = space[(i + 1) % space.length];
      if (Math.hypot(q[0] - p[0], q[1] - p[1]) > 3.6) paint.push(bar(...p, ...q, 0.1));
    });
  const road = (x, y) => {
    const r = Math.hypot(x, y);
    let d = r - outer,
      isl = 9;
    for (const arm of A) {
      const [s, v] = arm.local(x, y);
      if (s > -2) {
        d = smin(d, Math.max(Math.abs(v) - hw(arm, s), 2 - s), 7.5);
        if (s > outer - 1 && s < outer + arm.tail + 2) isl = Math.min(isl, splitter(arm, s, v));
      }
    }
    if (yards.length || parking.length) d = smin(d, yard(x, y), 2);
    return Math.max(d, inner - r, -isl);
  };
  for (const arm of A) {
    const { n } = arm,
      side = arm.split / 2,
      at = (v, out = 0) =>
        arm.P(Math.sqrt(Math.max((outer + 0.35) ** 2 - v * v, 1)) + out + 0.18, v),
      P = (d, v) => arm.P(d, v),
      gap = (d) => gapAt(arm, d);
    teeth(paint, at, side + 0.15, side + n * arm.lane - 0.05);
    zebra(paint, arm, ...arm.zebraAt, side + 0.1, side + n * arm.lane + 0.05);
    zebra(paint, arm, ...arm.zebraAt, -side - n * arm.lane - 0.05, -side - 0.1);
    const lines = arm.split ? outer + arm.tail + 0.6 : arm.zebraAt[1] + 1;
    for (let d = lines; d < 58; d += 4) {
      const g = gap(d);
      if (g > 0.35) {
        paint.push(
          bar(...P(d, g), ...P(d + 4, gap(d + 4)), 0.12),
          bar(...P(d, -g), ...P(d + 4, -gap(d + 4)), 0.12),
        );
      } else paint.push(bar(...P(d, 0), ...P(d + 1, 0), 0.12));
    }
    if (n > 1)
      for (const s of [1, -1])
        for (let d = arm.zebraAt[1] + 1; d < 58; d += s > 0 && d < outer + arm.tail ? 1.8 : 4) {
          const v = gap(d) + arm.lane;
          paint.push(
            bar(
              ...P(d, s * v),
              ...P(d + (s > 0 && d < outer + arm.tail ? 1.8 : 1), s * (gap(d + 1) + arm.lane)),
              0.12,
            ),
          );
        }
    if (n > 1)
      for (const [k, kinds] of [
        [0, ['straight', 'left']],
        [1, ['straight', 'right']],
      ]) {
        const d = arm.zebraAt[1] + 7.2;
        arrow(paint, arm, d, gap(d) + (k + 0.5) * arm.lane, kinds);
      }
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
        const [s, v] = arm.local(x, y);
        if (s > outer - 2)
          for (let k = 0; k < arm.n; k++)
            for (const e of [-0.78, 0.78])
              m = Math.max(
                m,
                near(Math.abs(v), gapAt(arm, s) + arm.lane * (k + 0.5) + e, 0.3) *
                  ss(outer - 1.5, outer + 1.5, s),
              );
      }
      return m;
    };
  // The walk is a slope of a metre with 0.5 at its edge, so that the edge is sharp in any map.
  const lined = paths && nearest(paths.flatMap(strips), 1);
  const walk = (x, y, d) => {
    const r = Math.hypot(x, y);
    if (r < inner + 0.5) return r - island + 0.5;
    let w = lined ? 0 : Math.min(d - 1.6, 4.3 - d) + 0.5;
    for (const arm of A) {
      const [s, side] = arm.local(x, y),
        v = Math.abs(side);
      if (s > outer - 1 && s < outer + arm.tail + 2 && v < arm.split / 2 + 0.6) return 1;
      if (v < hw(arm, s) + (lined ? 5 : 3))
        w = Math.max(w, Math.min(s - arm.zebraAt[0], arm.zebraAt[1] - s) + 0.6);
    }
    if (lined) w = Math.max(w, 0.5 - lined(x, y));
    return w;
  };
  const arm = (name) => A.find((q) => q.name === name),
    TURN = 2 * Math.PI,
    d0 = outer + 1.8,
    /** The lane of the ring as a circle: where one is at an angle, and which way it goes there. */
    circle = (ring) => {
      const r = ringAt(lanes > 1 ? ring : 0);
      return {
        r,
        // How far before and after the middle of an arm one leaves the ring and comes into it.
        e: (lanes > 1 ? 10.5 : 9.2) / r,
        C: (a) => [Math.cos(a) * r, Math.sin(a) * r],
        T: (a) => [-Math.sin(a), Math.cos(a)],
      };
    },
    /** Round from one angle to another, and out at an arm in one of its lanes. */
    onwards = (pts, a0, a1, g, out, { C, T }) => {
      const Q = (d) => g.P(d, -gapAt(g, d) - g.lane * (out + 0.5)),
        outwards = g.angleAt(d0),
        n = Math.max(1, Math.round((a1 - a0) / 0.05));
      for (let i = 1; i < n; i++) pts.push(C(a0 + ((a1 - a0) * i) / n));
      pts.push(...hermite(C(a1), T(a1), Q(d0), [Math.cos(outwards), Math.sin(outwards)]));
      for (let d = d0 + 1; d < 70; d += 1) pts.push(Q(d));
      const w = new Way(pts);
      w.zebraOut = w.near(...Q(g.zebraAt[0] - 0.6)).s;
      w.leave = w.near(...C(a1)).s;
      w.to = g.name;
      return w;
    };
  /** The way through the roundabout: in from one arm, round against the clock and out at another. */
  const way = (from, to, o = {}) => {
    const f = arm(from),
      g = arm(to),
      kin = o.lane ?? 0,
      kring = o.ring ?? kin,
      ring = circle(kring),
      { e, C, T } = ring,
      P = (d) => f.P(d, gapAt(f, d) + f.lane * (kin + 0.5));
    let a0 = f.a + e,
      a1 = g.a - e;
    while (a1 < a0 - 0.35) a1 += TURN;
    if (a1 < a0) a1 = a0 = (a0 + a1) / 2;
    const inwards = f.angleAt(d0) + Math.PI,
      pts = [];
    for (let d = 70; d > d0 + 0.5; d -= 1) pts.push(P(d));
    pts.push(...hermite(P(d0), [Math.cos(inwards), Math.sin(inwards)], C(a0), T(a0)));
    const w = onwards(pts, a0, a1, g, o.out ?? kring, ring);
    w.yieldAt = w.near(...P(outer + 1.0)).s;
    w.zebraIn = w.near(...P(f.zebraAt[1] + 0.9)).s;
    w.enter = w.near(...C(a0)).s;
    return w;
  };
  /**
   * The way of someone who is in the ring already, from a little behind them: on round in a lane of it,
   * and out at an arm. They have the line and the crossing where they came in behind them.
   */
  const round = (to, { at, ring: k = 0, out = k }) => {
    const ring = circle(k),
      back = at - 8 / ring.r,
      w = onwards([ring.C(back)], back, at + ahead(to, at, k), arm(to), out, ring);
    return Object.assign(w, { yieldAt: -99, zebraIn: -99, enter: 0 });
  };
  /** How far round it is from an angle to where one leaves the ring for an arm, from 0 to a whole turn. */
  const ahead = (to, at, ring = 0) => (((arm(to).a - circle(ring).e - at) % TURN) + TURN) % TURN;
  /** The exits in the order that they come for someone who drives in from an arm, which is the last of them. */
  const exits = (from) => {
    const me = arm(from).a,
      far = (q) => (((q.a - me - 1e-6) % TURN) + TURN) % TURN;
    return [...A].sort((p, q) => far(p) - far(q)).map((q) => q.name);
  };
  /** Where those come from who pass in front of an arm: the lane that leads in on the next road to its left. */
  const comes = (name) => {
    const me = arm(name),
      before = (q) => ((((me.a - q.a) / (2 * Math.PI)) % 1) + 1) % 1,
      [next] = A.filter((q) => q !== me).sort((p, q) => before(p) - before(q)),
      d = outer + 7;
    return next.P(d, gapAt(next, d) + next.lane / 2);
  };
  /** Across an arm at the zebra: from the side of those who drive in, or from the other. */
  const across = (name, back = false) => {
    const q = arm(name),
      d = (q.zebraAt[0] + q.zebraAt[1]) / 2,
      w = hw(q, d) + 5.5;
    const line = new Way(back ? [q.P(d, -w), q.P(d, w)] : [q.P(d, w), q.P(d, -w)]);
    line.kerb = 5.5;
    line.over = 2 * w - 5.5;
    return line;
  };
  return {
    kind: 'roundabout',
    road,
    paint,
    track,
    walk,
    way,
    round,
    ahead,
    exits,
    across,
    comes,
    inner,
    outer,
    island,
    ringAt,
    lanes,
    arms: A,
    reach: outer,
    mid,
    hw,
    ...rest,
  };
}

/** A roundabout from map data, as tools/place.mjs writes it. The map gives the middle of the ring's lane. */
export const mapped = (place, { width = 5.6, apron = 1.4 } = {}) =>
  roundabout({
    island: place.radius - width / 2 - apron,
    apron,
    width,
    arms: place.arms,
    paths: place.paths,
    yards: place.yards,
    parking: place.parking,
    map: place,
  });
