// The traffic when the learner drives: cars from every side, as on a busy afternoon. Most follow each
// other too close to drive in between them, and some leave the room that a careful driver needs. A
// seed gives the same traffic each time, so that every try is another one and all of them are tested.
import { random } from './flat.js';
import { Traffic, meeting } from './traffic.js';

/** What the others look like, and what the text calls them. No car is blue, because yours is. */
const LOOKS = {
  red: 'Den röda bilen',
  white: 'Den vita bilen',
  silver: 'Den silvriga bilen',
  dark: 'Den svarta bilen',
  green: 'Den gröna bilen',
  sand: 'Den beige bilen',
  brown: 'Den bruna bilen',
};
const KIND = { taxi: 'Taxin', bus: 'Bussen', truck: 'Lastbilen', bike: 'Cyklisten' },
  HEAVY = { bus: 24, truck: 24 };
/** The learner gets away faster than the others do, because the pedal is all the way down. */
const EAGER = [2.3, 2.4, 2.9];
const LONG = 75,
  START = 27;

/**
 * The road users of one try. `past` are the ways that pass in front of the learner, and `beside`
 * those that do not, each as [from, to, exits, lanes].
 */
export function busy(sc, plan, seed) {
  const r = random(seed * 7919),
    any = (list) => list[Math.floor(r() * list.length)],
    between = (a, b) => a + r() * (b - a),
    {
      past,
      beside,
      behind,
      heavy,
      bike,
      close = [2.2, 2.8],
      first: many = 3,
      others = 1,
    } = sc.flow,
    own = sc.users(plan),
    you = { ...own.find((u) => u.id === 'you'), temper: EAGER, v: 7.6 },
    looks = Object.keys(LOOKS),
    cars = [];
  const add = (route, at, kind = 'car') => {
    const [from, to, exits, by] = route,
      n = cars.length,
      look = kind === 'car' ? looks[(n + seed) % looks.length] : kind,
      u = { id: `${look}-${n}`, kind, look, from, exits, by, way: plan.way(from, to, by), at };
    u.name = KIND[kind] || LOOKS[look];
    u.top = { bus: 9, truck: 9, bike: 5.4 }[kind] || 11.1;
    cars.push(u);
  };
  const walkers = own.filter((u) => u.kind === 'walk'),
    first = r() < 0.55 && walkers.find((u) => !u.start),
    kid = r() < 0.6 && walkers.find((u) => u.start),
    feet = [];
  if (first) feet.push({ ...first, s: between(0.4, 3), look: any(['adult', 'man', 'woman']) });
  if (kid) feet.push({ ...kid, start: 0, when: (T) => T.by.you.s > T.by.you.way.leave - 13 });
  // Close together first, and then by turns a gap that is large enough and a few more cars.
  // The first two come from the road next to yours, and may be in the roundabout from the start.
  const near = past.filter((q) => q[0] === past[0][0]);
  let t = between(3.9, 4.4),
    big = heavy && r() < 0.75 ? 1 + Math.floor(r() * 3) : -1,
    taxi = Math.floor(r() * 4),
    slow = bike && r() < 0.4 ? 2 + Math.floor(r() * 5) : -1;
  for (let round = 0; t < LONG; round++) {
    const n = round ? 1 + Math.floor(r() * 3) : many + (first ? 1 : 0) + Math.floor(r() * 2);
    for (let i = 0; i < n; i++) {
      const k = cars.length;
      if (k === big) add(heavy.route, t, heavy.kind);
      else if (k === slow) add(bike, t, 'bike');
      else add(any(k < 2 ? near : past), t, k === taxi ? 'taxi' : 'car');
      cars[k].early = k < 2 && k !== big;
      t += k === big ? between(3.4, 3.9) : between(...close);
    }
    t += between(5.4, 7.6);
  }
  for (t = others + between(0, 3); t < LONG; t += between(4.5, 8)) add(any(beside), t);
  // Someone comes behind you, as on any road.
  if (behind) {
    add(any(behind), 0);
    cars.at(-1).after = between(15, 24);
  }
  for (const u of feet) u.name = { child: 'Barnet', man: 'Mannen' }[u.look] || 'Kvinnan';
  // Near enough to be seen over the pedal from above.
  you.s = you.way.yieldAt - START;
  return placed(sc, plan, you, cars, feet);
}

