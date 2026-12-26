// Who drives before whom where two roads cross, worked out from the signs and the ways alone, and said in
// words with its provision. It draws nothing, so a test can go through every order.
import { SIDE } from './places.js';
import { meeting } from './traffic.js';

/** The rules that one yields by, each with its provision and what a round calls it. */
export const RULES = {
  right: { title: 'Högerregeln', law: '3 kap. 18 §' },
  left: { title: 'Sväng till vänster', law: '3 kap. 24 §' },
  give: { title: 'Väjningsplikt', law: '3 kap. 21 §' },
  stop: { title: 'Stopplikt', law: '3 kap. 19 §' },
};
/** The signs of a road that has to wait for the other one. */
const WAITS = { 'b1-1': 'give', 'b2-1': 'stop' };
/** How much someone turns: 90 to the right, -90 to the left, and -180 straight on. */
const turn = ({ from, to }) => ((SIDE[to] - SIDE[from] + 540) % 360) - 180;
export const RIGHT = 90,
  LEFT = -90;
export { turn };

/** The rule by which a yields to b, whose way crosses the one of a, or null when a goes first. */
function rule(a, b, signs) {
  const mine = WAITS[signs[a.from]],
    theirs = WAITS[signs[b.from]];
  if (mine && !theirs) return mine;
  if (theirs && !mine) return null;
  const side = (SIDE[b.from] - SIDE[a.from] + 360) % 360;
  if (side === 90) return 'right';
  return side === 180 && turn(a) === LEFT && turn(b) !== LEFT ? 'left' : null;
}
/** Everyone who has to yield: a yields to b, and by which rule. */
export const duties = (users, signs = {}) =>
  users.flatMap((a) =>
    users
      .filter((b) => b !== a && meeting(a, b, a.s))
      .map((b) => ({ a: a.id, b: b.id, rule: rule(a, b, signs) }))
      .filter((q) => q.rule),
  );
/** An order that the rules allow, or null when they leave nobody to begin. */
export function solve(ids, D) {
  const left = [...ids],
    order = [];
  while (left.length) {
    const next = left.find((id) => !D.some((q) => q.a === id && left.includes(q.b)));
    if (!next) return null;
    order.push(next);
    left.splice(left.indexOf(next), 1);
  }
  return order;
}
/** The first one in an order that drives before somebody it yields to, or null when the order is right. */
export function mistake(D, order, solution = order) {
  const at = (id) => order.indexOf(id);
  for (const id of order) {
    const wrong = D.filter((q) => q.a === id && at(q.b) > at(id)).sort(
      (p, q) => solution.indexOf(p.b) - solution.indexOf(q.b),
    );
    if (wrong.length) return wrong[0];
  }
  return null;
}
/** Two that may drive at the same time, because neither has to wait for the other. */
export const together = (ids, D) => {
  const waits = (a, b) => D.some((q) => q.a === a && (q.b === b || waits(q.b, b)));
  for (const [i, a] of ids.entries())
    for (const b of ids.slice(i + 1)) if (!waits(a, b) && !waits(b, a)) return [a, b];
  return null;
};

// ---------------------------------------------------------------- in words
const NAMES = {
    car: 'bilen',
    taxi: 'taxin',
    bus: 'bussen',
    truck: 'lastbilen',
    bike: 'cyklisten',
  },
  COLOURS = { white: 'vita', red: 'röda', green: 'gröna', dark: 'svarta', silver: 'grå' };
/** What someone is called in the middle of a sentence. */
export const called = (u) =>
  u.id === 'you' ? 'du' : u.kind === 'car' ? `den ${COLOURS[u.look]} bilen` : NAMES[u.kind];
/** The same when it is somebody that something happens to. */
const whom = (u) => (u.id === 'you' ? 'dig' : called(u)),
  it = (u) => (u.kind === 'bike' ? called(u) : 'den'),
  big = (s) => s[0].toUpperCase() + s.slice(1);

/** Why the one who drove too early had to wait, in one or two short sentences. */
export function why({ a, b, rule: r }, by) {
  const [A, B] = [by[a], by[b]],
    [an, bn] = [big(called(A)), big(called(B))],
    first =
      b === 'you' ? 'Du är på huvudled och kör först.' : `${bn} är på huvudled och kör först.`;
  if (r === 'give') return `${an} har väjningsplikt. ${first}`;
  if (r === 'stop') return `${an} har stopplikt. ${first}`;
  if (r === 'left')
    return a === 'you'
      ? `Du svänger till vänster. Då väntar du på ${called(B)}, som kommer emot.`
      : `${an} svänger till vänster och väntar på ${whom(B)}.`;
  if (a === 'you') return `${bn} kommer från höger. Du väjer för ${it(B)}.`;
  return b === 'you'
    ? `Du kommer från höger om ${called(A)}. ${big(it(A))} väjer för dig.`
    : `${bn} kommer från höger om ${called(A)} och kör först.`;
}
/** Why someone has its place in the right order, in one short sentence. */
export function reason(id, D, by, order, signs = {}) {
  const u = by[id],
    n = big(called(u)),
    mine = D.filter((q) => q.a === id).sort((p, q) => order.indexOf(q.b) - order.indexOf(p.b))[0];
  if (!mine) {
    if (signs[u.from] === 'b4-1') return `${n} är på huvudled.`;
    const beside = Object.values(by).some((b) => (SIDE[b.from] - SIDE[u.from] + 360) % 360 === 90);
    return beside ? `${n} korsar ingens väg.` : `${n} har ingen till höger.`;
  }
  return {
    give: `${n} har väjningsplikt.`,
    stop: `${n} har stopplikt.`,
    left: `${n} svänger över mötande körfält.`,
    right: `${n} har ${whom(by[mine.b])} till höger.`,
  }[mine.rule];
}
/** What the learner has to go by: the sign on the own road, or that there is none, and the ways. */
export function facts(users, signs = {}) {
  const you = users.find((u) => u.id === 'you'),
    goes = { [RIGHT]: 'till höger', [LEFT]: 'till vänster' }[turn(you)] || 'rakt fram',
    sign = signs.S;
  if (sign === 'b1-1') return `Du har väjningsplikt och ska ${goes}.`;
  if (sign === 'b2-1') return `Du har stopplikt och ska ${goes}.`;
  if (sign === 'b4-1') return `Du är på huvudled och ska ${goes}.`;
  return users.every((u) => Math.abs(turn(u)) === 180)
    ? 'Inga skyltar, och alla ska rakt fram.'
    : `Inga skyltar, och du ska ${goes}.`;
}
/** Where someone comes from and goes, for who does not see the scene. */
export function heads(u) {
  const from = { S: 'nerifrån', E: 'från höger', N: 'emot dig', W: 'från vänster' }[u.from],
    goes =
      { [RIGHT]: 'svänger till höger', [LEFT]: 'svänger till vänster' }[turn(u)] || 'kör rakt fram';
  return u.id === 'you' ? big(goes) : big(`${from}, ${goes}`);
}
