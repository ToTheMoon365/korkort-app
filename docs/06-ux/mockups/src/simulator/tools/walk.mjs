// Walks through the page as a learner does, checks what it answers and saves the pictures:
//
//   node tools/walk.mjs <address of the page> <folder> [rondell] [dubbel] [korsning] [skola] [danska]
//
// It walks two scenes at a time, or only those that are named.
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { open } from './chrome.mjs';

const [address, folder, ...named] = process.argv.slice(2);
if (!folder) throw new Error('Name the address of the page and a folder for the pictures');
mkdirSync(folder, { recursive: true });

/** Drives by the rules: lets go of the pedal while someone is in the way, and holds it when it is free. */
const BY_THE_RULES = `window.driver = setInterval(() => {
  if (!live || live.done) return clearInterval(driver);
  const { T, me } = live, nose = me.s + me.size.front;
  const gate = [...me.mine].sort((a, b) => a.at - b.at).find((g) => g.at > nose - 0.1);
  const room = gate && gate.at - nose, stop = (me.v * me.v) / 8.4 + 1.6;
  press(!(gate && room < stop && T.free(me, gate)));
}, 30)`;
const RIGHT = 'rgb(22, 101, 52)';

const walks = {
  async rondell({ page, save, expect }) {
    await page.until("S.mode === 'play'");
    for (const step of [0, 1, 2, 3, 4]) {
      await page.until(`S.step === ${step} && cam.t === 1`);
      await page.pause(500);
      await save(`step-${step + 1}`);
    }
    await page.until("S.mode === 'end' && cam.t === 1");
    await save('your-turn');
    await page.tap('[data-do=try]');
    await page.js('press(true)');
    await page.until("S.mode === 'judged'");
    await page.pause(1700);
    await save('wrong');
    await expect('Inte riktigt', 'who drives without looking is told so');
    await page.tap('[data-do=try]');
    await page.js(BY_THE_RULES);
    await page.until("S.mode === 'judged'", 60000);
    await page.pause(600);
    await save('right');
    await expect('Rätt', 'who drives by the rules comes through');
  },
  async korsning({ page, save, expect }) {
    await page.until("S.mode === 'order' && cam.t === 1");
    await save('question');
    const choose = async (id) => {
      const at = await page.js(
        `(() => { const v = A.by['${id}'].o.position.clone(); v.z = 0.8; v.project(w.cam); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; })()`,
      );
      await page.js(`pick(${at[0]}, ${at[1]})`);
      await page.pause(150);
    };
    for (const id of ['you', 'taxi', 'truck']) await choose(id);
    await page.pause(500);
    await save('chosen');
    await page.tap('[data-do=drive]');
    await page.until("S.mode === 'judged'");
    await page.pause(500);
    await save('wrong');
    await expect('Inte riktigt', 'a wrong order is told so');
    await page.tap('[data-do=solve]');
    await page.pause(2300);
    await save('the-taxi-first');
    await page.until("S.mode === 'judged'");
    await page.pause(1800);
    await save('right');
    await expect('Rätt', 'the right order comes through');
  },
  async skola({ page, save, expect }) {
    await page.until("S.mode === 'stopAsk'");
    await page.pause(1500);
    await save('on-the-way');
    await page.until("S.mode === 'stopWait'");
    await page.pause(600);
    await save('question');
    await page.tap('[data-do=yes]');
    await page.pause(1300);
    await save('the-child');
    await page.until("S.mode === 'judged'");
    await page.pause(1800);
    await save('wrong');
    await expect('Inte riktigt', '50 km/h does not stop in 20 metres');
    await page.tap('[data-speed="30"]');
    await page.until("S.mode === 'judged'");
    await page.pause(1800);
    await save('30');
    await expect('Du hinner stanna', '30 km/h does');
    await page.tap('[data-do=weather]');
    await page.pause(600);
    await page.tap('[data-v=snow]');
    await page.pause(700);
    await save('weather');
    await page.tap('#weather .btn');
    await page.pause(2300);
    await save('snow');
    await page.until("S.mode === 'judged'");
    await page.pause(1800);
    await save('30-in-snow');
    await expect('Du hinner inte stanna', '30 km/h on snow does not');
  },
};
walks.dubbel = async (tools) => {
  const { page } = tools;
  await page.until("S.mode === 'play'");
  for (const step of [0, 1, 2, 3]) {
    await page.until(`S.step === ${step} && cam.t === 1`);
    await page.pause(900);
    await tools.save(`step-${step + 1}`);
  }
  await page.until("S.mode === 'end' && cam.t === 1");
  await tools.save('your-turn');
  await page.tap('[data-do=try]');
  await page.js(BY_THE_RULES);
  await page.until("S.mode === 'judged'", 60000);
  await page.pause(600);
  await tools.save('right');
  await tools.expect('Rätt', 'who drives by the rules comes through');
};

walks.danska = walks.rondell;

let failures = 0;
async function walk(name) {
  const page = await open(address);
  let n = 0;
  const save = (what) => page.shot(join(folder, `${name}-${++n}-${what}.jpg`));
  const expect = async (title, text) => {
    const said = await page.js("document.querySelector('#step h2').textContent.trim()");
    const green =
      (await page.js("getComputedStyle(document.querySelector('.verdict')).color")) === RIGHT;
    const right = said === title && green === /^(Rätt|Du hinner stanna)$/.test(title);
    if (!right) failures += 1;
    console.log(
      `${right ? 'ok  ' : 'FAIL'} ${name}: ${text}${right ? '' : `, but it says "${said}"`}`,
    );
  };
  try {
    if (name === 'rondell') await save('start');
    await page.js(`ask('${name}')`);
    await walks[name]({ page, save, expect });
    await page.tap('[data-do=home]');
    await page.until("S.mode === 'home' && S.sheet === 'start'");
    if (page.faults.length) throw new Error(page.faults.join('\n'));
    console.log(
      `ok   ${name}: closes, and nothing went wrong, ${await page.js('S.fps')} pictures a second`,
    );
  } catch (error) {
    failures += 1;
    console.log(`FAIL ${name}: ${error.message}`);
  }
  await page.close();
}
const names = named.length ? named : ['rondell', 'dubbel', 'korsning', 'skola', 'danska'];
const next = async () => {
  for (let name = names.shift(); name; name = names.shift()) await walk(name);
};
await Promise.all([next(), next()]);
process.exit(failures ? 1 : 0);
