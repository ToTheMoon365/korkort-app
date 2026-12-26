// The scenes as descriptions. From a description the place, the road users, their ways and the steps are worked out.
import { DANSKA_VAGEN } from './danska-vagen.js';
import { Way, crossing, mapped, roundabout, street } from './places.js';
import { LEFT, RIGHT, duties, facts, solve, turn } from './rules.js';
import { SIZE, Traffic, cornersOf, inRoundabout, meeting, poseOf, touch } from './traffic.js';
const DT = 1 / 60;
/** Runs a scene from its start to its end, and writes down where everyone is 30 times a second. */
export function record(users, { until, max = 60 } = {}, near = null) {
  const T = new Traffic(users),
    frames = [],
    shot = () =>
      T.users.map((u) => ({
        s: u.s,
        v: u.v,
        acc: u.acc,
        blink: u.blink,
        gone: !!u.gone,
        on: T.t >= u.start,
      }));
  let hit = null;
  frames.push(shot());
  for (let n = 1; n < max * 60; n++) {
    T.step(DT);
    if (n % 2 === 0) frames.push(shot());
    if (near !== false) hit ||= T.crash(near ?? 0);
    if (hit || until(T)) break;
  }
  frames.push(shot());
  return { frames, hit, T };
}
const car = (plan, from, to, o) => ({
    kind: 'car',
    way: plan.way(from, to, o.by),
    top: 11.1,
    v: 8,
    ...o,
  }),
  before = (u, d) => (u.s = u.way.yieldAt - d);
/**
 * Those who meet in the crossing: what they are, where each one comes from and goes, and the signs of the
 * roads. The rules work out who drives first. `turned` turns the gardens round it, so that it looks like
 * another crossing, and `other` is the same rule in a new picture, for the learner who missed it.
 */
