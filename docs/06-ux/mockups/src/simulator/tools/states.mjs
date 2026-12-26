// Makes the design sheets of the page (S34) and of the situations (S36) from the page itself:
//
//   node tools/states.mjs <address of the page> <folder> [names]
//
// `page` is the page for each learner, `window` how the card opens to its scene and closes again, and
// `ask` a question to the simulator. Of the situations, `order` is who drives first, `drive` the learner
// who drives with the teacher, `stop` the way to a stop, `round` a round of five with its end (S44), and
// `calm` the scene that explains, the light and the weather, and the list without a scene that moves.
//
// First it takes the pictures, of an iPhone 15 (393 × 852) and twice as sharp. Time is counted in
// pictures, as in a film, so that every run gives the same ones. Then ../home/sheet.html lays them out,
// and the sheets s34-<name>.jpg and s36-<name>.jpg stand beside them in the folder. They are JPEG, because
// a PNG of a world in 3D is four times as large.
import { mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { open } from './chrome.mjs';

const [address, folder, ...named] = process.argv.slice(2);
if (!folder) throw new Error('Name the address of the page and a folder for the pictures');
mkdirSync(folder, { recursive: true });

const HELD = "S.mode === 'held' && !S.away && !S.busy && !S.door && page.$('.hero.live')";
const OPEN = "S.away && !S.door && !S.busy && S.mode !== 'held' && cam.t === 1";
const ASKS =
    "['order', 'stopWait', 'still', 'live'].includes(S.mode) && !S.door && !S.busy && !document.querySelector('#step.turns') && cam.t === 1 && (S.mode !== 'live' || !document.querySelector('.drive.hide'))",
  JUDGED = "S.mode === 'judged' && !live && S.sheet === 'step' && cam.t === 1";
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
    await page.js(`S.picked = ${order ? JSON.stringify(order) : '[...sc.order]'}; DO.drive()`);
    await until("S.mode === 'judged' && S.sheet === 'step'");
    await run(1.4);
  };
  /** A tap on what the page has, as a finger does it. */
  const tap = (selector) => page.js(`document.querySelector(${JSON.stringify(selector)}).click()`);
  /** Until a situation asks, or lets the learner drive. */
  const asks = async () => {
    await until(ASKS);
    await run(0.7);
  };
  /** Until something holds, and a picture of it a moment later. */
  const when = async (holds, name, after = 0.35) => {
    await until(holds);
    await run(after);
    await save(name);
  };
  /**
   * On to the next situation of the round, and its name. What was missed comes back after two others, so
   * the pictures go by the name, and `again` answers the ones that come back.
   */
  const following = async (again) => {
    for (;;) {
      await tap('[data-do=next]');
      await until(`S.mode === 'ended' || (${ASKS})`);
      if (await page.js("S.mode === 'ended'")) return null;
      await run(0.7);
      if (!(await page.js('Boolean(S.round.now.again)'))) return page.js('S.round.now.sit.id');
      await again();
    }
  };
  const done = async () => {
    if (page.faults.length) throw new Error(page.faults.join('\n'));
    await page.close();
  };
  await until(HELD);
  await run(0.6);
  return {
    ...page,
    run,
    until,
    save,
    act,
    scroll,
    write,
    answer,
    tap,
    asks,
    when,
    following,
    done,
  };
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
/** The situations (S36). Each one begins as the learner begins it, from the page or in the round before it. */
Object.assign(chapters, {
  async order() {
    const elin = await visit('me=elin');
    await elin.tap('[data-kind=order]');
    await elin.asks();
    await elin.save('order-1');
    await elin.act("(DO.number('you'), DO.number('taxi'))");
    await elin.run(0.3);
    await elin.save('order-2');
    await elin.answer(WRONG);
    await elin.save('order-3');
    await elin.tap('[data-do=solve]');
    await elin.run(2.2);
    await elin.save('order-4');
    await elin.until(JUDGED);
    await elin.run(1.4);
    await elin.save('order-5');
    for (
      let name = await elin.following(elin.answer);
      name;
      name = await elin.following(elin.answer)
    ) {
      const order = name === 'left' ? ['taxi', 'you', 'bus'] : null;
      await elin.save(`order-${name}`);
      if (name === 'give') {
        await elin.act("look('seat')");
        await elin.run(1.8);
        await elin.save('order-seat');
        await elin.act("DO.number('bus')");
        await elin.run(0.8);
        await elin.save('order-seat-turned');
        await elin.act("look('above')");
        await elin.run(1.6);
      }
      await elin.answer(order);
      await elin.save(`order-${name}-end`);
      if (order) {
        await elin.tap('[data-do=solve]');
        await elin.until(JUDGED);
      }
    }
    await elin.done();
  },
  async drive() {
    // By the book, with the teacher beside all the way.
    const noah = await visit('me=noah');
    await noah.act(
      "(S.kind = 'dry', enter({ ...page.of('choice'), seed: 5 }, page.$('.first .pic')))",
    );
    await noah.asks();
    await noah.save('drive-1');
    await noah.act('drives()');
    await noah.when("live.line?.id === 'walk'", 'drive-2');
    await noah.when("live.line?.id === 'wait'", 'drive-3');
    await noah.act("(live.going = false, look('seat'))");
    await noah.run(1.9);
    await noah.save('drive-4');
    await noah.act("(live.going = true, look('above'))");
    await noah.when("live.line?.id === 'signal' && live.signal !== 1", 'drive-5', 0.15);
    await noah.until(JUDGED);
    await noah.run(1.4);
    await noah.save('drive-6');
    await noah.done();
    const lanes = { scene: 'dubbel', kind: 'choice', id: 'lanes', line: '' };
    for (const [name, sit, how, moments] of [
      [
        'lanes',
        { ...lanes, seed: 9, to: 'W' },
        { blind: true },
        [
          ["live.line?.id === 'lane'", 'drive-lane'],
          ["live.line?.id === 'beside'", 'drive-beside'],
        ],
      ],
      [
        'flow',
        { scene: 'rondell', kind: 'choice', id: 'roundabout', seed: 5, to: 'W' },
        { stop: 6 },
        [["live.line?.id === 'flow' && live.where === 'ring'", 'drive-flow', 1.7]],
      ],
      [
        'stopped',
        { scene: 'rondell', kind: 'choice', id: 'roundabout', seed: 3, to: 'W' },
        { blind: true },
        [["live.line?.id === 'stop'", 'drive-stop', 0.3]],
      ],
    ]) {
      const it = await visit('me=noah');
      await it.act(`enter(${JSON.stringify(sit)}, page.$('.first .pic'), 'roundabout')`);
      await it.asks();
      await it.act(`drives(${JSON.stringify(how)})`);
      for (const [holds, file, after] of moments) await it.when(holds, file, after);
      await it.until(JUDGED);
      await it.run(1.4);
      await it.save(`drive-${name}-end`);
      if (name === 'stopped') {
        await it.tap('[data-see]');
        await it.until('S.mark');
        await it.run(0.4);
        await it.save('drive-again');
      }
      await it.done();
    }
  },
  async stop() {
    const elin = await visit('me=elin');
    await elin.tap('[data-kind=stop]');
    await elin.until("S.mode === 'stopAsk' && !S.door");
    await elin.run(0.5);
    await elin.save('stop-1');
    await elin.asks();
    await elin.save('stop-2');
    await elin.act("look('seat')");
    await elin.run(1.9);
    await elin.save('stop-3');
    await elin.act("look('above')");
    await elin.run(1.6);
    await elin.act('DO.yes()');
    await elin.until(JUDGED);
    await elin.run(1.2);
    await elin.save('stop-4');
    await elin.tap('[data-fact=speed]');
    await elin.run(0.3);
    await elin.save('stop-5');
    await elin.tap('[data-set="speed:40"]');
    await elin.until(JUDGED);
    await elin.run(1.2);
    await elin.save('stop-6');
    const says = async () => {
      await elin.act('DO[S.run.stops ? "yes" : "no"]()');
      await elin.until(JUDGED);
    };
    for (let name = await elin.following(says); name; name = await elin.following(says)) {
      await elin.save(`stop-${name}`);
      if (name === 'phone') await elin.act('DO.yes()');
      else await says();
      await elin.until(JUDGED);
      await elin.run(1.2);
      await elin.save(`stop-${name}-end`);
    }
    await elin.done();
  },
  async round() {
    const elin = await visit('me=elin');
    await elin.scroll(430);
    await elin.run(0.6);
    await elin.save('round-0');
    await elin.tap('[data-kind=order]');
    await elin.asks();
    await elin.answer();
    await elin.save('round-1');
    await elin.tap('[data-do=next]');
    await elin.run(0.95);
    await elin.save('round-2');
    await elin.asks();
    await elin.answer(['you', 'truck', 'bus']);
    await elin.tap('[data-do=solve]');
    await elin.until(JUDGED);
    for (let i = 0; i < 9; i++) {
      await elin.tap('[data-do=next]');
      await elin.until(`S.mode === 'ended' || (${ASKS})`);
      if (await elin.js("S.mode === 'ended'")) break;
      await elin.run(0.6);
      if (await elin.js('Boolean(S.round.now.again)')) await elin.save('round-3');
      await elin.answer();
      if (await elin.js('S.round.last')) await elin.save('round-4');
    }
    await elin.run(1.2);
    await elin.save('round-5');
    await elin.js(
      "(() => { const e = document.querySelector('#end .scroll'); e.scrollTop = 9999; e.onscroll(); })()",
    );
    await elin.run(0.5);
    await elin.save('round-6');
    await elin.tap('#end [data-do=done].btn');
    await elin.until(HELD);
    await elin.scroll(430);
    await elin.run(1);
    await elin.save('round-7');
    await elin.done();
    // Who leaves in the middle, and the wording of the law.
    const noah = await visit('me=noah');
    await noah.tap('[data-kind=stop]');
    await noah.asks();
    await noah.act('DO.yes()');
    await noah.until(JUDGED);
    await noah.tap('[data-law]');
    await noah.run(0.7);
    await noah.save('round-law');
    await noah.tap('[data-do=read]');
    await noah.run(0.5);
    await noah.tap('.top [data-do=leave]');
    await noah.until("S.mode === 'ended'");
    await noah.run(1);
    await noah.save('round-left');
    await noah.done();
  },
  async calm() {
    const noah = await visit('me=noah');
    await noah.act(
      "enter({ scene: 'rondell', kind: 'explain' }, page.$('.first .pic'), 'roundabout')",
    );
    await noah.until("S.mode === 'play' && S.step === 1");
    await noah.run(1.4);
    await noah.save('calm-1');
    await noah.until("S.mode === 'end'");
    await noah.run(0.8);
    await noah.save('calm-2');
    await noah.act('DO.weather()');
    await noah.run(0.4);
    await noah.tap('[data-v=night]');
    await noah.tap('[data-v=rain]');
    await noah.run(0.8);
    await noah.save('calm-3');
    await noah.done();
    const list = await visit('me=noah&list');
    await list.tap('[data-kind=order]');
    await list.asks();
    await list.tap('[data-pick=taxi]');
    await list.run(0.3);
    await list.save('list-1');
    await list.act('S.round = null');
    await list.act('DO.home()');
    await list.until(HELD);
    await list.tap('[data-kind=choice]');
    await list.asks();
    await list.save('list-2');
    await list.tap('[data-move="0"]');
    await list.until(JUDGED);
    await list.run(0.8);
    await list.save('list-3');
    await list.done();
  },
});
const SHEETS = {
  page: ['simulator', 's34-simulator'],
  window: ['simulatorwindow', 's34-window'],
  ask: ['simulatorask', 's34-ask'],
  order: ['simulatororder', 's36-order'],
  drive: ['simulatordrive', 's36-drive'],
  stop: ['simulatorstop', 's36-stop'],
  round: ['simulatorround', 's36-round'],
  calm: ['simulatorcalm', 's36-calm'],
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
