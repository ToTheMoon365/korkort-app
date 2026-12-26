// The traffic: who yields to whom, and how everyone moves. It draws nothing, so a test can run it.
import { clamp, ss } from './flat.js';
export const SIZE = {
  car: { front: 2.19, rear: 2.23, half: 0.95, axle: [1.33, -1.35] },
  taxi: { front: 2.19, rear: 2.23, half: 0.95, axle: [1.33, -1.35] },
  bus: { front: 5.95, rear: 5.95, half: 1.3, axle: [3.15, -2.75] },
  truck: { front: 4.32, rear: 4.32, half: 1.3, axle: [2.95, -2.35] },
  bike: { front: 0.95, rear: 0.95, half: 0.36, axle: [0.54, -0.54] },
  walk: { front: 0.3, rear: 0.3, half: 0.35, axle: [0.1, -0.1] },
  ball: { front: 0.12, rear: 0.12, half: 0.12, axle: [0.05, -0.05] },
};
const TEMPER = {
  car: [1.7, 2.4, 2.9],
  taxi: [1.7, 2.4, 2.9],
  bus: [1.0, 1.7, 1.7],
  truck: [0.9, 1.7, 1.7],
  bike: [0.9, 1.8, 2.2],
  walk: [1.4, 2.5, 9],
  ball: [1, 1, 9],
}; // how fast it gets away, how hard it brakes, and what it takes in a bend
const temper = (u) => u.temper || TEMPER[u.kind];

/** A point s metres on someone's way, also while they move over to it from a lane beside it. */
export function along(u, s) {
  const p = u.way.at(s),
    { d = 0, from, to } = u.over || {},
    t = d ? clamp((s - from) / (to - from), 0, 1) : 1;
  if (t === 1) return p;
  const k = d * (1 - t * t * (3 - 2 * t)),
    turn = Math.atan((-6 * d * t * (1 - t)) / (to - from));
  return { x: p.x - Math.sin(p.a) * k, y: p.y + Math.cos(p.a) * k, a: p.a + turn };
}
/** Where a road user stands when it has come s metres on its way: both axles on the line. */
export function poseOf(u, s = u.s) {
  const [f, r] = u.size.axle,
    a = along(u, s + f),
    b = along(u, s + r),
    h = Math.atan2(a.y - b.y, a.x - b.x),
    t = -r / (f - r);
  return {
    x: b.x + (a.x - b.x) * t,
    y: b.y + (a.y - b.y) * t,
    a: h,
    steer: Math.atan2(Math.sin(a.a - h), Math.cos(a.a - h)),
  };
}
/** The four corners of the ground it covers. */
export function cornersOf(u, s = u.s, m = 0) {
  const p = poseOf(u, s),
    c = Math.cos(p.a),
    n = Math.sin(p.a),
    { front: f, rear: r, half: w } = u.size;
  return [
    [f + m, w + m],
    [f + m, -w - m],
    [-r - m, -w - m],
    [-r - m, w + m],
  ].map(([a, b]) => [p.x + a * c - b * n, p.y + a * n + b * c]);
}
export function touch(P, Q) {
  for (const K of [P, Q])
    for (let i = 0; i < 4; i++) {
      const [ax, ay] = K[i],
        [bx, by] = K[(i + 1) % 4],
        nx = by - ay,
        ny = ax - bx;
      let p0 = 1e9,
        p1 = -1e9,
        q0 = 1e9,
        q1 = -1e9;
      for (const [x, y] of P) {
        const d = x * nx + y * ny;
        p0 = Math.min(p0, d);
        p1 = Math.max(p1, d);
      }
      for (const [x, y] of Q) {
        const d = x * nx + y * ny;
        q0 = Math.min(q0, d);
        q1 = Math.max(q1, d);
      }
      if (p1 < q0 || q1 < p0) return false;
    }
  return true;
}
/** The first stretch of a's way that b's way crosses or joins, soon after a gate: from and to on both, or null. */
export function meeting(a, b, from = 0, within = 18, most = 9) {
  let s0 = null,
    s1 = 0,
    o0 = 1e9,
    o1 = -1e9;
  const w = a.size.half + b.size.half + 0.25;
  for (let s = from; s < a.way.length && (s0 !== null || s < from + within); s += 0.5) {
    const p = a.way.at(s),
      n = b.way.near(p.x, p.y);
    if (n.d < w && n.s > 0.3 && n.s < b.way.length - 0.3) {
      if (s0 === null) s0 = s;
      if (s - s0 > most) break;
      s1 = s;
      o0 = Math.min(o0, n.s);
      o1 = Math.max(o1, n.s);
    } else if (s0 !== null && s - s1 > 3) break;
  }
  return s0 === null ? null : { s0, s1, o0, o1 };
}

