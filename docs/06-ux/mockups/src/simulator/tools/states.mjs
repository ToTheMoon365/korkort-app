// Makes the design sheets of the page (S34) from the page itself:
//
//   node tools/states.mjs <address of the page> <folder> [page] [window] [ask]
//
// `page` is the page for each learner, `window` how the card opens to its scene and closes again, and
// `ask` a question to the simulator. First it takes the pictures, of an iPhone 15 (393 × 852) and twice as
// sharp. Time is counted in pictures, as in a film, so that every run gives the same ones. Then
// ../home/sheet.html lays them out, and the sheets s34-<name>.jpg stand beside them in the folder. They are
// JPEG, because a PNG of a world in 3D is four times as large.
import { mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { open } from './chrome.mjs';

const [address, folder, ...named] = process.argv.slice(2);
if (!folder) throw new Error('Name the address of the page and a folder for the pictures');
mkdirSync(folder, { recursive: true });

const HELD = "S.mode === 'held' && !S.away && !S.busy && !S.door && page.$('.hero.live')";
const OPEN = "S.away && !S.door && !S.busy && S.mode !== 'held' && cam.t === 1";
/** Opens the page for a learner, and gives what a chapter needs to act in it. */
async function visit(query) {
  const page = await open(`${address}?frame&film&${query}`, { width: 393, height: 852, scale: 2 });
  const run = async (seconds) => {
    for (let i = 0; i < Math.round(seconds * 30); i++) await page.js('frame(1 / 30)');
  };
  const until = async (expression) => {
    for (let i = 0; i < 1500; i++) {
      if (await page.js(`Boolean(${expression})`)) return;
      await page.js('frame(1 / 30)');
    }
    throw new Error(`Never true: ${expression}`);
  };
  const save = (name) => page.shot(join(folder, `${name}.jpg`), 93);
  const act = (what) => page.js(`void (${what})`);
  // The browser tells of a scroll with its next picture, which a page that stands still never draws.
  const scroll = (y) =>
    page.js(
      `(page.$('.scroll').scrollTop = ${y}, page.$('.scroll').dispatchEvent(new Event('scroll')))`,
    );
  const write = (q) =>
    page.js(
      `(() => { const e = document.querySelector('#q'); e.value = '${q}'; e.dispatchEvent(new Event('input')); })()`,
    );
  /** Answers the crossing, and waits for what the page says of it. */
  const answer = async (order) => {
    await page.js(`S.picked = ${JSON.stringify(order)}; DO.drive()`);
    await until("S.mode === 'judged'");
    await run(1.4);
  };
  const done = async () => {
    if (page.faults.length) throw new Error(page.faults.join('\n'));
    await page.close();
  };
  await until(HELD);
  await run(0.6);
  return { ...page, run, until, save, act, scroll, write, answer, done };
}
const RIGHT = ['taxi', 'you', 'truck'],
  WRONG = ['you', 'taxi', 'truck'];

const chapters = {
  async page() {
    const noah = await visit('me=noah');
    await noah.save('noah');
    await noah.done();
    for (const [name, order] of [
      ['elin-next', RIGHT],
      ['elin-again', WRONG],
    ]) {
      const elin = await visit('me=elin');
      await elin.act('DO.begin()');
      await elin.until(OPEN);
      await elin.answer(order);
      await elin.act('DO.home()');
      await elin.until(HELD);
      await elin.run(1);
      await elin.save(name);
      if (order === RIGHT) {
        await elin.scroll(9999);
        await elin.run(0.6);
        await elin.save('elin-end');
      }
      await elin.done();
    }
    const free = await visit('me=free');
    await free.save('free');
    // As if the three free situations were played.
    await free.act(
      "(['order', 'choice', 'stop'].forEach((kind) => page.used.add(page.of(kind))), page.reason = 'next', page.sit = page.next(page.sit, true), page.draw(), wake())",
    );
    await free.until(HELD);
    await free.run(0.6);
    await free.save('free-used');
    await free.done();
    const amina = await visit('me=amina');
    await amina.act("(page.sit = page.of('choice'), page.draw(), wake())");
    await amina.until(HELD);
    await amina.run(0.6);
    await amina.save('amina');
    await amina.done();
  },
  async window() {
    const noah = await visit('me=noah');
    await noah.save('open-0');
    await noah.act('DO.begin()');
    for (const [i, seconds] of [0.4, 0.2, 0.2].entries()) {
      await noah.run(seconds);
      await noah.save(`open-${i + 1}`);
    }
    await noah.until(OPEN);
    await noah.run(0.8);
    await noah.save('open-4');
    await noah.answer(RIGHT);
    await noah.save('close-0');
    await noah.act('DO.home()');
    for (const [i, seconds] of [0.4, 0.23].entries()) {
      await noah.run(seconds);
      await noah.save(`close-${i + 1}`);
    }
    await noah.until("page.$('.hero.done')");
    await noah.run(0.7);
    await noah.save('close-3');
    await noah.until(HELD);
    await noah.run(0.8);
    await noah.save('close-4');
    await noah.done();
  },
  async ask() {
    const noah = await visit('me=noah');
    await noah.act('DO.asking()');
    await noah.run(0.8);
    await noah.save('ask');
    await noah.write('Hur byter man körfält?');
    await noah.act('DO.ask()');
    await noah.run(0.6);
    await noah.save('ask-reads');
    await noah.until("document.querySelectorAll('.made .on').length === 2");
    await noah.run(0.3);
    await noah.save('ask-builds');
    await noah.until("S.mode === 'play'");
    await noah.run(1.6);
    await noah.save('ask-plays');
    await noah.act('DO.home()');
    await noah.until(HELD);
    await noah.scroll(9999);
    await noah.run(3);
    await noah.save('ask-saved');
    await noah.scroll(0);
    await noah.act('DO.asking()');
    await noah.run(0.5);
    await noah.write('Hur parkerar man i en backe?');
    await noah.act('DO.ask()');
    await noah.until("document.querySelector('#start.no')");
    await noah.run(0.4);
    await noah.save('ask-no');
    await noah.done();
    for (const [name, query, before] of [
      ['ask-writes', 'me=noah&keys=322', ''],
      ['ask-offline', 'me=noah&net=off', ''],
      ['ask-used', 'me=noah', 'page.me.scenes = 0'],
      ['ask-free', 'me=free', 'page.me.scenes = 0'],
      ['ask-one-way', 'me=elin&ways=ask', null],
    ]) {
      const it = await visit(query);
      if (before) await it.js(before);
      if (before !== null) await it.act('DO.asking()');
      if (name === 'ask-writes') await it.write('Hur byter man körf');
      await it.run(0.8);
      await it.save(name);
      await it.done();
    }
  },
};
const SHEETS = {
  page: ['simulator', 's34-simulator'],
  window: ['simulatorwindow', 's34-window'],
  ask: ['simulatorask', 's34-ask'],
};
/** Lays the pictures of a chapter out on its sheet. */
async function lay([view, name]) {
  const sheet = new URL('../../home/sheet.html', import.meta.url);
  sheet.search = new URLSearchParams({ view, from: pathToFileURL(resolve(folder)).href });
  const page = await open(sheet.href, {
    width: 1600,
    height: 1000,
    scale: 2,
    there:
      '[...document.images].every((i) => i.complete) && document.fonts.status === "loaded" && Boolean(document.body.dataset.size)',
  });
  const [width, height] = (await page.js('document.body.dataset.size')).split('x').map(Number);
  await page.pause(300);
  await page.shot(join(folder, `${name}.jpg`), 86, { width, height });
  await page.close();
}
const names = named.length ? named : Object.keys(chapters);
const next = async () => {
  for (let name = names.shift(); name; name = names.shift()) {
    await chapters[name]();
    await lay(SHEETS[name]);
    console.log(`${name}: ready`);
  }
};
await Promise.all([next(), next()]);
process.exit(0);
