const fs = require('fs'), vm = require('vm'); const code = ['geo.js', 'vehicles3d.js', 'world.js', 'traffic.js'].map((f) => fs.readFileSync(__dirname + '/' + f, 'utf8')).join('\n');
vm.runInThisContext(code + `
const du = { id: 'du', from: 'S', v: car('#4d8fd6') }, tx = { id: 'taxi', from: 'E', v: taxi() }, tr = { id: 'truck', from: 'W', v: truck() }, cy = { id: 'cyclist', from: 'E', v: cyclist() }, bu = { id: 'bus', from: 'W', v: bus() };
for (const set of [[du, tx, tr], [du, cy, bu]]) {
  console.log('right:', rightOrder(set).map((u) => u.id).join(', ')); const p = rightPlay(set); console.log(' starts', [...p.start].map(([u, t]) => u.id + ' ' + t.toFixed(2)).join(', '), 'end', p.end.toFixed(2));
  // Nobody may touch anybody in the right order.
  let worst = 9; for (let t = 0; t < p.end; t += 1 / 60) for (const a of set) for (const b of set) if (a !== b && meet(boxOf(a, driven(t - p.start.get(a)), 0.02), boxOf(b, driven(t - p.start.get(b)), 0.02))) worst = Math.min(worst, t); console.log(' touches in the right order:', worst === 9 ? 'none' : worst.toFixed(2));
  const perm = (l) => l.length < 2 ? [l] : l.flatMap((x, i) => perm([...l.slice(0, i), ...l.slice(i + 1)]).map((r) => [x, ...r]));
  for (const o of perm(set)) { const m = firstMistake(o); if (!m) { console.log(' ', o.map((u) => u.id).join(', '), '-> right'); continue; } const n = nearMiss(m.a, m.b); console.log(' ', o.map((u) => u.id).join(', '), '->', m.a.id, 'drives before', m.b.id, 'starts', n.ta.toFixed(2), n.tb.toFixed(2), 'stops at', n.t.toFixed(2), 'near', n.at.map((x) => x.toFixed(2)).join(',')); }
}
const four = ['S', 'E', 'N', 'W'].map((from) => ({ id: from, from, v: car('#ffffff') })); console.log('four ways at once:', rightOrder(four));
`);
