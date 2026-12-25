// The rules and the motion, without any drawing. A road user comes from S, E,
// N or W and drives straight on. The right-hand rule (3 kap. 18 § of the
// Traffic Ordinance): who has someone on a crossing course from the right,
// yields to that one.
const HALF = LANE / 2, LINE = 1.52;
const COMES = { S: { at: [HALF, -1], go: [0, 1] }, E: { at: [1, HALF], go: [-1, 0] }, N: { at: [-HALF, 1], go: [0, -1] }, W: { at: [-1, -HALF], go: [1, 0] } };
const ON_THE_RIGHT = { S: 'E', E: 'N', N: 'W', W: 'S' };
const yieldsTo = (a, b) => b.from === ON_THE_RIGHT[a.from];
/** The order in which they may drive: each time the first one that nobody is left to yield to. */
function rightOrder(users) { const left = [...users], out = []; while (left.length) { const i = left.findIndex((a) => !left.some((b) => b !== a && yieldsTo(a, b))); if (i < 0) return null; out.push(left.splice(i, 1)[0]); } return out; }
/** The first in the chosen order that drives before someone it yields to. */
function firstMistake(order) { for (const [i, a] of order.entries()) { const b = order.slice(i + 1).find((x) => yieldsTo(a, x)); if (b) return { a, b }; } return null; }

const ACC = 1.75, TOP = 3.9;
/** How far one is after t seconds from standing still. */
const driven = (t, acc = ACC, top = TOP) => { if (t <= 0) return 0; const t1 = top / acc; return t < t1 ? 0.5 * acc * t * t : 0.5 * acc * t1 * t1 + top * (t - t1); };
/** How far from its line one is when it rolls in, and stops at the time `end`. */
const rolling = (t, end, brake = 2.1, v = 3.3) => { const left = end - t; if (left <= 0) return 0; const tb = v / brake; return -(left < tb ? 0.5 * brake * left * left : 0.5 * brake * tb * tb + v * (left - tb)); };
/** Where one stands when it is s past its line. */
function placeOf(u, s) { const c = COMES[u.from], d = -(LINE + u.v.front) + s; return { x: c.go[0] ? c.go[0] * d : c.at[0], y: c.go[1] ? c.go[1] * d : c.at[1], a: Math.atan2(c.go[1], c.go[0]) }; }
/** The ground it covers, with a margin. */
function boxOf(u, s, m = 0) { const p = placeOf(u, s), g = COMES[u.from].go, f = u.v.front + m, r = u.v.rear + m, w = u.v.hw + m, lo = (k, o) => (g[k] ? (g[k] > 0 ? o - r : o - f) : o - w), hi = (k, o) => (g[k] ? (g[k] > 0 ? o + f : o + r) : o + w); return [lo(0, p.x), lo(1, p.y), hi(0, p.x), hi(1, p.y)]; }
const meet = (p, q) => p[0] < q[2] && q[0] < p[2] && p[1] < q[3] && q[1] < p[3];
/** When b has left the way of a, counted from b's start. */
function clearAfter(a, b) { let t = 0; const lane = (() => { const g = COMES[a.from].go, c = COMES[a.from].at; return g[0] ? [-9, c[1] - a.v.hw - 0.12, 9, c[1] + a.v.hw + 0.12] : [c[0] - a.v.hw - 0.12, -9, c[0] + a.v.hw + 0.12, 9]; })(); while (t < 9 && !meet(boxOf(b, driven(t)), lane)) t += 0.02; while (t < 9 && meet(boxOf(b, driven(t)), lane)) t += 0.02; return t; }
/** The wrong choice played: a drives although it yields to b. When each starts, and when they are about to meet. */
function nearMiss(a, b) {
  let best = null;
  for (let wait = -0.9; wait <= 1.2; wait += 0.05) {
    const ta = Math.max(0, wait), tb = Math.max(0, -wait); let t = 0; while (t < 6 && !meet(boxOf(a, driven(t - ta), 0.07), boxOf(b, driven(t - tb), 0.07))) t += 1 / 120; if (t >= 6) continue;
    // The clearest picture: b is halfway across in front of a.
    const pa = placeOf(a, driven(t - ta)), pb = placeOf(b, driven(t - tb)), g = COMES[b.from].go, gone = (pa.x - pb.x) * g[0] + (pa.y - pb.y) * g[1], ga = COMES[a.from].go, front = (pb.x - pa.x) * ga[0] + (pb.y - pa.y) * ga[1] - a.v.front - b.v.hw, off = Math.abs(gone - 0.25 * b.v.front) + (front < -0.05 ? 4 : 0) + Math.abs(wait) * 0.1;
    if (!best || off < best.off) best = { off, ta, tb, t, at: [pa.x + ga[0] * (a.v.front + 0.05), pa.y + ga[1] * (a.v.front + 0.05)] };
  }
  return best;
}
/** The right order played: when each starts, and when all are through. */
function rightPlay(users) { const order = rightOrder(users), start = new Map(); let end = 0; for (const u of order) { let t = 0; for (const b of order) if (start.has(b) && yieldsTo(u, b)) t = Math.max(t, start.get(b) + clearAfter(u, b) - 0.35); if (order.indexOf(u) > 0) t = Math.max(t, start.get(order[order.indexOf(u) - 1]) + 0.5); start.set(u, t); end = Math.max(end, t + 2.3); } return { order, start, end }; }