const ROAD = (own, other) => ({ S: own, N: own, E: other, W: other });
export const MEETINGS = {
  right: {
    rule: 'right',
    who: { you: 'SN', taxi: 'EW', truck: 'WE' },
    line: 'Tre möts i en korsning utan skyltar.',
    other: 'right2',
  },
  right2: {
    rule: 'right',
    who: { you: 'SN', bike: 'EW', bus: 'WE' },
    line: 'En cyklist och en buss i en korsning.',
    turned: 1,
    other: 'right',
  },
  give: {
    rule: 'give',
    who: { you: 'SN', bus: 'EW', truck: 'WE' },
    signs: ROAD('b1-1', 'b4-1'),
    line: 'Din väg korsar en större väg.',
    turned: 2,
    other: 'give2',
  },
  give2: {
    rule: 'give',
    who: { you: 'SW', taxi: 'WE', truck: 'EW' },
    signs: ROAD('b1-1', 'b4-1'),
    line: 'Du ska ut på en större väg.',
    turned: 3,
    other: 'give',
  },
  left: {
    rule: 'left',
    who: { you: 'SW', taxi: 'WS', bus: 'NS' },
    line: 'En buss kommer emot dig.',
    turned: 3,
    other: 'left2',
  },
  left2: {
    rule: 'left',
    who: { you: 'SW', bike: 'WS', truck: 'NS' },
    line: 'En lastbil kommer emot dig.',
    turned: 2,
    other: 'left',
  },
  first: {
    rule: 'right',
    who: { you: 'SN', bike: 'WE', taxi: 'NS' },
    line: 'En cyklist och en taxi i en korsning.',
    turned: 1,
    other: 'right',
  },
  stop: {
    rule: 'stop',
    who: { you: 'SW', truck: 'NS', taxi: 'EW' },
    signs: ROAD('b4-1', 'b2-1'),
    line: 'Tre möts vid en större väg.',
    turned: 0,
    other: 'stop2',
  },
  stop2: {
    rule: 'stop',
    who: { you: 'SN', bus: 'WE', taxi: 'EW' },
    signs: ROAD('b2-1', 'b4-1'),
    line: 'En väg med en skylt som säger stopp.',
    turned: 1,
    other: 'stop',
  },
};
/** Someone who stands at the line of the crossing, with the turn signal on when the way turns. */
const stands = (plan, id, [from, to]) => {
  const kind = id === 'you' ? 'car' : id,
    side = { [LEFT]: -1, [RIGHT]: 1 }[turn({ from, to })] || 0,
    s = 70 - plan.line - SIZE[kind].front;
  return {
    id,
    kind,
    from,
    to,
    way: plan.way(from, to),
    top: kind === 'bike' ? 5 : 8.5,
    s,
    v: 0,
    blink: side,
    blinks: side ? [[0, 70 + plan.line, side]] : [],
  };
};
export const SCENES = {
  rondell: {
    kind: 'explain',
    place: (o) => roundabout({ lanes: 1, ...o }),
    limit: 40,
    next: 'Kör ut vid 2:a avfarten',
    made: [
      'Rondell med ett körfält',
      'Buss, taxi, gående och ett barn',
      'Väjningen är kontrollerad',
    ],
    turn: 'Håll in knappen för att köra och släpp för att bromsa. Kör in när det är din tur.',
    good: (feet) =>
      feet
        ? 'Du släppte de gående och väjde för dem som redan var i rondellen.'
        : 'Du väjde för dem som redan var i rondellen och körde in när luckan räckte.',
    users: (plan) => {
      const you = car(plan, 'S', 'N', { id: 'you', exits: 2, v: 8.4 }),
        taxi = car(plan, 'W', 'E', { id: 'taxi', kind: 'taxi', exits: 2 }),
        bus = car(plan, 'N', 'E', { id: 'bus', kind: 'bus', exits: 3, top: 9, v: 4.5 }),
        red = car(plan, 'E', 'W', { id: 'red', exits: 2 });
      before(you, 34);
      before(taxi, 34);
      bus.s = bus.way.enter - 6;
      before(red, 74);
      return [
        you,
        taxi,
        bus,
        red,
        {
          id: 'walker',
          kind: 'walk',
          look: 'adult',
          way: plan.across('S'),
          s: 2.6,
          v: 1.3,
          top: 1.35,
        },
        {
          id: 'kid',
          kind: 'walk',
          look: 'child',
          way: plan.across('N', true),
          s: 1.2,
          v: 0,
          top: 1.25,
          start: 12.5,
        },
      ];
    },
    until: (T) => T.by.you.s > T.by.you.way.zebraOut + 22,
    flow: {
      past: [
        ['W', 'E', 2],
        ['W', 'E', 2],
        ['W', 'N', 3],
        ['N', 'E', 3],
      ],
      beside: [
        ['E', 'N', 1],
        ['E', 'W', 2],
        ['N', 'S', 2],
        ['N', 'S', 2],
        ['W', 'S', 1],
        ['N', 'W', 1],
        ['E', 'S', 3],
      ],
      behind: [
        ['S', 'E', 1],
        ['S', 'N', 2],
      ],
      heavy: { kind: 'bus', route: ['N', 'E', 3] },
      bike: ['W', 'E', 2],
      seeds: [1, 3, 4, 5, 6, 8, 9, 10, 12, 13, 21, 24],
      // Those where someone is so near at the line that who drives in has to be stopped.
      still: [3, 5, 6],
    },
    steps: (at) => [
      {
        at: 0,
        title: 'Släpp de gående',
        text: 'Någon ska just gå över. Du väntar före övergångsstället.',
        law: '3 kap. 61 §',
      },
      {
        at: at('nose', (w) => w.zebraIn + 2.5),
        title: 'Väj för dem i rondellen',
        text: 'Bussen och taxin är redan inne. Du väntar vid triangellinjen.',
        law: '3 kap. 22 §',
        left: true,
      },
      {
        at: at('go', (w) => w.yieldAt - 3),
        title: 'Kör in när det är fritt',
        text: 'Alla kör motsols runt rondellen.',
        law: '3 kap. 13 §',
        pace: 0.8,
      },
      {
        at: at('blink'),
        title: 'Blinka höger före avfarten',
        text: 'Du visar i god tid att du ska ut.',
        law: '3 kap. 65 §',
        pace: 0.62,
      },
      {
        at: at('nose', (w) => w.leave + 1),
        title: 'Gående först även här',
        text: 'Ett barn ska över. Du väntar tills barnet har gått över.',
        law: '3 kap. 61 §',
      },
    ],
  },
  dubbel: {
    kind: 'explain',
    place: (o) => roundabout({ lanes: 2, wide: { E: 1, W: 1 }, ...o }),
    limit: 50,
    next: 'Kör ut vid 3:e avfarten',
    made: ['Rondell med två körfält', 'Fyra bilar och en lastbil', 'Körfälten är kontrollerade'],
    turn: 'Du ska ut vid tredje avfarten och ligger i vänster körfält. Kör in när båda körfälten är fria.',
    good: () => 'Du väjde för båda körfälten och höll dig i ditt.',
    users: (plan) => {
      const you = car(plan, 'S', 'W', {
          id: 'you',
          exits: 3,
          v: 9,
          by: { lane: 0, ring: 0, out: 0 },
        }),
        white = car(plan, 'S', 'N', {
          id: 'white',
          exits: 2,
          v: 9,
          by: { lane: 1, ring: 1, out: 1 },
        }),
        red = car(plan, 'W', 'E', { id: 'red', exits: 2, by: { lane: 0, ring: 1, out: 0 } }),
        truck = car(plan, 'N', 'E', {
          id: 'truck',
          kind: 'truck',
          exits: 3,
          v: 5,
          top: 8,
          by: { lane: 0, ring: 0, out: 0 },
        }),
        dark = car(plan, 'E', 'N', { id: 'dark', exits: 1, by: { lane: 0, ring: 1, out: 1 } });
      before(you, 34);
      before(white, 41);
      before(red, 25);
      truck.s = truck.way.enter + 11;
      before(dark, 72);
      return [you, white, red, truck, dark];
    },
    until: (T) => T.by.you.s > T.by.you.way.zebraOut + 22,
    flow: {
      past: [
        ['W', 'E', 2, { lane: 0, ring: 1, out: 0 }],
        ['W', 'E', 2, { lane: 0, ring: 1, out: 0 }],
        ['W', 'N', 3, { lane: 0, ring: 0, out: 0 }],
        ['N', 'E', 3, { lane: 0, ring: 0, out: 0 }],
      ],
      beside: [
        ['E', 'N', 1, { lane: 0, ring: 1, out: 1 }],
        ['N', 'S', 2, { lane: 0, ring: 0, out: 0 }],
        ['W', 'S', 1, { lane: 0, ring: 1, out: 1 }],
      ],
      behind: [
        ['S', 'N', 2, { lane: 1, ring: 1, out: 1 }],
        ['S', 'E', 1, { lane: 1, ring: 1, out: 0 }],
      ],
      close: [1.9, 2.3],
      first: 4,
      others: 8,
      start: 52,
      heavy: { kind: 'truck', route: ['N', 'E', 3, { lane: 0, ring: 0, out: 0 }] },
      seeds: [5, 8, 9, 13, 16, 19, 28, 34, 35],
      still: [5, 8, 13],
    },
    steps: (at) => [
      {
        at: 0,
        title: 'Välj körfält i god tid',
        text: 'Du ska till vänster, ut vid tredje avfarten. Då ligger du i vänster körfält.',
        law: '3 kap. 25 §',
        pace: 0.8,
      },
      {
        at: at('nose', (w) => w.zebraIn + 1),
        title: 'Väj för båda körfälten',
        text: 'Den röda bilen och lastbilen är redan inne. Du väntar.',
        law: '3 kap. 22 §',
        left: true,
      },
      {
        at: at('go', (w) => w.yieldAt - 3),
        title: 'Håll dig i ditt körfält',
        text: 'Den vita bilen ska rakt fram och kör till höger om dig.',
        law: '3 kap. 9 §',
        pace: 0.75,
      },
      {
        at: at('blink'),
        title: 'Blinka höger och se dig om',
        text: 'Du korsar det högra körfältet när du kör ut. Kör bara om det är fritt.',
        law: '3 kap. 43 §',
        pace: 0.55,
      },
    ],
  },
  korsning: {
    kind: 'order',
    place: ({ meet = 'right' } = {}) => crossing(MEETINGS[meet]),
    close: 17,
    limit: 40,
    made: ['Korsning utan skyltar', 'Du, en taxi och en lastbil', 'Turordningen är kontrollerad'],
    title: 'Vem kör först?',
    users: (plan, { meet = 'right' }) =>
      Object.entries(MEETINGS[meet].who).map(([id, way]) => stands(plan, id, way)),
  },
  skola: {
    kind: 'stop',
    place: () => street(),
    limit: 30,
    // What holds when the situation says nothing else.
    usual: { speed: 50, road: 'dry', light: 'day', driver: 'fit', gap: 20 },
    made: ['Skolgata och parkerade bilar', 'En boll och ett barn', 'Stoppsträckan är räknad'],
    law: '3 kap. 14 §',
    line: 1,
    event: 3.4,
    users: () => [],
  },
};
/** Cars that stand in some of the parking spaces that the map has. */
const parkedIn = (plan, some) =>
  some.map(([space, look], i) => {
    const p = plan.map.parking[space],
      side = (k) => [p[k], p[(k + 1) % 4]],
      long = ([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1]),
      half = ([a, b]) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2],
      [a, b] = (long(side(0)) > long(side(1)) ? [1, 3] : [0, 2]).map((k) => half(side(k))),
      out = (k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k],
      way = new Way([out(-3), out(4)]),
      s = way.length / 2;
    return { id: `p${i}`, kind: 'car', parked: true, look, way, s, v: 0, drive: () => s };
  });
