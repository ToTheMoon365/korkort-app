// Draws the pictures of a film of the page, 30 for each second, one chapter at a time:
//
//   node tools/film.mjs <address of the page> <folder> <page|question|order|stop|weather|place>
//
// Then ffmpeg makes the film of the chapters, for example of one:
//
//   ffmpeg -framerate 30 -i <folder>/question/%05d.jpg -vf "scale=824:1784,format=yuv420p" -c:v libx264 -crf 20 -movflags +faststart question.mp4
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { open } from './chrome.mjs';

const [address, folder, chapter] = process.argv.slice(2);
const into = join(folder, chapter);
mkdirSync(into, { recursive: true });
const page = await open(`${address}?film&me=${chapter === 'page' ? 'noah' : 'elin'}`, {
  width: 412,
  height: 892,
  scale: 2,
});
let n = 0;
const next = async () => {
  await page.js('frame(1 / 30)');
  await page.shot(join(into, `${String(n++).padStart(5, '0')}.jpg`), 92);
};
/** Lets the film run for some seconds, or until something is true. */
const run = async (seconds) => {
  for (let i = 0; i < seconds * 30; i++) await next();
};
const until = async (expression, most = 40) => {
  for (let i = 0; !(await page.js(expression)); i++) {
    if (i > most * 30) throw new Error(`Never true: ${expression}`);
    await next();
  }
};
/** Shows a finger that touches a point, and then does what the touch does. */
const touch = async (point, act) => {
  await page.js(`(() => {
    const [x, y] = ${point}, d = document.createElement('div');
    d.style.cssText = 'position:absolute;width:52px;height:52px;margin:-26px;border-radius:26px;background:rgba(30,42,59,.28);box-shadow:0 0 0 2px rgba(255,255,255,.75);pointer-events:none;left:' + x + 'px;top:' + y + 'px';
    document.querySelector('#app').append(d);
    d.animate([{ opacity: 0, transform: 'scale(1.5)' }, { opacity: 1, transform: 'scale(1)', offset: 0.35 }, { opacity: 1, transform: 'scale(.86)', offset: 0.6 }, { opacity: 0, transform: 'scale(1.25)' }], { duration: 620, fill: 'forwards' });
  })()`);
  await run(0.34);
  await page.js(act);
  await run(0.3);
};
const tap = (selector) => {
  const it = `document.querySelector(${JSON.stringify(selector)})`;
  return touch(
    `(() => { const b = ${it}.getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; })()`,
    `${it}.click()`,
  );
};

/** Writes a question as a learner does, and sends it. */
const ask = async (text) => {
  await tap('[data-do=asking]');
  await run(0.7);
  for (const part of text) {
    await page.js(
      `(() => { const q = document.querySelector('#q'); q.value += ${JSON.stringify(part)}; q.dispatchEvent(new Event('input')); })()`,
    );
    await run(0.055);
  }
  await run(0.5);
  await tap('[data-do=ask]');
};
/** Touches those who meet, in an order, and lets them drive. */
const choose = async (...order) => {
  for (const id of order) {
    const at = `(() => { const v = A.by['${id}'].o.position.clone(); v.z = 0.8; v.project(w.cam); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; })()`;
    await touch(at, `pick(...${at})`);
  }
  await run(0.4);
  await tap('[data-do=drive]');
};

const chapters = {
  /** The card opens to its situation, the learner answers, and the card turns to the next one. */
  async page() {
    await until("S.mode === 'held' && !S.busy && document.querySelector('.hero.live')");
    await run(1.6);
    await tap('#home .low .btn');
    await until("S.mode === 'order' && cam.t === 1");
    await run(0.8);
    await choose('taxi', 'you', 'truck');
    await until("S.mode === 'judged'");
    await run(1.8);
    await tap('#step .btn[data-do=leave]');
    await until("S.mode === 'held' && !S.away && !S.busy");
    await run(2);
  },
  async question() {
    await run(1.2);
    await ask('Hur funkar en rondell?');
    await until('S.step === 1');
    await tap('[data-view=seat]');
    await until('S.step === 3');
    await tap('[data-view=above]');
    await until("S.mode === 'end'");
    await run(1.6);
  },
  async place() {
    await run(0.8);
    await tap('[data-do=road]');
    await run(1);
    await tap('#road [data-play]');
    await until('S.step === 3');
    await run(3.2);
  },
  async order() {
    await page.js("DO.asking(); void ask('korsning')");
    await until("S.mode === 'order' && cam.t === 1");
    await run(0.8);
    await choose('you', 'taxi', 'truck');
    await until("S.mode === 'judged'");
    await run(2.2);
    await tap('[data-do=solve]');
    await tap('[data-view=seat]');
    await until("S.mode === 'judged'");
    await run(2.8);
  },
  async stop() {
    await page.js("DO.asking(); void ask('skola')");
    await until("S.mode === 'stopWait'");
    await run(1.8);
    await tap('[data-do=yes]');
    await until("S.mode === 'judged'");
    await run(3);
    await tap('[data-speed="30"]');
    await until("S.mode === 'judged'");
    await run(2.6);
  },
  async weather() {
    await page.js("void ready({ scene: 'skola', kind: 'stop' })");
    await until("S.name === 'skola' && !S.busy");
    await page.js(
      "Object.assign(S, { away: true, mode: 'still', t: 0.4, view: 'seat' }); page.el.classList.add('away'); setCam('seat')",
    );
    for (const [light, kind] of [
      ['day', 'rain'],
      ['day', 'snow'],
      ['dusk', 'dry'],
      ['night', 'rain'],
    ]) {
      await page.js(`S.light = '${light}'; S.kind = '${kind}'; w.weather('${kind}', '${light}')`);
      await page.js('window.from = S.clock; S.t = 0');
      for (let i = 0; i < 54; i++) {
        await page.js('S.t = Math.min(2.1, S.t + 1 / 30)');
        await next();
      }
    }
  },
};
await chapters[chapter]();
console.log(`${chapter}: ${n} pictures, ${(n / 30).toFixed(1)} s`);
if (page.faults.length) console.log(page.faults.join('\n'));
await page.close();
process.exit(0);
