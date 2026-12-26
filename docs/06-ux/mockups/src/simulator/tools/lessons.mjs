// Takes lessons with the teacher, without drawing them, and fails when the teacher is wrong:
//
//   node tools/lessons.mjs [rondell] [dubbel] [danska] [--loud] [--seeds 60]
//
// A learner who drives by the book must come out where the teacher asked, with no remark, whatever the
// traffic, the exit, the lane and the amount of help. And who makes a mistake must hear about that
// one. With --seeds it tries that many kinds of traffic, and says which ones suit a lesson. It takes
// four lessons at a time.
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import { Learner } from '../page/learner.js';
import { SCENES, build } from '../page/scenes.js';
import { Lesson } from '../page/teacher.js';

/** Drives a lesson to its end, and tells what came of it. */
function drive(sc, task, how) {
  const L = new Lesson(sc, task),
    learner = new Learner(L, how),
    said = [];
  while (!L.done && L.t < 100) {
    learner.act();
    L.step(1 / 60);
    said.push(...L.events.splice(0));
  }
  return {
    done: L.done,
    took: L.took,
    to: L.to,
    asked: L.asked,
    why: L.turned?.why,
    moved: Boolean(L.moved),
    laps: L.laps,
    t: L.t,
    waited: L.waited,
    after: L.after,
    said: said.map((e) => `${e.t.toFixed(1)} ${e.kind === 'says' ? e.text : e.kind.toUpperCase()}`),
    rows: L.done ? L.rows() : [],
  };
}

