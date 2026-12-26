// Runs every scene without drawing it, and fails when a rule is broken:
//
//   node tools/check.mjs [rondell] [dubbel] [korsning] [skola] [danska]
//
// Nobody may touch anybody, everyone must come through, every wrong order must end just before two
// touch, and the ways to a stop must be the ones that physics gives. tools/lessons.mjs tests what
// happens when the learner drives.
import {
  MEETINGS,
  SCENES,
  build,
  cornersOf,
  nearMiss,
  playOrder,
  stopping,
  touch,
} from '../page/scenes.js';
import { RULES, mistake, reason, together, why } from '../page/rules.js';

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
  if (scene.kind === 'order') for (const meet of Object.keys(MEETINGS)) order(meet);
  if (scene.kind === 'stop')
    for (const speed of [30, 40, 50])
      for (const road of ['dry', 'rain', 'snow'])
        for (const light of ['day', 'night'])
          for (const driver of ['fit', 'tired', 'phone'])
            for (const gap of [25, 35]) {
              const run = stopping(scene, scene.plan, { speed, road, light, driver, gap }),
                you = run.T.by.you,
                left = scene.line - (you.s + you.size.front - 70);
              report(
                left > 0.4 && run.stops === run.need <= gap && run.stops === (run.left === 0),
                `${name}: ${speed} km/h, ${road}, ${light}, ${driver}, ${gap} m: ${run.late.toFixed(0)} + ${run.react.toFixed(1)} + ${run.brake.toFixed(1)} m, ${run.stops ? 'stops' : `${run.left} km/h left`}, ends ${left.toFixed(1)} m before the child`,
              );
            }
}
/** Goes through every order in which those who meet in a crossing could drive. */
function order(meet) {
  const scene = build('korsning', { meet }),
    { duties: D, by, order: solution, plan } = scene,
    { rule } = MEETINGS[meet];
  report(
    solution && D.some((q) => q.rule === rule && (q.a === 'you' || q.b === 'you')),
    `${meet}: ${scene.facts} ${solution?.map((id) => reason(id, D, by, solution, plan.signs)).join(' ')} (${RULES[rule].title})`,
  );
  let right = 0;
  for (const list of orders(solution)) {
    const wrong = mistake(D, list, solution);
    if (!wrong) {
      right += 1;
      const run = playOrder(scene, plan, list),
        all = run.T.users.every((u) => u.gone || u.s > 70);
      report(
        !run.hit && all,
        `${meet}: ${list.join(', ')} is right, nobody touches, ${seconds(run)}`,
      );
      continue;
    }
    const run = nearMiss(scene, plan, wrong),
      meet_ = run && touch(cornersOf(run.T.by[wrong.a]), cornersOf(run.T.by[wrong.b]));
    report(run && !meet_, `${meet}: ${list.join(', ')} is wrong. ${why(wrong, by)}`);
  }
  report(right === (together(solution, D) ? 2 : 1), `${meet}: ${right} right`);
}
console.log(failures ? `${failures} failures` : 'Every scene is right');
process.exit(failures ? 1 : 0);
