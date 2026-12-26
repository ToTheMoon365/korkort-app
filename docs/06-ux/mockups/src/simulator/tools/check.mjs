// Runs every scene without drawing it, and fails when a rule is broken:
//
//   node tools/check.mjs [rondell] [dubbel] [korsning] [skola] [danska]
//
// Nobody may touch anybody, everyone must come through, every wrong order must end just before two
// touch, and the ways to a stop must be the ones that physics gives. tools/lessons.mjs tests what
// happens when the learner drives.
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