if (!isMainThread) {
  const scenes = {};
  parentPort.on('message', ({ id, name, task, how }) => {
    scenes[name] ??= build(name);
    parentPort.postMessage({ id, ...drive(scenes[name], task, how) });
  });
} else {
  const args = process.argv.slice(2),
    loud = args.includes('--loud'),
    tries = args.includes('--seeds') && Number(args[args.indexOf('--seeds') + 1]),
    places = ['rondell', 'dubbel', 'danska'],
    chosen = args.filter((q) => places.includes(q)),
    jobs = [],
    waiting = new Map(),
    workers = Array.from({ length: 4 }, () => new Worker(new URL(import.meta.url)));
  let failures = 0;
  const LINE = {
      flow: /stoppar trafiken/,
      free: /Nu är det fritt/,
      lap: /ett varv till/,
    },
    said = (q, what) => q.said.some((line) => LINE[what].test(line));
  const next = (worker) => {
      const job = jobs.shift();
      if (job) worker.postMessage(job);
      else worker.idle = true;
    },
    /** Takes one lesson, and gives what came of it. */
    take = (name, task, how) =>
      new Promise((done) => {
        const id = waiting.size;
        waiting.set(id, done);
        jobs.push({ id, name, task, how });
        const worker = workers.find((q) => q.idle);
        if (worker) {
          worker.idle = false;
          next(worker);
        }
      }),
    report = (right, text) => {
      if (!right) failures += 1;
      console.log(`${right ? 'ok  ' : 'FAIL'} ${text}`);
    },
    remarks = (q) =>
      q.rows
        .filter((r) => r.grade !== 'good')
        .map((r) => `${r.id} ${r.grade}: ${r.text}`)
        .join(' '),
    grade = (q, id) => q.rows.find((r) => r.id === id)?.grade;
  for (const worker of workers) {
    worker.idle = true;
    worker.on('message', ({ id, ...result }) => {
      waiting.get(id)(result);
      next(worker);
    });
    worker.on('error', (error) => {
      throw error;
    });
  }

  await Promise.all(
    (chosen.length ? chosen : places).map(async (name) => {
      const sc = SCENES[name],
        plan = sc.place({}),
        exits = plan.exits('S'),
        lanes = plan.lanes > 1 ? [1, 0] : [0],
        seeds = tries ? Array.from({ length: tries }, (_, i) => i + 1) : sc.flow.seeds,
        tasks = seeds.flatMap((seed) =>
          exits.flatMap((to, i) =>
            lanes.map((lane) => ({ seed, to, lane, help: (seed + i + lane) % 3 })),
          ),
        ),
        /** By the book: out where the teacher asked, or where there was room, and nothing to remark on. */
        right = (q, { to }) =>
          q.done === 'out' &&
          (q.took === to || q.why === 'full') &&
          q.rows.every((r) => r.grade === 'good'),
        runs = await Promise.all(tasks.map(async (task) => ({ task, q: await take(name, task) })));
      if (tries) {
        // A lesson has something to wait for, but not for long, and there is room to change lanes.
        const good = seeds.filter((seed) => {
          const all = runs.filter((r) => r.task.seed === seed),
            waits = all.map((r) => r.q.waited);
          return (
            all.every(({ q, task }) => right(q, task) && q.t < 45) &&
            Math.max(...waits) < 13 &&
            waits.filter((w) => w > 1.5).length > all.length / 2 &&
            all.filter(({ q }) => q.why === 'full').length <= 1
          );
        });
        console.log(`${name}: ${good.length} of ${tries} suit a lesson: ${good.join(', ')}`);
        return;
      }
      const wrong = runs.filter(({ q, task }) => !right(q, task));
      for (const { q, task } of wrong) {
        console.log(
          `     ${name} ${JSON.stringify(task)}: ${q.done || 'never ends'} at ${q.took}. ${remarks(q)}`,
        );
        if (loud) console.log(`       ${q.said.join(' | ')}`);
      }
      const times = runs.map((r) => r.q.t);
      report(
        !wrong.length,
        `${name}: ${runs.length - wrong.length} of ${runs.length} lessons by the book without a remark, in ${Math.min(...times).toFixed(0)} to ${Math.max(...times).toFixed(0)} s`,
      );

      /** Those who make a mistake, what the teacher should say about it, and how many of them. */
      const two = plan.lanes > 1,
        mistakes = [
          [
            'stops a little over the line is not told off',
            { over: 1.1 },
            (q) => grade(q, 'yield') === 'good',
            0.95,
          ],
          // Who is lucky, so that nobody has to brake, hears nothing.
          [
            'drives in without looking hears of it',
            { blind: true },
            (q) => grade(q, 'yield') !== 'good',
            0.6,
          ],
          [
            'stops in the ring is told to go on',
            { stop: 6 },
            (q) => q.took === exits[0] || (said(q, 'flow') && grade(q, 'flow') !== 'good'),
            1,
          ],
          ['waits though it is free is told so', { dreams: 6 }, (q) => said(q, 'free'), 0.75],
          [
            'forgets the blinker goes round again',
            { mute: 1 },
            (q) => said(q, 'lap') && q.laps === 1 && q.done === 'out',
            1,
          ],
          [
            'blinks late hears of it',
            { exit: 3.6, first: 3 },
            (q) => grade(q, 'signal') === 'help',
            0.9,
          ],
          [
            'takes another exit hears of it',
            { takes: 2 },
            (q) => (grade(q, 'exit') === 'good') === (q.to === q.took),
            1,
          ],
          ...(two
            ? [
                [
                  'never changes lanes gets another exit',
                  { stays: true },
                  (q) => grade(q, 'lane') === 'good' || q.why,
                  1,
                ],
              ]
            : []),
        ];
      await Promise.all(
        mistakes.map(async ([what, how, seen, share]) => {
          const some = tasks.filter(
              (t, i) => (i + mistakes.findIndex((m) => m[0] === what)) % (two ? 5 : 3) === 0,
            ),
            all = await Promise.all(
              some.map(async (task) => ({ task, q: await take(name, { ...task, help: 1 }, how) })),
            ),
            missed = all.filter(({ q }) => !seen(q));
          report(
            missed.length <= all.length * (1 - share),
            `${name}: who ${what}, ${all.length - missed.length} of ${all.length}`,
          );
          if (loud)
            for (const { q, task } of missed) {
              console.log(
                `     ${JSON.stringify(task)}: ${q.done || 'never ends'} at ${q.took}. ${remarks(q)}`,
              );
              console.log(`       ${q.said.join(' | ')}`);
            }
        }),
      );
    }),
  );
  console.log(
    `${waiting.size} lessons, ${failures ? `${failures} failures` : 'and the teacher is right'}`,
  );
  process.exit(failures ? 1 : 0);
}
