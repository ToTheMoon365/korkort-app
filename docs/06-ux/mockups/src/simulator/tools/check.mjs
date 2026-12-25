// Runs every scene without drawing it, and fails when a rule is broken:
//
//   node tools/check.mjs [rondell] [dubbel] [korsning] [skola] [danska]
//
// Nobody may touch anybody, everyone must come through, every wrong order must end just before two
// touch, and the ways to a stop must be the ones that physics gives. When the learner drives, the
// traffic of every seed must hold back who does not look and let through who waits for room.
import { busy, fair } from '../page/flow.js';
import {
  SCENES,
  build,
  cornersOf,
  mistake,
  nearMiss,
  playOrder,
  stopping,
  touch,
} from '../page/scenes.js';
import { Traffic } from '../page/traffic.js';

let failures = 0;
const report = (right, text) => {
  if (!right) failures += 1;
  console.log(`${right ? 'ok  ' : 'FAIL'} ${text}`);
};
const orders = (list) =>
  list.length < 2
    ? [list]
    : list.flatMap((first, i) =>
        orders(list.filter((_, k) => k !== i)).map((rest) => [first, ...rest]),
      );
/**
 * Drives as a learner may do: takes some time to react, lets the first rooms go by, or stops in the
 * middle of the roundabout. Never drives in while someone is in the way. Tells what went wrong.
 */
function learner(scene, seed, { late, skip = 0, stop = 0 }) {
  const T = new Traffic(busy(scene, scene.plan, seed)),
    me = T.by.you,
    mine = me.gates,
    [ring] = mine;
  let since = 0,
    seen = 0,
    halt = stop,
    press = true;
  me.gates = [];
  me.behind = ring.at + 0.3;
  me.foot = (_, u, a) => (press ? a : -4.2);
  while (T.t < 75) {
    const nose = me.s + me.size.front,
      gate = [...mine].sort((a, b) => a.at - b.at).find((g) => g.at > nose - 0.1),
      left = gate ? gate.at - nose : 99,
      free = !gate || !T.free(me, gate);
    if (free && since === 0 && gate === ring && left < 3) seen += 1;
    since = free ? since + 1 / 60 : 0;
    const go = me.v > 1.5 || gate !== ring ? free : since > late && seen > skip;
    press = left > (me.v * me.v) / 8.4 + 1.6 || go;
    if (halt > 0 && me.s > me.way.enter + 3) {
      press = false;
      if (me.v < 0.1) halt -= 1 / 60;
    }
    T.step(1 / 60);
    // The page judges at each line, and must agree that the way was free.
    const past = mine.find((g) => nose <= g.at + 0.3 && me.s + me.size.front > g.at + 0.3),
      other = past && T.free({ ...me, s: me.s - 0.3 }, past, true);
    if (other)
      return `the page would say that ${other.id} was first, at ${T.t.toFixed(1)} s, ${me.v.toFixed(1)} m/s`;
    const hit = T.crash(0);
    if (hit) return `${hit.map((u) => u.id).join(' and ')} touch at ${T.t.toFixed(1)} s`;
    if (scene.until(T)) return null;
  }
  return 'never comes through';
}
const seconds = (run) => `${((run.frames.length - 1) / 30).toFixed(1)} s`;

const named = process.argv.slice(2);
for (const name of named.length ? named : Object.keys(SCENES)) {
  const scene = build(name);
  if (scene.kind === 'explain') {
    const { run, steps } = scene;
    report(!run.hit, `${name}: ${seconds(run)}, nobody touches`);
    report(
      steps.every((step, i) => i === 0 || step.at > steps[i - 1].at + 1.5),
      `${name}: the steps come one by one, at ${steps.map((s) => s.at.toFixed(1)).join(', ')} s`,
    );
    const you = run.T.by.you;
    report(you.s > you.way.zebraOut, `${name}: you come out of the roundabout`);
    for (const seed of scene.flow.seeds) {
      const { faults, waited, careless, room } = fair(scene, scene.plan, seed);
      report(
        !faults.length,
        `${name}, traffic ${seed}: ${faults.join(', ') || `who looks waits ${waited.toFixed(1)} s, who does not meets ${careless}, and there is room ${room.length} times`}`,
      );
      for (const how of [{ late: 0.9 }, { late: 0.4, skip: 1 }, { late: 0.2, stop: 1.5 }]) {
        const wrong = learner(scene, seed, how);
        if (wrong) report(false, `${name}, traffic ${seed}, ${JSON.stringify(how)}: ${wrong}`);
      }
    }
  }
  if (scene.kind === 'order') {
    let right = 0;
    for (const order of orders(scene.order)) {
      const wrong = mistake(scene, order);
      if (!wrong) {
        right += 1;
        const run = playOrder(scene, scene.plan, order);
        report(!run.hit, `${name}: ${order.join(', ')} is right, and nobody touches`);
        continue;
      }
      const run = nearMiss(scene, scene.plan, wrong);
      const meet = run && touch(cornersOf(run.T.by[wrong.a]), cornersOf(run.T.by[wrong.b]));
      report(
        run && !meet,
        `${name}: ${order.join(', ')} is wrong, ${wrong.a} yields to ${wrong.b}, and it stops before they touch`,
      );
    }
    report(right === 1, `${name}: one order is right`);
  }
  if (scene.kind === 'stop') {
    for (const speed of [30, 40, 50]) {
      for (const kind of ['dry', 'rain', 'snow']) {
        const run = stopping(scene, scene.plan, speed, kind);
        const you = run.T.by.you;
        const gap = scene.line - (you.s + you.size.front - 70);
        report(
          gap > 0.3 && run.stops === run.need < scene.gap - 0.4,
          `${name}: ${speed} km/h, ${kind}: ${run.react.toFixed(1)} + ${run.brake.toFixed(1)} m, ${run.stops ? 'stops' : `${run.left} km/h left`}, ends ${gap.toFixed(1)} m before the child`,
        );
      }
    }
  }
}
console.log(failures ? `${failures} failures` : 'Every scene is right');
process.exit(failures ? 1 : 0);
