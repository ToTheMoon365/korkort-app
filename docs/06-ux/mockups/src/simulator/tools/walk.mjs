// Walks through the page as a learner does, checks what it answers and saves the pictures:
//
//   node tools/walk.mjs <address of the page> <folder> [names]
//
// The scenes are rondell, dubbel, korsning, skola and danska, asked for in the learner's own words. The
// walks of the page (S34) are card, again, early, rows, own and free, and hands drives a lesson with two
// fingers and with a keyboard. It walks two at a time, or only those that are named.
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { open } from './chrome.mjs';

const [address, folder, ...named] = process.argv.slice(2);
if (!folder) throw new Error('Name the address of the page and a folder for the pictures');
mkdirSync(folder, { recursive: true });

/** Lets someone drive the lesson, by the book or with a mistake, and waits for what the teacher says of it. */
const lesson = async (page, how = {}, fast = true) => {
  await page.until("S.mode === 'live'");
  await page.js(`drives(${JSON.stringify(how)})`);
  if (fast) await page.js('for (let i = 0; i < 4000 && !live.done; i++) live.step(1 / 30)');
  await page.until("S.mode === 'judged' && S.sheet === 'step'", 60000);
  await page.pause(1200);
};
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
    await lesson(page, { blind: true });
    await save('stopped');
    await expect('Jag bromsade', 'the teacher brakes for who drives without looking');
    await page.tap('[data-see]');
    await page.until("S.mode === 'review' && S.mark");
    await save('again');
    await page.until('S.t === S.review.to');
    await page.tap('[data-do=seen]');
    await page.until("S.mode === 'judged'");
    await page.pause(500);
    await page.tap('[data-do=try]');
    await lesson(page, {}, false);
    await save('good');
    await expect('Bra kört', 'who drives by the book is told so');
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
  await lesson(page, { stays: true });
  await tools.save('stayed');
  await tools.expect('Bra, med lite hjälp', 'who stays in the wrong lane gets another exit');
  await page.tap('[data-do=try]');
  await lesson(page, {}, false);
  await tools.save('good');
  await tools.expect('Bra kört', 'who changes lanes in time is told so');
};

walks.danska = walks.rondell;

// ---------------------------------------------------------------- the page and its card
const HELD = "S.mode === 'held' && !S.away && !S.busy && !S.door";
/** Answers the situation that is open, right or wrong, and waits for the verdict. */
const answer = async (page, right) => {
  const mode = await page.js('S.mode');
  if (mode === 'order') {
    const order = right ? ['taxi', 'you', 'truck'] : ['you', 'taxi', 'truck'];
    await page.js(`S.picked = ${JSON.stringify(order)}; DO.drive()`);
  } else if (mode === 'live') await lesson(page, right ? {} : { blind: true });
  else {
    await page.until("S.mode === 'stopWait'");
    await page.pause(500);
    await page.tap(right ? '[data-do=no]' : '[data-do=yes]');
  }
  await page.until("S.mode === 'judged'", 60000);
  await page.pause(500);
};
/** What the page says now: the card's words, the numbers and whether the world is seen in the window. */
const page_ = (page) =>
  page.js(`(() => {
    const q = (s) => document.querySelector('#home ' + s), hero = q('.hero');
    return {
      why: q('.words small').textContent, asks: q('.words b').textContent, id: window.page.sit.id,
      sum: q('.sum')?.textContent, live: hero.classList.contains('live'), locked: hero.classList.contains('locked'),
      button: q('.low .btn').textContent, own: [...document.querySelectorAll('#home .mine b')].map((b) => b.textContent),
      clip: q('.scroll').parentNode.style.clipPath,
    };
  })()`);
