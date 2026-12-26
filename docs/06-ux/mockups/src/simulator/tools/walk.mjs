// Walks through the page as a learner does, checks what it answers and saves the pictures:
//
//   node tools/walk.mjs <address of the page> <folder> [names]
//
// The scenes are rondell, dubbel, korsning, skola and danska, asked for in the learner's own words. The
// walks of the page (S34) are card, again, early, own and free, hands drives a lesson with two fingers and
// with a keyboard, and seat gives the order of a crossing from the driver's seat and from behind. Those of a round (S36) are round, which plays one to its end (S44), out, which
// leaves in the middle of it, and list, which answers without a scene that moves. It walks two at a time,
// or only those that are named.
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
    await expect('Rätt ordning', 'the right order comes through');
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
    await page.tap('[data-fact=speed]');
    await page.pause(300);
    await page.tap('[data-set="speed:30"]');
    await page.until("S.mode === 'judged'");
    await page.pause(1800);
    await save('30');
    await expect('Du hinner stanna', '30 km/h does');
    await page.tap('[data-fact=road]');
    await page.pause(300);
    await save('road');
    await page.tap('[data-set="road:snow"]');
    await page.pause(1500);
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
    // Whoever has to wait for everyone else is last, so the other way round is wrong.
    await page.js(`S.picked = [...sc.order]${right ? '' : '.reverse()'}; DO.drive()`);
  } else if (mode === 'live') await lesson(page, right ? {} : { blind: true });
  else {
    await page.until("S.mode === 'stopWait'");
    await page.pause(500);
    await page.tap((await page.js('S.run.stops')) === right ? '[data-do=yes]' : '[data-do=no]');
  }
  await page.until("S.mode === 'judged' && S.sheet === 'step'", 60000);
  await page.pause(500);
};
/** What the sheet says: which one of the round it is, and its title. */
const said = (page) =>
  page.js(
    "[...document.querySelectorAll('#step h2 *')].map((q) => q.textContent.trim()).filter(Boolean).reverse().join(' ')",
  );