/** The same lesson in a real place: only the place is another, and everything else is worked out again. */
SCENES.danska = {
  ...SCENES.rondell,
  place: () => mapped(DANSKA_VAGEN),
  users: (plan) => [
    ...SCENES.rondell.users(plan),
    ...parkedIn(plan, [
      [27, 'red'],
      [29, 'silver'],
      [32, 'green'],
    ]),
  ],
  // The roads are too narrow for a bus to meet anyone where it turns.
  flow: {
    ...SCENES.rondell.flow,
    heavy: null,
    start: 30,
    seeds: [1, 3, 4, 5, 6, 8, 9, 11, 12, 15, 16, 20],
    still: [3, 5, 6],
  },
  spot: 'Danska vägen, Göteborg',
  limit: 50,
  made: [
    'Gator, hus och träd ur kartan',
    'Buss, taxi, gående och ett barn',
    'Väjningen är kontrollerad',
  ],
};
// ---------------------------------------------------------------- who drives first
/** Plays an order: each one starts when those before it have left its way. */
export function playOrder(sc, plan, order) {
  const users = sc.users(plan, sc.o),
    by = Object.fromEntries(users.map((u) => [u.id, u])),
    T0 = new Traffic(users),
    met = {};
  for (const u of T0.users)
    met[u.id] = order
      .slice(0, order.indexOf(u.id))
      .map((id) => [id, meeting(u, T0.by[id], u.s)])
      .filter((q) => q[1]);
  for (const u of users) {
    const k = order.indexOf(u.id);
    by[u.id].start = 0.4 + k * 0.55;
    u.wait = (T) => met[u.id].some(([id, m]) => T.by[id].s - T.by[id].size.rear < m.o1 - 0.6);
  }
  return record(users, {
    until: (T) => T.users.every((u) => u.gone || u.s > 70 + plan.line + 16),
    max: 16,
  });
}
/** The wrong choice played: both drive, and it stops just before they touch. */
export function nearMiss(sc, plan, { a, b }) {
  let best = null;
  for (let d = -1.4; d <= 1.6; d += 0.1) {
    const users = sc.users(plan, sc.o);
    for (const u of users) {
      u.start = u.id === a ? 0.5 + Math.max(0, d) : u.id === b ? 0.5 + Math.max(0, -d) : 99;
    }
    const r = record(users, { until: () => false, max: 6 }, 0.42);
    if (!r.hit) continue;
    const A = r.T.by[a],
      B = r.T.by[b],
      p = poseOf(A),
      q = poseOf(B),
      along = (p.x - q.x) * Math.cos(q.a) + (p.y - q.y) * Math.sin(q.a),
      off = Math.abs(along - 0.4) + Math.abs(d) * 0.15;
    if (!best || off < best.off) best = { off, ...r };
  }
  return best;
}
// ---------------------------------------------------------------- whether one has time to stop
/**
 * How well the tyres hold. On a dry road it gives the ways to a stop that Trafikverket shows for good
 * weather, and the 6 metres at 30 km/h of our own questions. The other values are examples until each has
 * its source (WP-103).
 */
