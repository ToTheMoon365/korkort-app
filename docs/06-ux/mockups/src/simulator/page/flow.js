// The traffic of a lesson: cars from every side, as on a busy afternoon. Most follow each other too
// close to drive in between them, and some leave the room that a careful driver needs. A seed gives the
// same traffic each time, so that every lesson is another one and tools/lessons.mjs tests them all.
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
const LONG = 90;

/**
 * The road users of one lesson. `past` are the ways that pass in front of the learner, and `beside`
 * those that do not, each as [from, to, exits, lanes]. The teacher asks for the exit `to`, `you` is how
 * the learner comes, and `other` the lane that the learner needs and is not in.
 */
export function busy(sc, plan, seed, { to, you: comes, other = null }) {
  const r = random(seed * 7919),
    any = (list) => list[Math.floor(r() * list.length)],
    between = (a, b) => a + r() * (b - a),
    {
      past,
      beside,
      behind,
      heavy,
      bike,
      start = 34,
      close = [2.2, 2.8],
      first: many = 3,
      others = 1,
    } = sc.flow,
    own = sc.users(plan),
    you = { ...own.find((u) => u.id === 'you'), temper: EAGER, v: 7.6, ...comes },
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
  // Someone walks over where the teacher asks the learner to drive out.
  if (kid)
    feet.push({
      ...kid,
      start: 0,
      way: plan.across(to, true),
      when: ({ by: { you: q } }) => q.s > q.way.leave - 13 && q.way.to === to,
    });
  // Close together first, and then by turns a gap that is large enough and a few more cars.
  // The first two come from the road next to yours, and may be in the roundabout from the start.
  const near = past.filter((q) => q[0] === past[0][0]);
  let t = between(3.9, 4.4) + (start - 27) / 8,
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
  // And someone may be beside you, in the lane that you have to change to: either they are faster and
  // drive past first, or there is room to change in front of them.
  if (other !== null && r() < 0.6) {
    const by = { lane: other, ring: other, out: other && 1 };
    add(other ? ['S', 'N', 2, by] : ['S', 'W', 3, by], 0);
    const passes = r() < 0.5;
    Object.assign(
      cars.at(-1),
      passes ? { after: between(-4, 3), more: 3.4, top: 13 } : { after: between(9, 13) },
    );
  }
  for (const u of feet) u.name = { child: 'Barnet', man: 'Mannen' }[u.look] || 'Kvinnan';
  // Near enough to be seen over the pedal from above.
  you.s = you.way.yieldAt - start;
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
    if (u.after !== undefined) {
      u.s = you.s - u.after;
      u.v = you.v + (u.more || 0);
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