/** Until the next situation of a round stands there, or its end. */
const comes = async (page) => {
  await page.until(
    "!S.door && !S.busy && !document.querySelector('#step').classList.contains('turns') && ['order', 'stopWait', 'live', 'still', 'ended'].includes(S.mode)",
    60000,
  );
  await page.pause(450);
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
  /** Not everyone is in the picture from the seat, so a finger taps the names at its edge and the wheel. */
  async seat({ page, save, is }) {
    const names = () =>
      page.js(
        "['left', 'right'].map((side) => document.querySelector('.pins b.' + side)?.textContent).filter(Boolean).join(' ')",
      );
    await begin(page);
    for (const view of ['seat', 'behind']) {
      await page.tap(`[data-view=${view}]`);
      await page.until('cam.t === 1');
      await page.pause(300);
      await save(view);
      is(
        await names(),
        'Lastbilen Taxin',
        `${view}: the two outside the picture stand at its edge`,
      );
      await page.tap('.pins b.right');
      await page.pause(700);
      await save(`${view}-taxi`);
      is(await page.js("S.picked.join(' ')"), 'taxi', `${view}: a tap on a name gives the number`);
      if (view === 'seat') {
        is(await names(), 'Lastbilen', 'and the head has turned to the taxi');
        await page.until('Math.abs(S.turn) < 0.02');
        await page.pause(600);
      }
      is(await names(), 'Lastbilen Taxin1', `${view}: the name keeps the number`);
      await page.tap('.pins b.say');
      await page.pause(200);
      is(await page.js("S.picked.join(' ')"), 'taxi you', `${view}: the learner has the next one`);
      if (view === 'seat') {
        await page.tap('.pins b.right');
        await page.pause(200);
        is(await page.js('S.picked.length'), 0, 'a tap on a name with a number takes it back');
      }
    }
    await page.tap('.pins b.left');
    await page.pause(300);
    await page.tap('[data-do=drive]');
    await page.until("S.mode === 'judged' && S.sheet === 'step'", 60000);
    await page.pause(600);
    await save('judged');
    is(await said(page), 'Rätt', 'and the order is right');
    await back(page);
  },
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
  /** A round of five: what is missed comes back after two others, and the end says how it went. */
  async round({ page, save, is }) {
    await page.js("document.querySelector('#home .scroll').scrollTop = 300");
    await page.pause(300);
    await page.tap('[data-kind=stop]');
    const counts = [];
    for (let n = 0; n < 9; n++) {
      await comes(page);
      if ((await page.js('S.mode')) === 'ended') break;
      counts.push((await said(page)).replace(' Hinner du stanna?', ''));
      if (!n) await save('question');
      await answer(page, n > 0);
      if (!n) {
        // The wording of the law, and back with the phone's own way.
        await page.tap('[data-law]');
        await page.pause(500);
        await save('law');
        is(await page.js('S.sheet'), 'law', 'the answer opens the wording of the law');
        await page.tap('[data-do=read]');
        await page.pause(400);
        is(await page.js('S.sheet'), 'step', 'and one comes back to the answer');
      }
      await page.tap('[data-do=next]');
      if (!n) {
        await page.pause(900);
        await save('between');
      }
    }
    is(
      counts.join(', '),
      '1 av 5, 2 av 5, 3 av 5, En gång till, 4 av 5, 5 av 5',
      'what was missed comes back after two others',
    );
    await page.pause(500);
    await save('end');
    const end = await page.js(`(() => {
      const q = (s) => document.querySelector('#end ' + s);
      return [q('.etop b').textContent, q('.meter em').textContent, q('.erow b').textContent, document.querySelectorAll('#end .erow').length].join();
    })()`);
    is(end, '4 av 5 rätt,4 av 10,Våt väg,6', 'the end has the rule that was missed first');
    await page.tap('#end [data-do=done].btn');
    await page.until(HELD);
    await page.pause(500);
    const now = await page_(page);
    is(now.sum, '4 av 34', 'the page counts what the round solved');
    is(now.id, 'crossing', 'the card still has its own situation');
    is(now.live, true, 'and shows it');
  },
  /** Who leaves a round sees its end if something is answered, and otherwise the page at once. */
  async out({ page, save, is }) {
    await page.js("document.querySelector('[data-kind=order]').click()");
    await comes(page);
    is(await said(page), '1 av 5 Vem kör först?', 'a kind that the card has opens a round too');
    await back(page);
    is((await page_(page)).sum, '0 av 34', 'who leaves without an answer is back on the page');
    await page.js("document.querySelector('[data-kind=order]').click()");
    await comes(page);
    await answer(page, true);
    await page.tap('[data-do=next]');
    await comes(page);
    // The phone's own way back.
    await page.js('history.back()');
    await page.until("S.mode === 'ended'");
    await page.pause(700);
    await save('end');
    is(
      await page.js(
        "document.querySelector('#end .psub').textContent + ' ' + document.querySelector('#end .etop b').textContent",
      ),
      'En situation på 1 minut. 1 av 1 rätt',
      'who leaves after an answer sees what it gave',
    );
    await page.js('history.back()');
    await page.until(HELD);
    await page.pause(500);
    is((await page_(page)).sum, '1 av 34', 'and then the page');
    // Five more from the end of a round.
    await page.js("document.querySelector('[data-kind=order]').click()");
    await comes(page);
    await answer(page, true);
    await page.tap('.top [data-do=leave]');
    await page.until("S.mode === 'ended'");
    await page.pause(600);
    await page.tap('#end [data-do=five]');
    await comes(page);
    is(await said(page), '1 av 5 Vem kör först?', 'five more begin from the end');
    await back(page);
  },
  /** Without a scene that moves: the order as a list, a choice at the line, and the way to a stop. */
  async list({ page, save, is }) {
    await page.js("document.querySelector('[data-kind=order]').click()");
    await comes(page);
    for (const id of ['taxi', 'you', 'truck']) await page.tap(`[data-pick=${id}]`);
    await page.pause(200);
    await save('order');
    await page.tap('[data-do=drive]');
    await page.until("S.mode === 'judged' && S.sheet === 'step'", 3000);
    is(await said(page), '1 av 5 Rätt', 'the order is chosen in a list, and judged at once');
    await page.js('S.round = null');
    await back(page);
    await page.js("document.querySelector('[data-kind=choice]').click()");
    for (const [i, title] of [
      [0, /^1 av 5 (Jag bromsade|Inte riktigt)$/],
      [1, /^1 av 5 Bra kört$/],
      [2, /^1 av 5 Inte riktigt$/],
    ]) {
      await comes(page);
      if (!i) await save('choice');
      await page.tap(`[data-move="${i}"]`);
      await page.until("S.mode === 'judged' && !live && S.sheet === 'step'");
      await page.pause(300);
      is(title.test(await said(page)), true, `choice ${i + 1} at the line has its answer`);
      await page.tap('[data-do=try]');
    }
    await comes(page);
    await page.js('S.round = null');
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
  const page = await open(
    `${address}?me=${name === 'free' ? 'free' : 'noah'}${name === 'list' ? '&list' : ''}`,
  );
  let n = 0;
  const save = (what) => page.shot(join(folder, `${name}-${++n}-${what}.jpg`));
  const is = (now, right, text) => {
    if (now !== right) failures += 1;
    console.log(
      `${now === right ? 'ok  ' : 'FAIL'} ${name}: ${text}${now === right ? '' : `, but it is ${JSON.stringify(now)}`}`,
    );
  };
  const expect = async (title, text) => {
    const said = await page.js("document.querySelector('#step h2 span').textContent.trim()");
    const colour = await page.js(
      "(() => { const q = document.querySelector('.verdict'); return q && getComputedStyle(q).color; })()",
    );
    const green = colour === RIGHT;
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