const begin = async (page) => {
  await page.tap('#home .low .btn');
  await page.until('S.away && !S.door && cam.t === 1');
};
const back = async (page) => {
  await page.tap('[data-do=leave]');
  await page.until(HELD);
  await page.pause(500);
};
const pages = {
  /** Three right answers in a row: each counts, and the card moves on to another kind. */
  async card({ page, save, is }) {
    await save('first');
    for (const [n, next] of [
      [1, 'school'],
      [2, 'roundabout'],
      [3, 'crossing-snow'],
    ]) {
      await begin(page);
      await page.pause(300);
      await save('open');
      await answer(page, true);
      await save('right');
      await back(page);
      await save('next');
      const now = await page_(page);
      is(now.sum, `${n} av 34`, `answer ${n} counts`);
      is(now.id, next, `the card goes on to ${next}`);
      is(now.why, 'Nästa situation', 'and says so');
      is(now.live && !now.clip, true, 'its window shows the world');
    }
  },
  /** A wrong answer: it does not count, and the same rule comes back in a new picture. */
  async again({ page, save, is }) {
    await begin(page);
    await answer(page, false);
    await back(page);
    await save('again');
    const now = await page_(page);
    is(now.sum, '0 av 34', 'a wrong answer does not count');
    is(now.id, 'crossing-snow', 'the same rule comes back in a new picture');
    is(now.why, 'Att öva igen', 'and the card says why');
    // The close button, before anything is answered.
    await begin(page);
    await back(page);
    is(
      (await page_(page)).id,
      'crossing-snow',
      'who closes without an answer finds the situation again',
    );
  },
  /** The button is pressed before the world is built, and twice. */
  async early({ page, save, is }) {
    await page.js("location.href = location.href.replace(/&t=.*/, '') + '&t=' + Date.now()");
    await page
      .until("window.page && document.querySelector('#home .low .btn') && !window.w?.here", 5000)
      .catch(() => {});
    await page.js(
      "document.querySelector('#home .low .btn').click(); document.querySelector('#home .low .btn').click()",
    );
    await page.until("window.S?.mode === 'order' && cam.t === 1", 40000);
    await page.pause(900);
    await save('open');
    is(
      await page.js("getComputedStyle(document.querySelector('.grow')).opacity"),
      '0',
      'the picture has given way to the world',
    );
    await back(page);
    is((await page_(page)).live, true, 'and the card is alive after it');
  },
  /** A kind gives its own situation, and the card keeps its own. */
  async rows({ page, save, is }) {
    await page.js("document.querySelector('#home .scroll').scrollTop = 300");
    await page.pause(300);
    await page.tap('[data-kind=stop]');
    await page.until("S.away && S.mode !== 'held' && S.mode !== 'leaving' && !S.busy");
    await answer(page, true);
    await save('stop');
    await back(page);
    const now = await page_(page);
    is(now.sum, '1 av 34', 'an answer from a kind counts');
    is(now.id, 'crossing', 'the card still has its own situation');
    is(now.live, true, 'and shows it');
    await page.js("document.querySelector('[data-kind=order]').click()");
    await page.until("S.away && !S.door && S.mode === 'order'");
    is(
      await page.js('S.sit.id'),
      'crossing',
      "a kind that the card has opens the card's situation",
    );
    await back(page);
  },
  /** A question of one's own is built, counts, and stays among the learner's scenes. */
  async own({ page, save, is }) {
    await page.tap('[data-do=asking]');
    await page.pause(600);
    await save('ask');
    await page.js(
      "(() => { const q = document.querySelector('#q'); q.value = 'Hur byter man körfält?'; q.dispatchEvent(new Event('input')); })()",
    );
    await page.pause(200);
    await save('found');
    await page.tap('[data-do=ask]');
    await page.until("S.mode === 'play'");
    await page.pause(700);
    await save('plays');
    await back(page);
    const now = await page_(page);
    is(now.own.join(), 'Dubbel rondell', "the scene is among the learner's own");
    is(now.id, 'crossing', 'the card still has its own situation');
    is(await page.js('window.page.me.scenes'), 4, 'four new scenes are left');
    await page.js("document.querySelector('#home .scroll').scrollTop = 9999");
    await page.pause(400);
    await save('own');
    await page.tap('[data-own]');
    await page.until("S.mode === 'play'");
    await back(page);
    is(await page.js('window.page.me.scenes'), 4, 'an own scene costs nothing to see again');
    // A question that the page has no scene for: an honest no, which does not count.
    const write = (q) =>
      page.js(
        `(() => { const e = document.querySelector('#q'); e.value = '${q}'; e.dispatchEvent(new Event('input')); })()`,
      );
    await page.js('DO.asking()');
    await page.pause(500);
    await write('Hur parkerar man i en backe?');
    await page.tap('[data-do=ask]');
    await page.pause(500);
    await save('reads');
    await page.until("document.querySelector('#start').classList.contains('no')");
    await page.pause(300);
    await save('no');
    is(await page.js('window.page.me.scenes'), 4, 'a question without a scene does not count');
    await page.tap('#start [data-play]');
    await page.until("S.mode === 'play'");
    await back(page);
    is(await page.js('window.page.me.scenes'), 4, 'and neither does what it finds in its place');
    // When the scenes of the day are used, what is already there still plays.
    await page.js('window.page.me.scenes = 0; DO.asking()');
    await write('Hur byter man körfält?');
    await page.pause(500);
    await save('used');
    is(
      await page.js("document.querySelector('[data-do=ask]').disabled"),
      true,
      'without scenes left the arrow rests',
    );
    await page.tap('#start [data-play]');
    await page.until("S.mode === 'play'");
    await back(page);
    is((await page_(page)).own.join(), 'Dubbel rondell', 'and only what was asked for is saved');
  },
  /** The controls of a lesson: one thumb holds the pedal while the other blinks, and the keys of a computer. */
  async hands({ page, save, is }) {
    const now = () =>
      page.js(
        "[live.going, live.press, live.signal, live.t > 0, document.querySelector('.pedal').classList.contains('down')].join()",
      );
    await page.js(
      "enter({ scene: 'rondell', kind: 'choice' }, document.querySelector('.first .pic'), 'roundabout')",
    );
    await page.until("S.mode === 'live' && cam.t === 1");
    await page.pause(600);
    await save('asks');
    is(
      await now(),
      'false,false,0,false,false',
      'time stands still until the foot is on the pedal',
    );
    await page.press('.pedal', 1);
    await page.pause(400);
    is(await now(), 'true,true,0,true,true', 'the pedal sets everyone in motion');
    await page.tap('[data-blink="1"]', 2);
    await page.pause(200);
    await save('both');
    is(await now(), 'true,true,1,true,true', 'an arrow blinks while the pedal is held');
    await page.tap('[data-blink="1"]', 2);
    await page.pause(100);
    is(await now(), 'true,true,0,true,true', 'the same arrow once more turns the blinker off');
    await page.release(1);
    await page.pause(100);
    is(await now(), 'true,false,0,true,false', 'and who lets go of the pedal brakes');
    // The same with the keys, also when the window is left while the space bar is down.
    await page.key('rawKeyDown', ' ', 32);
    await page.key('rawKeyDown', 'ArrowLeft', 37);
    is(
      await now(),
      'true,true,-1,true,true',
      'the space bar is the pedal, and an arrow key blinks',
    );
    await page.js("dispatchEvent(new Event('blur'))");
    is(await now(), 'true,false,-1,true,false', 'who leaves the window lets go of the pedal');
    await page.key('keyUp', ' ', 32);
    // The sound, which the device remembers.
    await page.tap('[data-do=sound]');
    await page.pause(200);
    await save('silent');
    is(
      await page.js(
        "localStorage.getItem('sound') + ' ' + document.querySelector('.sound').matches('.mute')",
      ),
      'off true',
      'one button turns the sound off',
    );
    await page.tap('[data-do=sound]');
    // The weather in the middle of a lesson: everyone waits until the sheet is closed.
    await page.tap('[data-do=weather]');
    await page.pause(500);
    const from = await page.js('live.t');
    await page.pause(500);
    is(await page.js('live.t'), from, 'a lesson waits while the light is chosen');
    await page.tap('[data-v=night]');
    await page.tap('#weather .btn');
    await page.pause(700);
    await save('night');
    is(
      await page.js("document.querySelector('.drive').matches('.hide')"),
      false,
      'and the controls come back',
    );
    await back(page);
  },
  /** The free version: one of each kind, and then the lock with what Hela vägen opens. */
  async free({ page, save, is }) {
    await save('first');
    for (let i = 0; i < 3; i++) {
      await begin(page);
      await answer(page, true);
      await back(page);
    }
    await save('used');
    const now = await page_(page);
    is(now.locked, true, 'the next situation has a lock');
    is(now.button, 'Lås upp', 'and the button says so');
    await page.tap('#home .low .btn');
    await page.pause(600);
    await save('lock');
    is(await page.js('S.sheet'), 'lock', 'the button opens what Hela vägen has');
    await page.tap('[data-do=shut].later');
    await page.pause(500);
    is(await page.js('S.sheet'), null, 'and it closes again');
    await page.js("document.querySelector('[data-kind=order]').click()");
    await page.until("S.away && !S.busy && S.mode === 'order'");
    is(await page.js('S.sit.id'), 'crossing', 'a free situation can be played again');
    await back(page);
    is((await page_(page)).locked, true, 'and the card still has its lock');
    // One question a day, also when the page has the scene already.
    const left = () => page.js("document.querySelector('#start .left').textContent");
    await page.js('DO.asking()');
    await page.pause(500);
    is(await left(), '1 fråga kvar idag', 'one question is free today');
    await page.tap('#start [data-play]');
    await page.until("S.mode === 'play'");
    await back(page);
    await page.js('DO.asking()');
    await page.pause(500);
    await save('questions');
    is(await left(), 'Du får en ny fråga imorgon', 'and then the next one comes tomorrow');
    await page.tap('#start .offers button');
    await page.pause(600);
    await save('more');
    is(
      await page.js("S.sheet + ' ' + document.querySelector('#lock h1').textContent"),
      'lock Fler frågor varje dag',
      'a proposal says what Hela vägen gives',
    );
  },
};