export class Traffic {
  /** Each user: { id, kind, way, s, v, top, gates: [{ at, to: [ids], room }], start }. A gate is a line where one yields to others. */
  constructor(users) {
    this.t = 0;
    this.users = users.map((u) => ({
      acc: 0,
      blink: 0,
      blinks: [],
      gates: [],
      hold: null,
      start: 0,
      ...u,
      size: SIZE[u.kind],
      s0: u.s,
      v0: u.v,
    }));
    this.by = Object.fromEntries(this.users.map((u) => [u.id, u]));
    for (const u of this.users) {
      this.speeds(u);
      u.gates = this.meets(u, u.gates);
    }
  }
  /** The gates on someone's way, each with where it meets the ways of those that one yields to there. */
  meets(u, gates) {
    return gates.map((g) => ({
      ...g,
      meets: g.to.map((id) => ({ id, m: meeting(u, this.by[id], g.at) })).filter((q) => q.m),
    }));
  }
  /**
   * Someone drives on along another way, which goes on from where they are or lies a lane beside. They
   * move over to it in `within` metres. Those who yield to them see where they are going now.
   */
  reroute(u, way, within = 12) {
    const p = poseOf(u),
      q = way.near(p.x, p.y),
      axle = q.s + u.size.axle[0];
    Object.assign(u, { way, s: q.s });
    u.over = Math.abs(q.side) > 0.04 ? { d: q.side, from: axle, to: axle + within } : null;
    this.speeds(u);
    for (const b of this.users)
      for (const g of b === u ? [] : b.gates) {
        if (!g.to.includes(u.id)) continue;
        const m = meeting(b, u, g.at);
        g.meets = [...g.meets.filter((x) => x.id !== u.id), ...(m ? [{ id: u.id, m }] : [])];
      }
  }
  /** The highest speed at each point: the limit, and what the bends ahead allow. */
  speeds(u) {
    const [, brake, side] = temper(u),
      n = u.way.p.length,
      V = (u.fast = new Float32Array(n)),
      top = u.top;
    for (let i = 0; i < n; i++)
      V[i] = Math.min(top, Math.sqrt(side / Math.max(Math.abs(u.way.k[i]), 1e-4)));
    for (const [a, b, v] of u.slow || [])
      for (let i = Math.max(0, Math.floor(a / u.way.step)); i < Math.min(n, b / u.way.step); i++)
        V[i] = Math.min(V[i], v);
    for (let i = n - 2; i >= 0; i--)
      V[i] = Math.min(V[i], Math.sqrt(V[i + 1] ** 2 + 2 * brake * 0.62 * u.way.step));
  }
  /** The shortest time in which someone comes d metres on, as fast as the bends of the way allow. */
  time(u, d) {
    const [get] = temper(u);
    let v = Math.max(u.v, 0.6),
      t = u.v < 0.3 && d > 0 ? 0.25 : 0;
    for (let q = 0; q < d; q += 0.5) {
      const i = Math.round((u.s + u.size.axle[0] + q) / u.way.step),
        to = Math.min(Math.max(1, u.fast[clamp(i, 0, u.fast.length - 1)]), Math.sqrt(v * v + get));
      t += 1 / (v + to);
      v = to;
    }
    return t;
  }
  /**
   * Who is in the way past a gate, seen from u now, or null when it is free. With care one also waits
   * for those who are about to drive in. `strict` is how the page judges: it counts only those who are
   * in the roundabout already, because only they have the right of way, and it asks for half a second
   * less room than a careful driver does, so that who waited for a room is never told off for it.
   */
  free(u, g, strict = false) {
    const nose_ = u.s + u.size.front,
      line = this.time(u, g.at - nose_),
      less = strict ? 0.5 : 0;
    for (const { id, m } of g.meets) {
      const b = this.by[id],
        back = b.s - b.size.rear,
        nose = b.s + b.size.front;
      if (b.gone || back > m.o1 + 0.2) continue;
      if (b.kind === 'walk') {
        const soon = Math.min(2.4, this.time(u, m.s0 - nose_));
        if (
          b.s > b.way.kerb - 1.3 - b.v * (soon - less) &&
          b.s < m.o1 + 0.9 &&
          (b.v > 0.05 || b.s > b.way.kerb + 0.1)
        )
          return b;
        continue;
      }
      // Nobody waits for someone who stands and waits, or who is far away.
      if ((b.held && b.v < 0.3) || nose < b.behind || m.o0 - nose > 80) continue;
      // Who has not driven in yet yields to you as well, and only counts when they are there first.
      const left = b.way.yieldAt - nose;
      if ((strict || g.kind === 'lane') && left > -1) continue;
      if (g.kind === 'ring' && left > 0 && this.time(b, left) > line + 0.7) continue;
      // Someone behind you in your own lane waits for you, and those before you in it you follow.
      const q = u.way.near(b.px ?? 1e9, b.py ?? 1e9);
      if (q.d < (u.size.half + b.size.half) * 0.9 && (q.s < u.s || (b.from && b.from === u.from)))
        continue;
      const comes = this.time(b, m.o0 - nose),
        out = this.time(u, m.s1 - u.s + (g.kind === 'ring' ? 0 : u.size.rear));
      if (comes > out + 0.9 - less) continue;
      if ((m.o1 - back) / Math.max(b.v, 2.2) > this.time(u, m.s0 - nose_) - 0.2 + less) return b;
    }
    return null;
  }
  step(dt) {
    this.t += dt;
    for (const u of this.users)
      if (u.when) {
        if (u.when(this)) u.when = null;
        else u.start = this.t + dt;
      }
    for (const u of this.users) {
      if (u.gone || u.drive) continue;
      const [get, brake] = temper(u);
      if (this.t < u.start || u.wait?.(this, u)) {
        u.next = 0;
        u.v = Math.max(0, u.v - 3 * dt);
        if (u.v === 0) {
          u.acc = 0;
          continue;
        }
      }
      const i = clamp(Math.round((u.s + u.size.axle[0]) / u.way.step), 0, u.fast.length - 1),
        want = Math.max(0.3, u.fast[i] * (u.ease ?? 1));
      let a = get * (1 - (u.v / want) ** 4);
      if (u.v > want) a = Math.max(-brake, -(u.v - want) * 2.2);
      const stop = (gap, lead = 0) => {
        const s = 0.35 + u.v * 0.25 + (u.v * (u.v - lead)) / (2 * Math.sqrt(get * brake));
        a = Math.min(
          a,
          get * (1 - (u.v / Math.max(want, 1)) ** 4 - (Math.max(s, 0) / Math.max(gap, 0.02)) ** 2),
        );
        if (gap < 0.08 && lead < 0.1) a = Math.min(a, -u.v / dt);
      };
      u.held = null;
      u.minds = 0;
      for (const g of u.gates) {
        const nose = u.s + u.size.front,
          gap = g.at - nose;
        if (gap < -0.35 || gap > 45) continue;
        const need = (u.v * u.v) / (2 * brake * 1.5);
        if (gap < need - 0.4 && !g.shut) continue;
        const b = g.shut ? { id: g.shut } : this.free(u, g);
        if (b) {
          if (gap < Math.max(14, u.v * 3.2)) {
            u.held = b.id;
            stop(Math.max(gap, 0.02));
          }
        }
      }
      if (u.kind !== 'walk')
        for (const b of this.users) {
          if (b === u || b.gone || b.kind === 'walk') continue;
          const p = (b.pose ||= poseOf(b)),
            far = Math.hypot(p.x - (u.px ?? 1e9), p.y - (u.py ?? 1e9));
          if (far > 40) continue;
          const q = u.way.near(
              p.x - Math.cos(p.a) * b.size.rear,
              p.y - Math.sin(p.a) * b.size.rear,
            ),
            h = u.way.at(q.s).a - p.a;
          if (
            q.d < (u.size.half + b.size.half) * 0.92 &&
            Math.cos(h) >= 0.35 &&
            q.s >= u.s &&
            !(b.mine && b.over)
          )
            stop(q.s - u.s - u.size.front - 1.6, b.v);
          if (b.mine) this.body(u, b, stop);
        }
      if (u.foot !== undefined) a = u.foot(this, u, a, { get, brake, want });
      u.next = clamp(a, -7.5, get);
    }
    for (const u of this.users) {
      if (u.gone || this.t < u.start) continue;
      const s = u.drive?.(this.t),
        v = u.drive ? (s - u.s) / dt : Math.max(0, u.v + (u.next ?? 0) * dt);
      u.s = u.drive ? s : u.s + ((u.v + v) / 2) * dt;
      u.acc = u.acc + ((v - u.v) / dt - u.acc) * Math.min(1, dt * 9);
      u.v = v;
      const p = (u.pose = poseOf(u));
      u.px = p.x;
      u.py = p.y;
      u.blink = u.signal || 0;
      for (const [a, b, side] of u.blinks) if (u.s + u.size.front > a && u.s < b) u.blink = side;
      if (u.s > u.way.length - u.size.front) u.gone = true;
    }
  }
  /**
   * The learner may stand with the nose in someone's way, or move over in front of them. So they look at
   * the whole car, and what it takes to stay clear of it is written down: that is what it is to hinder.
   */
  body(u, b, stop) {
    if (b.from && b.from === u.from && b.s + b.size.front < b.behind) return;
    let near = null;
    for (const [x, y] of cornersOf(b)) {
      const q = u.way.near(x, y);
      if (q.d > u.size.half + 0.3 || q.s < u.s) continue;
      if (!near || q.s < near.s) near = q;
    }
    if (!near) return;
    const gap = near.s - u.s - u.size.front,
      lead = Math.max(0, b.v * Math.cos(u.way.at(near.s).a - b.pose.a));
    stop(gap - 1.2, lead);
    if (u.v > lead) u.minds = (u.v * u.v - lead * lead) / (2 * Math.max(gap, 0.3));
  }
  /** The two that touch, if any do, or that come nearer than twice m. With `me` only those that I touch. */
  crash(m = 0, me = null) {
    const L = this.users.filter((u) => !u.gone && this.t >= u.start);
    for (let i = 0; i < L.length; i++)
      for (let j = i + 1; j < L.length; j++) {
        if (me && L[i] !== me && L[j] !== me) continue;
        const a = L[i],
          b = L[j];
        if (
          Math.hypot(a.px - b.px, a.py - b.py) < a.size.front + b.size.front + 1 &&
          touch(cornersOf(a, a.s, m), cornersOf(b, b.s, m))
        )
          return [a, b];
      }
    return null;
  }
}
/** The gates and the blinkers of someone who drives through a roundabout. */
export function inRoundabout(plan, u, all) {
  const w = u.way,
    ring = all.filter((b) => b.id !== u.id && b.kind !== 'walk').map((b) => b.id),
    feet = all.filter((b) => b.kind === 'walk').map((b) => b.id),
    n = u.exits,
    inner = plan.lanes > 1 && u.by?.ring === 0,
    outer = all.filter((b) => b.by?.ring === 1).map((b) => b.id);
  return {
    gates: [
      { at: w.yieldAt, to: ring, kind: 'ring' },
      { at: w.zebraIn, to: feet, kind: 'zebra' },
      { at: w.zebraOut, to: feet, kind: 'zebra' },
      // Who leaves from the inner lane crosses the outer one, and yields to those in it.
      ...(inner ? [{ at: w.leave - 1, to: outer, kind: 'lane' }] : []),
    ],
    blinks: [[n === 1 ? w.yieldAt - 26 : Math.max(w.leave - 10.5, w.enter), w.zebraOut + 1, 1]],
    slow: [[w.zebraIn - 6, w.yieldAt + 1, 6.2]],
  };
}
export { ss };