/** Puts each car as far back on its way as it takes to come to your place when it should. */
function placed(sc, plan, you, cars, feet) {
  const gated = (all) => {
      for (const u of all) if (u.kind !== 'walk') Object.assign(u, sc.gates(u, all));
      return all;
    },
    all = gated([you, ...cars, ...feet]);
  const T = new Traffic(all.map((u) => ({ ...u, s: u.s ?? 0, v: 0 })));
  for (const u of cars) {
    const { fast, way } = T.by[u.id],
      m = meeting(T.by.you, T.by[u.id], you.way.yieldAt),
      end = m ? m.o0 : u.way.leave,
      top = u.top;
    if (u.after) {
      u.s = you.s - u.after;
      u.v = you.v;
      continue;
    }
    let s = end,
      left = u.at;
    while (left > 0 && s > 0) {
      const v = Math.max(1, fast[Math.min(fast.length - 1, Math.round(s / way.step))]);
      s -= v * 0.05;
      left -= 0.05;
    }
    u.s = s - Math.max(0, left) * top;
    u.v = s > 0 ? fast[Math.max(0, Math.round(s / way.step))] : top;
  }
  // Nobody stands on top of anybody else in the same road.
  const size = (u) => (u.kind === 'bus' ? 9 : u.kind === 'truck' ? 7 : 4);
  for (const from of new Set(cars.map((u) => u.from))) {
    const row = cars.filter((u) => u.from === from).sort((a, b) => b.s - a.s);
    row.forEach((u, i) => {
      if (i) u.s = Math.min(u.s, row[i - 1].s - 8 - size(u) - size(row[i - 1]));
    });
  }
  return gated([
    you,
    ...cars.filter((u) => u.early || u.s < u.way.yieldAt - (HEAVY[u.kind] || 6)),
    ...feet,
  ]).concat(sc.users(plan).filter((u) => u.parked));
}

/** Drives one try to its end: with care, or without looking. Tells what happened on the way. */
function drives(sc, plan, seed, careful) {
  const users = busy(sc, plan, seed),
    T = new Traffic(users),
    me = T.by.you,
    [ring] = me.gates,
    out = { seed, waited: 0, passed: 0, hit: null, crash: null, end: null };
  me.behind = ring.at + 0.3;
  if (!careful) {
    me.mine = me.gates;
    me.gates = [];
  }
  for (let n = 0; n < 60 * 60; n++) {
    const nose = me.s + me.size.front;
    T.step(1 / 60);
    if (!careful && !out.hit) {
      const g = me.mine.find((q) => nose <= q.at + 0.3 && me.s + me.size.front > q.at + 0.3),
        b = g && T.free({ ...me, s: me.s - 0.3 }, g, true);
      if (b) out.hit = b.id;
    }
    if (careful && nose > ring.at - 3 && nose < ring.at + 0.3 && me.v < 0.6) out.waited += 1 / 60;
    const c = T.crash(careful ? 0 : 0.42);
    if (c) {
      out.crash = c.map((u) => u.id);
      if (!careful) out.hit ||= c.find((u) => u.id !== 'you').id;
      break;
    }
    if (sc.until(T)) {
      out.end = T.t;
      break;
    }
  }
  return out;
}

/** When there is room to drive in, for one who stands at the line: [from, how long] in seconds. */
function rooms(sc, plan, seed) {
  const users = busy(sc, plan, seed),
    T = new Traffic(users),
    me = T.by.you,
    [ring] = me.gates,
    list = [];
  me.behind = ring.at + 0.3;
  me.gates = [me.gates[1], { ...ring, shut: 'line' }];
  let from = null;
  for (let n = 0; n < 60 * 60; n++) {
    T.step(1 / 60);
    if (me.s + me.size.front < ring.at - 1.2 || me.v > 0.2) continue;
    const open = !T.free(me, ring);
    if (open && from === null) from = T.t;
    if (!open && from !== null) {
      list.push([from, T.t - from]);
      from = null;
    }
  }
  if (from !== null) list.push([from, 60 - from]);
  return list;
}

/** Whether a try is a good one: there is something to wait for, and always a way on for who waits. */
export function fair(sc, plan, seed) {
  const good = drives(sc, plan, seed, true),
    faults = [];
  if (good.crash) faults.push(`${good.crash.join(' and ')} touch`);
  else if (!good.end) faults.push('no way out');
  if (good.waited < 2.5) faults.push(`waits only ${good.waited.toFixed(1)} s`);
  if (good.waited > 12) faults.push(`waits ${good.waited.toFixed(1)} s`);
  if (faults.length) return { ...good, faults };
  const bad = drives(sc, plan, seed, false),
    room = rooms(sc, plan, seed).filter(([, long]) => long > 1.6);
  if (!bad.hit) faults.push('one can drive without looking');
  if (room.length < 3) faults.push(`room only ${room.length} times`);
  return { ...good, careless: bad.hit, room, faults };
}