let failures = 0;
async function walk(name) {
  const own = pages[name];
  const page = await open(`${address}?me=${name === 'free' ? 'free' : 'noah'}`);
  let n = 0;
  const save = (what) => page.shot(join(folder, `${name}-${++n}-${what}.jpg`));
  const is = (now, right, text) => {
    if (now !== right) failures += 1;
    console.log(
      `${now === right ? 'ok  ' : 'FAIL'} ${name}: ${text}${now === right ? '' : `, but it is ${JSON.stringify(now)}`}`,
    );
  };
  const expect = async (title, text) => {
    const said = await page.js("document.querySelector('#step h2').textContent.trim()");
    const green =
      (await page.js("getComputedStyle(document.querySelector('.verdict')).color")) === RIGHT;
    const right = said === title && green === /^(Rätt|Bra kört|Du hinner stanna)$/.test(title);
    if (!right) failures += 1;
    console.log(
      `${right ? 'ok  ' : 'FAIL'} ${name}: ${text}${right ? '' : `, but it says "${said}"`}`,
    );
  };
  try {
    if (own) await own({ page, save, is });
    else {
      await page.js(`DO.asking(); ask('${name}')`);
      await walks[name]({ page, save, expect });
      await back(page);
    }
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
const names = named.length
  ? named
  : ['rondell', 'dubbel', 'korsning', 'skola', 'danska', ...Object.keys(pages)];
const next = async () => {
  for (let name = names.shift(); name; name = names.shift()) await walk(name);
};
await Promise.all([next(), next()]);
process.exit(failures ? 1 : 0);