export const GRIP = { dry: 0.6, rain: 0.4, snow: 0.2, fog: 0.6 },
  /**
   * Seconds until the foot is on the brake: one is common, and up to two when something comes unexpectedly
   * (NTF). Who looks down at a phone has two more before that, as in the example of Transportstyrelsen.
   */
  REACTS = { fit: 1, tired: 2, phone: 3 },
  /** In low beams one sees who wears dark clothes and no reflector at 20 to 30 metres (Trafikverket). */
  SEEN = 25,
  /** Metres from the middle of the child to where the car touches it. The distance counts to there. */
  BODY = 0.45;
/**
 * What the car does from the moment the ball comes: how far it goes before the child can be seen, before
 * the foot reaches the brake, and to a stop.
 */
export function stopping(sc, plan, what = {}) {
  const o = { ...sc.usual, ...what },
    { speed, road, light, driver, gap } = o,
    v = speed / 3.6,
    a = 9.64 * GRIP[road],
    late = light === 'night' ? Math.max(0, gap - SEEN) : 0,
    react = v * REACTS[driver],
    brake = (v * v) / (2 * a),
    need = late + react + brake,
    t0 = sc.event,
    // When the foot is on the brake, after the ball has come.
    foot = late / v + REACTS[driver],
    // Where the car's front is when the ball comes, and where a scene that does not end well stops: the
    // app never shows a crash.
    from = sc.line - BODY - gap,
    s0 = 70 + from - 2.19 - v * t0,
    stops = need <= gap,
    end = gap - BODY;
  const far = (t) => {
    const e = t - t0;
    if (e < foot) return v * e;
    const u = Math.min(e - foot, v / a);
    return late + react + v * u - (a * u * u) / 2;
  };
  let te = t0;
  while (far(te) < end && te < t0 + foot + v / a) te += 0.01;
  // The speed that is left at the child, from the same metres as the text and the bar say.
  const left = Math.sqrt(Math.max(0, v * v - 2 * a * Math.max(0, gap - late - react)));
  const you = {
      id: 'you',
      kind: 'car',
      way: plan.way('S', 'N'),
      s: s0,
      v,
      top: 20,
      drive: (t) => s0 + v * t0 + far(t),
    },
    run = (way, from, speedOf, till) => ({
      way,
      s: 0,
      v: 0,
      start: from,
      drive: (t) => Math.min(till, speedOf * Math.max(0, t - from)),
    }),
    ball = {
      id: 'ball',
      kind: 'ball',
      ...run(
        new Way([
          [8.4, sc.line + 0.25],
          [-7, sc.line - 0.4],
        ]),
        t0 - 1.09,
        4.6,
        10.4,
      ),
    },
    kid = {
      id: 'kid',
      kind: 'walk',
      look: 'child',
      ...run(
        new Way([
          [9.8, sc.line],
          [-6, sc.line],
        ]),
        t0 - 1.27,
        3.0,
        7.9,
      ),
    };
  const parked = [
    [-14, 'red'],
    [-8, 'silver'],
    [-2, 'dark'],
    [4, 'green'],
    [10, 'white'],
  ].map(([y, look], i) => ({
    id: 'p' + i,
    kind: 'car',
    parked: true,
    look,
    way: new Way([
      [plan.half + 1.12, -70],
      [plan.half + 1.12, 70],
    ]),
    s: 70 + y,
    v: 0,
    drive: () => 70 + y,
  }));
  const r = record(
    [you, kid, ball, ...parked],
    { until: (T) => T.t >= te + (stops ? 1.2 : 0), max: 14 },
    false,
  );
  return { ...r, o, from, late, react, brake, need, stops, left: Math.round(left * 3.6), end: te };
}
/** A scene ready to play: its place, its users with their gates, and what was written down. */
export function build(name, o = {}) {
  const sc = { ...SCENES[name], o },
    plan = sc.place(o);
  let run;
  const gates = (u, all) => inRoundabout(plan, u, all);
  if (sc.kind === 'explain') {
    const users = sc.users(plan);
    for (const u of users) if (u.kind !== 'walk') Object.assign(u, gates(u, users));
    run = record(users, sc);
  } else if (sc.kind === 'order') {
    run = record(
      sc.users(plan, o).map((u) => ({ ...u, start: 99 })),
      { until: () => true },
    );
    const { users, by } = run.T,
      D = duties(users, plan.signs);
    Object.assign(sc, {
      rule: MEETINGS[o.meet || 'right'].rule,
      by,
      duties: D,
      order: solve(Object.keys(by), D),
      facts: facts(users, plan.signs),
    });
  } else run = stopping(sc, plan, o);
  const F = run.frames,
    i = run.T.users.findIndex((u) => u.id === 'you'),
    me = run.T.users[i];
  /** When something happens to you: the nose passes a point, you drive off from a stop after it, or the blinker starts. */
  const at = (what, where) => {
    const s = where?.(me.way);
    let k = F.findIndex((f, n) => {
      const q = f[i];
      return what === 'nose'
        ? q.s + me.size.front >= s
        : what === 'blink'
          ? q.blink
          : q.s + me.size.front >= s && q.v > 0.25 && F[n - 1]?.[i].v <= 0.25;
    });
    if (k < 0 && what === 'go') k = F.findIndex((f) => f[i].s + me.size.front >= s);
    return Math.max(0, k) / 30;
  };
  return { ...sc, name, plan, gates, run, steps: sc.steps?.(at), length: (F.length - 1) / 30 };
}
export { cornersOf, meeting, touch };
