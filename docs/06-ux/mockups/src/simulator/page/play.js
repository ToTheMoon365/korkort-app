// The player: the page of the simulator opens a situation or a scene that the learner asks for, it
// asks or explains, and the learner tries it.
import * as THREE from 'three';
import { Actors } from './actors.js';
import { Camera, ease } from './camera.js';
import { FAR, POSTS, PROPOSED } from './cards.js';
import { Cockpit } from './cockpit.js';
import { Course } from './course.js';
import { clamp } from './flat.js';
import { edges } from './ground.js';
import { Home, mark, picture } from './home.js';
import { Learner } from './learner.js';
import { load, seams } from './load.js';
import { sideMirror, useSeams } from './materials.js';
import { SCENES, build, mistake, nearMiss, playOrder, stopping } from './scenes.js';
import { Sound } from './sound.js';
import { Lesson } from './teacher.js';
import { graded, result, Tutor } from './tutor.js';
import { windscreen } from './weather.js';
import { World } from './world.js';
const $ = (s, e = document) => e.querySelector(s),
  $$ = (s, e = document) => [...e.querySelectorAll(s)],
  Q = new URLSearchParams(location.search),
  FILM = Q.has('film'),
  app = $('#app'),
  size = () => [app.clientWidth, app.clientHeight];
// A film draws one picture at a time and takes longer than it shows, so it counts time in pictures.
const film = { now: 0, due: [] },
  wait = (ms) =>
    new Promise((r) => (FILM ? film.due.push({ at: film.now + ms, r }) : setTimeout(r, ms))),
  breathe = () => new Promise((r) => setTimeout(r, FILM ? 0 : 20));
const kept = !FILM && Number(localStorage.getItem('ratio'));
const w = new World($('canvas'), {
    ratio: Number(Q.get('ratio')) || Math.min(devicePixelRatio, 2, kept || 2),
    shadow: Number(Q.get('shadow')) || 2048,
  }),
  cam = new Camera(w),
  page = new Home($('#home'), Q.get('me'), Q.get('ways')?.split(',').filter(Boolean)),
  S = {
    mode: 'load',
    t: 0,
    clock: 0,
    light: Q.get('light') || 'day',
    kind: Q.get('w') || 'dry',
    high: 0,
    step: 0,
    picked: [],
    pace: 1,
    // The learner's own view, from above until the learner chooses another. It stays from scene to scene.
    view: Q.get('view') || 'above',
    // How far the learner turns the head with a finger, beyond where the scene looks.
    turn: 0,
    // The lessons so far, and where among the kinds of traffic they began.
    tries: 0,
    first: FILM ? 0 : Math.floor(Math.random() * 12),
    // How much the teacher says: less when it goes well, and more after a mistake.
    help: page.me.solved.choice > 5 ? 0 : page.me.solved.choice ? 1 : 2,
  },
  sound = new Sound(),
  tutor = new Tutor(app, { wait, sound }),
  course = new Course();
app.classList.toggle('framed', Q.has('frame'));
let M,
  A,
  C,
  G,
  sc,
  live = null,
  drag = null,
  marks_ = null;
w.size(...size());
addEventListener('resize', () => w.size(...size()));
/** What the hand feels, as in the app (D-190): a press, a choice, and an answer that is right or not. */
const FEEL = { press: 14, choice: 8, right: [16, 90, 26], wrong: 34 },
  feel = (what) => navigator.vibrate?.(FEEL[what]);
const ICON = {
  help: graded('help'),
  good: '<svg width="24" height="24" viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="#166534"/><path d="M7.4 12.4l3.1 3.1 6.2-6.6" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  bad: '<svg width="24" height="24" viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="#b42318"/><path d="M8.2 8.2l7.6 7.6M15.8 8.2l-7.6 7.6" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></svg>',
};

// ---------------------------------------------------------------- the sheet, the buttons round the scene and what they show
const OVER = ['start', 'road', 'lock'];
function sheet(id) {
  $$('.sheet').forEach((q) => q.classList.toggle('on', q.id === id));
  $('.dim').classList.toggle('on', OVER.includes(id));
  const el = id && $('#' + id);
  S.high = el ? (el.offsetHeight - 24) / size()[1] : 0;
  S.sheet = id;
  keys();
}
/** Fills the sheet of the scene: a title, a text, the law, a drawing of its own and the buttons. */
function tell({ title = '', text = '', law = '', more = '', buttons = [], verdict = '' }) {
  const el = $('#step');
  el.classList.toggle('right', verdict === 'good');
  el.classList.toggle('wrong', verdict === 'bad');
  $('h2', el).innerHTML = verdict
    ? `<span class="verdict ${verdict}">${ICON[verdict]}${title}</span>`
    : title;
  $('p', el).textContent = text;
  $('.law', el).innerHTML = law ? `<span>Trafikförordningen <b>${law}</b></span>` : '';
  $('.more', el).innerHTML = more;
  $('.btns', el).innerHTML = buttons
    .map(
      ([t, act, soft]) =>
        `<button class="btn ${soft ? 'soft' : ''}" data-do="${act}">${t}</button>`,
    )
    .join('');
  sheet('step');
}
const show = (q, on) => $(q).classList.toggle('hide', !on),
  views = () =>
    $$('[data-view]').forEach((b) => b.classList.toggle('on', b.dataset.view === cam.view)),
  look = (v = S.view) => {
    cam.to(v);
    views();
  },
  /** What the scene has round it: the close button, the views and the name of a real place. */
  around = (on) => {
    show('.top', on);
    show('.views', on);
    show('.spot', on && Boolean(sc.spot));
    show('.drive', false);
    show('.tutor', false);
    show('.segs', true);
    if (on) $('.spot b').textContent = sc.spot || '';
    else for (const q of ['.sit', '.around']) show(q, false);
  },
  /** Says something short, and takes it away again. */
  toast = (text) => {
    $('.toast').textContent = text;
    show('.toast', true);
    const said = (S.said = {});
    wait(2600).then(() => S.said === said && show('.toast', false));
  },
  /** Tells once how something works, and takes the words away again. */
  hint = (id, seconds = 4.5) => {
    if (S[id]) return;
    S[id] = true;
    show(id, true);
    wait(seconds * 1000).then(() => show(id, false));
  },
  segs = (n) => {
    $('.segs').innerHTML = Array.from({ length: n }, () => '<i><b></b></i>').join('');
  },
  fill = (k, part) =>
    $$('.segs b').forEach((b, i) => (b.style.width = `${(i < k ? 1 : i === k ? part : 0) * 100}%`));

// ---------------------------------------------------------------- the scene
/** The lines of the road, drawn where the scene will stand. */
function sketch(plan) {
  w.cam.updateMatrixWorld(true);
  const [W, H] = size(),
    v = new THREE.Vector3(),
    d = edges(plan, 40).map((l) =>
      l
        .filter((_, i) => i % 2 === 0 || i === l.length - 1)
        .map(([x, y], i) => {
          v.set(x, y, 0.12).project(w.cam);
          return `${i ? 'L' : 'M'}${(((v.x + 1) / 2) * W).toFixed(1)} ${(((1 - v.y) / 2) * H).toFixed(1)}`;
        })
        .join(''),
    );
  $('.plan').innerHTML = d
    .map((q, i) => `<path pathLength="1" style="animation-delay:${i * 0.05}s" d="${q}"/>`)
    .join('');
}
const setCam = (view, sheetHigh = 0) => {
  cam.view = view;
  cam.t = 1;
  cam.sheet = sheetHigh;
  cam.step(0, { x: 0, y: 0, a: 0, steer: 0, v: 0 });
  views();
};
/** Builds the place and everyone in it from the description of the scene. */
async function open(name) {
  if (w.here) w.clear();
  marks_ = null;
  sc = build(name, { weather: S.kind });
  cam.close = sc.close || 0;
  w.place(sc.plan);
  await breathe();
  await w.village();
  w.weather(S.kind, S.light);
  await breathe();
  A = new Actors(w, M);
  w.here.add(course.o);
  A.cast(sc.run.T.users);
  C.place(sc.plan);
  $('.pins').innerHTML = '';
  const { o } = A.by.you;
  o.add(C.g, G.all);
  o.userData.own = o.children.filter(
    (q) => q.isMesh && ['cloth', 'glass', 'lining', 'dark', 'rubber'].includes(q.userData.material),
  );
  o.children
    .filter((q) => q.userData.material === 'mirror')
    .forEach((q) => (q.material = C.side ||= sideMirror(C.back.texture)));
  Object.assign(S, { t: 0, name, run: sc.run, still: false, picked: [] });
  live = null;
  w.focus(sc.plan.mid[0], sc.plan.mid[1], sc.plan.reach + 17);
  cam.now.eye.set(0, 0, 0);
  if (w.r.compileAsync && !FILM) await w.r.compileAsync(w.s, w.cam);
}
/** How far to turn the head to look at a point. To the left is above zero. */
const towards = ([x, y], at) => {
  const a = Math.atan2(y - at.y, x - at.x) - at.a;
  return clamp(Math.atan2(Math.sin(a), Math.cos(a)), -1.15, 1.15);
};
/** Where a driver would look now: ahead, or for those who come and have the right of way. */
function facing(at) {
  if (live) {
    // Over the shoulder before a change of lanes, at who walks over, and to the left at the ring.
    if (live.wish) return live.wish.side < 0 ? 1.25 : -1.25;
    const next = live.at;
    if (live.where !== 'in' || !next || next.far > 18 || next.far < -2.4) return 0;
    if (next.g.kind === 'ring') return towards(sc.plan.comes('S'), at);
    return next.who?.kind === 'walk' ? towards([next.who.px, next.who.py], at) * 0.7 : 0;
  }
  if (S.mode === 'play' && sc.steps[S.step].left) return towards(sc.plan.comes('S'), at);
  return S.mode === 'orderRun' ? S.glance || 0 : 0;
}
/** One picture: where everyone is, the camera, and the inside of the car when we sit in it. */
function draw(dt) {
  let a, b, k;
  $('canvas').style.visibility = 'visible';
  if (live) {
    // Between two steps of the traffic everyone goes on as fast as before.
    const more = live.done || !live.going ? 0 : live.owed;
    a = b = live.T.users.map((u) => ({
      s: u.s + u.v * more,
      v: u.v,
      acc: u.acc,
      blink: u.blink,
      gone: u.gone,
      on: live.T.t >= u.start,
    }));
    k = 0;
  } else {
    const F = S.run.frames,
      q = clamp(S.t * 30, 0, F.length - 1.001),
      i = Math.floor(q);
    a = F[i];
    b = F[i + 1];
    k = q - i;
  }
  A.show(a, b, k, S.clock, w.L.night || 0);
  if (live && S.mode === 'live') course.show(live.me, live.me.s, 13 + live.me.v * 1.3);
  else course.hide();
  cam.goes = Boolean(live && S.mode !== 'held') || S.mode === 'review';
  const you = A.by.you,
    me = you.o,
    at = me.userData.at;
  if (S.frozen) at.v = S.frozen.v;
  // The pedal hides the lowest part of the picture, so the place stands a little higher over it.
  const high = S.mode === 'live' && cam.view !== 'seat' && !S.sheet ? 0.13 : S.high;
  cam.sheet += (high - cam.sheet) * Math.min(1, dt * 7);
  if (!drag && S.clock > (S.until || 0)) S.turn *= Math.exp(-dt * 3.4);
  const inside = cam.step(dt, at, { glance: clamp(facing(at) + S.turn, -1.7, 1.9) });
  if (S.door) swing();
  C.g.visible = inside;
  G.all.visible = inside && (S.kind === 'rain' || S.kind === 'snow');
  me.userData.own.forEach((q) => (q.visible = !inside));
  me.userData.driver.visible = !inside;
  if (inside) {
    G.u.much.value = 1;
    G.u.snowy.value = S.kind === 'snow' ? 1 : 0;
    G.u.glow.value = w.L.night >= 1 ? 0.35 : 0.9;
    G.move(S.clock);
    C.steer(clamp(at.steer * -5.2, -1.9, 1.9));
    C.screens({
      speed: at.v * 3.6,
      blink: (S.clock * 1.45) % 1 < 0.52 ? at.blink : 0,
      limit: sc.limit,
      x: at.x,
      y: at.y,
      a: at.a,
      way: you.u.way,
      s: at.s,
      next: live ? live.task : sc.next || '',
    });
    me.updateMatrixWorld(true);
    if (FILM || (S.n = (S.n || 0) + 1) % 2 === 0) C.mirror(w.r, w.s, me);
  }
  // In the card only the window is seen, so only that part of the picture is drawn, and some more over
  // and under it while the page moves.
  const only = cam.view === 'card' && cam.t === 1 && !S.door;
  w.r.setScissorTest(only);
  if (only) {
    const { left, top, width, height } = cam.window,
      more = S.moves ? 130 : 12;
    w.r.setScissor(left - 1, size()[1] - top - height - more, width + 2, height + 2 * more);
  }
  w.draw(S.clock);
  pins();
}
/** The numbers over those that the learner has chosen, or a mark over the one who had the right of way. */
function pins() {
  const el = $('.pins'),
    list = S.mark ? [S.mark] : S.picked;
  if (!list.length) {
    if (el.childElementCount) el.innerHTML = '';
    return;
  }
  while (el.childElementCount < list.length) el.insertAdjacentHTML('beforeend', '<b></b>');
  while (el.childElementCount > list.length) el.lastChild.remove();
  const v = new THREE.Vector3(),
    [W, H] = size();
  list.forEach((id, i) => {
    const { o, u } = A.by[id];
    v.set(o.position.x, o.position.y, u.kind === 'truck' ? 4.1 : 2.1).project(w.cam);
    const b = el.children[i];
    b.textContent = S.mark ? '!' : i + 1;
    b.classList.toggle('mark', Boolean(S.mark));
    b.style.transform = `translate(${((v.x + 1) / 2) * W}px, ${((1 - v.y) / 2) * H}px)`;
    b.style.display = v.z < 1 && o.visible ? '' : 'none';
  });
}

// ---------------------------------------------------------------- a scene that explains
/** Plays what was written down, with those who take part in it. */
function cast(run) {
  live = null;
  S.run = run;
  A.cast(run.T.users);
}
function goStep(i) {
  S.step = i;
  const st = sc.steps[i];
  tell(st);
  if (st.left && S.view !== 'seat') hint('.sit');
}
function explain() {
  cast(sc.run);
  Object.assign(S, { mode: 'play', t: 0, step: 0, pause: false });
  segs(sc.steps.length);
  look();
  goStep(0);
}

// ---------------------------------------------------------------- a lesson, where the learner drives with the teacher beside
/** The exits in the order that the teacher asks for them, by how many one passes: the third shows the most. */
const ASKS = [2, 1, 0, 2, 3, 1];
/** The next lesson: another traffic and another exit than the last one, and as much help as the learner needs. */
function teach({ seed, to, lane } = {}) {
  const { seeds } = sc.flow,
    exits = sc.plan.exits('S'),
    n = S.tries++;
  let exit = ASKS[n % ASKS.length];
  // What needed help comes again: another change of lanes, or another exit to count to.
  if (S.focus === 'lane') exit = exit < 2 ? 2 : exit;
  if (S.focus === 'signal' && exit === S.exit) exit = (exit + 1) % 3;
  S.exit = exit;
  const L = new Lesson(sc, {
    seed: seed || Number(Q.get('seed')) || seeds[(n + S.first) % seeds.length],
    to: to || Q.get('to') || exits[Math.min(exit, exits.length - 1)],
    lane,
    help: Q.has('help') ? Number(Q.get('help')) : S.help,
  });
  if (S.auto) L.pilot = new Learner(L, S.auto);
  return L;
}
/** Time stands still until the foot is on the pedal, so that the learner has heard what to do. */
function lesson(held) {
  live = held || teach();
  A.cast(live.T.users);
  Object.assign(S, { mode: 'live', mark: null, seen: null });
  live.going = Boolean(live.pilot);
  press(false);
  look();
  sheet(null);
  tutor.begin(live);
  show('.segs', false);
  show('.tutor', true);
  show('.drive', true);
}
function drive(dt) {
  if (live.going) live.step(dt);
  for (const e of live.events.splice(0)) {
    if (e.kind === 'horn') {
      sound.horn();
      A.by[e.id].o.userData.flash = S.clock + 0.55;
    }
    if (e.kind === 'brakes') feel('wrong');
  }
  tutor.show(S.clock);
  // Who had to brake, or stands beside, has a mark.
  S.mark =
    (live.just && live.t - live.just.t < 2.8 && live.just.who?.id) || live.brakes?.who?.id || null;
  if (!live.done || S.mode !== 'live') return;
  S.mode = 'judged';
  press(false);
  show('.drive', false);
  finish();
}
/** The lesson is over: what the teacher saw, and how much help the next one gives. */
async function finish() {
  const L = live;
  S.help = L.after;
  S.lesson = L;
  L.write();
  const seen = (S.seen = result(L));
  S.focus = seen.rest[0]?.id;
  // The teacher has the last word before the sheet comes.
  await wait(L.done === 'stopped' ? 900 : 250);
  if (S.mode !== 'judged' || live !== L) return;
  live = null;
  S.run = { frames: L.frames, T: L.T };
  S.t = (L.frames.length - 1) / 30;
  answered(seen.right);
  report();
}
function report() {
  const { seen, lesson: L } = S;
  look('above');
  S.t = (S.run.frames.length - 1) / 30;
  S.mode = 'judged';
  S.mark = L.done === 'stopped' ? L.brakes?.who?.id : null;
  show('.tutor', false);
  tell({
    ...seen,
    buttons: sc.asks
      ? seen.right
        ? [
            ['Kör igen', 'try', 1],
            ['Klar', 'leave'],
          ]
        : [['Försök igen', 'try']]
      : [
          ['Se scenen', 'again', 1],
          [seen.right ? 'Kör igen' : 'Försök igen', 'try'],
        ],
  });
}
/** Shows a moment of the lesson again, from above and slower, with a mark on the one that it was about. */
function review(i) {
  const row = S.seen.rest[i],
    end = (S.run.frames.length - 1) / 30;
  S.review = {
    i,
    from: Math.max(0, row.t - 3.4),
    to: Math.min(end, row.t + 1.5),
    at: row.t,
    who: row.who?.id,
  };
  Object.assign(S, { mode: 'review', t: S.review.from, mark: null });
  tell({
    title: row.title,
    text: row.text,
    law: row.law,
    buttons: [
      ['Se igen', 'see', 1],
      ['Tillbaka', 'seen'],
    ],
  });
}
// ---------------------------------------------------------------- a scene that asks who drives first
function order() {
  cast(sc.run);
  Object.assign(S, { mode: 'order', t: 0, picked: [], frozen: null });
  segs(0);
  look('above');
  tell({ title: sc.title, text: sc.text });
}
function pick(x, y) {
  const v = new THREE.Vector3(),
    [W, H] = size();
  let best = null;
  for (const { o, u } of A.list) {
    if (!sc.order.includes(u.id)) continue;
    const pts = [-0.7, 0, 0.7].map((k) => {
        v.set(k * u.size.front, 0, 0.8)
          .applyMatrix4(o.matrixWorld)
          .project(w.cam);
        return Math.hypot(((v.x + 1) / 2) * W - x, ((1 - v.y) / 2) * H - y);
      }),
      d = Math.min(...pts);
    if (d < 52 && (!best || d < best.d)) best = { d, id: u.id };
  }
  if (!best) return;
  feel('choice');
  const i = S.picked.indexOf(best.id);
  if (i >= 0) S.picked = S.picked.slice(0, i);
  else S.picked = [...S.picked, best.id];
  tell({
    title: sc.title,
    text: sc.text,
    buttons: S.picked.length === sc.order.length ? [['Kör', 'drive']] : [],
  });
}
function runOrder() {
  const bad = mistake(sc, S.picked);
  S.bad = bad;
  cast(bad ? nearMiss(sc, sc.plan, bad) : playOrder(sc, sc.plan, S.picked));
  Object.assign(S, { mode: 'orderRun', t: 0, pace: 1, picked: [], glance: 0 });
  sheet(null);
  look(bad ? 'above' : S.view);
}
function orderEnd() {
  S.mode = 'judged';
  answered(!S.bad);
  if (S.bad)
    tell({
      verdict: 'bad',
      title: 'Inte riktigt',
      text: sc.why[S.bad.a],
      law: sc.law,
      buttons: [['Se rätt ordning', 'solve']],
    });
  else {
    look('above');
    cast(sc.run);
    Object.assign(S, { t: 0, picked: [...sc.order] });
    tell({
      verdict: 'good',
      title: 'Rätt',
      text: sc.good,
      law: sc.law,
      buttons: [
        ['Se igen', 'solve', 1],
        ['Klar', 'leave'],
      ],
    });
  }
}

// ---------------------------------------------------------------- a scene that asks whether one has time to stop
const meter = (r) => {
  const top = Math.max(r.need, sc.gap) * 1.06,
    p = (m) => (m / top) * 100;
  return `<div class="meter"><div class="bar"><i style="width:${p(r.react)}%"></i><u style="width:${p(r.brake)}%"></u><s style="left:${p(sc.gap)}%"></s></div><div class="key"><span><i></i>Reaktion ${Math.round(r.react)} m</span><span><u></u>Bromsning ${Math.round(r.brake)} m</span><span><s></s>Barnet ${sc.gap} m</span></div></div>`;
};
const SURFACE = { dry: 'torr väg', rain: 'våt väg', snow: 'snö', fog: 'torr väg' },
  speeds = (v) =>
    `<div class="pick speeds">${[30, 40, 50].map((q) => `<button data-speed="${q}" class="${q === v ? 'on' : ''}">${q} km/h</button>`).join('')}</div>`;
function stopScene(speed = sc.speed, asked = true, from = sc.event - 2.4) {
  S.speed = speed;
  cast(stopping(sc, sc.plan, speed, S.kind));
  Object.assign(S, {
    mode: asked ? 'stopAsk' : 'stopRun',
    t: asked ? from : sc.event - 1.5,
    pace: 1,
    frozen: null,
    guess: asked ? null : S.guess,
    own: !asked,
  });
  lay(null);
  segs(0);
  sheet(null);
  look();
}
function stopAsk() {
  S.mode = 'stopWait';
  tell({
    title: 'Hinner du stanna?',
    text: `Du kör ${S.speed} km/h på ${SURFACE[S.kind]}${S.speed > sc.limit ? `, fast skylten visar ${sc.limit}` : ''}. En boll rullar ut ${sc.gap} meter framför dig.`,
    buttons: [
      ['Nej', 'no', 1],
      ['Ja', 'yes'],
    ],
  });
}
function stopEnd() {
  const r = S.run,
    ok = S.own ? r.stops : S.guess === r.stops;
  S.mode = 'judged';
  if (!S.own) answered(ok);
  S.frozen = { v: r.stops ? 0 : r.left / 3.6 };
  lay(r);
  look('above');
  tell({
    verdict: S.own ? (r.stops ? 'good' : 'bad') : ok ? 'good' : 'bad',
    title: S.own
      ? r.stops
        ? 'Du hinner stanna'
        : 'Du hinner inte stanna'
      : ok
        ? 'Rätt'
        : 'Inte riktigt',
    text: r.stops
      ? `Du behöver ${Math.round(r.need)} meter och stannar före barnet.`
      : `Du behöver ${Math.round(r.need)} meter. Framme vid barnet kör du fortfarande ${r.left} km/h.`,
    law: sc.law,
    more: meter(r) + speeds(r.speed),
    buttons: sc.asks ? [['Klar', 'leave']] : [],
  });
}
/** The way to a stop, laid on the road: before the foot reaches the brake, and while the car brakes. */
function lay(r) {
  if (marks_) {
    w.here.remove(marks_);
    marks_ = null;
  }
  if (!r) return;
  marks_ = new THREE.Group();
  const y0 = sc.line - sc.gap,
    strip = (a, b, c) => {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(1.9, b - a),
        new THREE.MeshBasicMaterial({
          color: c,
          transparent: true,
          opacity: 0.62,
          depthWrite: false,
          toneMapped: false,
        }),
      );
      m.position.set(sc.plan.lane, y0 + (a + b) / 2, 0.02);
      m.renderOrder = 2;
      marks_.add(m);
    };
  strip(0, r.react, '#f2b632');
  strip(r.react, r.need, '#e2664a');
  w.here.add(marks_);
}

// ---------------------------------------------------------------- the page, and the window of its card
/** The scene from its start: it explains, or asks. */
const start = () => {
  S.mark = null;
  around(true);
  ({ explain, order, stop: () => stopScene(), choice: () => lesson() })[S.sit?.kind || sc.kind]();
};
/** Builds one thing at a time, and leaves out what nobody waits for any more. */
let work = Promise.resolve(),
  wanted = null;
const ready = (sit) => {
  wanted = sit;
  work = work.then(async () => {
    if (wanted !== sit) return;
    S.busy = true;
    await hold(sit);
    S.busy = false;
  });
  return work;
};
/** Sets a scene up with its time standing still, as the card shows it until the learner begins. */
async function hold(sit) {
  S.kind = sit.weather || 'dry';
  S.light = sit.light || 'day';
  if (S.name !== sit.scene) await open(sit.scene);
  else w.weather(S.kind, S.light);
  lay(null);
  Object.assign(S, { mode: 'held', sit, t: sit.from || 0, picked: [], mark: null, frozen: null });
  Object.assign(S, { press: false, turn: 0, own: false });
  sc.asks = Boolean(sit.id);
  if (sit.kind === 'choice') {
    live = teach(sit);
    A.cast(live.T.users);
  } else cast(sit.kind === 'stop' ? stopping(sc, sc.plan, sit.speed || sc.speed, S.kind) : sc.run);
}
/** Time goes on from where it stood still. */
function run(sit) {
  S.fresh = sit.id ? sit : null;
  around(true);
  if (sit.kind === 'choice') lesson(live);
  else if (sit.kind === 'stop') stopScene(sit.speed, true, sit.from);
  else start();
  if (history.state?.sheet) history.replaceState({ scene: true }, '');
  else if (!history.state?.scene) history.pushState({ scene: true }, '');
}
/** The first answer to a situation is the one that counts. */
function answered(right) {
  feel(right ? 'right' : 'wrong');
  if (S.fresh) page.played(S.fresh, right);
  S.fresh = null;
}
/** Lets the world be seen through the card, when it is built. */
async function wake() {
  const { sit } = page;
  await ready(sit);
  if (page.sit !== sit || S.sit !== sit || S.mode !== 'held' || S.away) return;
  cam.window = page.window();
  cam.post = POSTS[sit.post || sit.scene];
  setCam('card');
  draw(0.016);
  page.still(false);
}
/** The window of the card opens to the whole screen, or closes again, while the camera flies. */
const door = (way) =>
  new Promise((done) => {
    S.door = { way, done, from: page.window() };
    app.classList.toggle('opens', way === 'opens');
    page.hole(way === 'opens' ? 0.0001 : 1, S.door.from);
    page.el.classList.remove('away');
  });
function swing() {
  const { way, done, from } = S.door,
    k = ease(cam.t);
  page.hole(way === 'opens' ? Math.max(k, 0.0001) : 1 - k, from);
  if (cam.t < 1) return;
  S.door = null;
  app.classList.remove('opens');
  page.el.classList.toggle('away', way === 'opens');
  page.hole(0);
  done();
}
/** The card opens, and the situation in it goes on. */
async function begin() {
  if (S.away || S.door) return;
  const { sit } = page;
  if (page.locked(sit)) return lock();
  await page.up(wait);
  if (S.sit !== sit || S.mode !== 'held' || S.busy) return enter(sit, page.$('.first .pic'));
  S.away = true;
  const opened = door('opens');
  run(sit);
  cam.pace = 1.15;
  await opened;
}
/** A picture on the page grows to the whole screen, and the world comes in its place when it is built. */
async function enter(sit, el, name = sit.id) {
  if (S.away) return;
  S.away = true;
  sheet(null);
  await grow(el, picture(name));
  page.el.classList.add('away');
  await ready(sit);
  run(sit);
  setCam(S.view, S.high);
  draw(0.016);
  const g = $('.grow');
  g.className = 'grow off';
  await wait(500);
  g.innerHTML = '';
}
async function grow(el, src) {
  const g = $('.grow'),
    img = new Image(),
    [W, H] = size(),
    o = app.getBoundingClientRect(),
    r = el.getBoundingClientRect();
  img.src = src;
  await img.decode().catch(() => {});
  g.replaceChildren(img);
  const wide = (img.naturalWidth / img.naturalHeight) * H || W,
    // As large as the place it comes from, and then as large as the screen.
    k = Math.max(r.width / wide, r.height / H),
    [x, y] = [r.left - o.left + r.width / 2, r.top - o.top + r.height / 2],
    at = (q, u, v) =>
      `translate(${u - W / 2 - (wide * q) / 2}px, ${v - H / 2 - (H * q) / 2}px) scale(${q})`,
    how = { duration: 520, easing: 'cubic-bezier(.45, 0, .15, 1)', fill: 'forwards' };
  g.className = 'grow on';
  img.animate(
    [
      { transform: at(k, x, y), filter: 'blur(0px)' },
      { transform: at(1.04, W / 2, H / 2), filter: 'blur(7px)' },
    ],
    how,
  );
  const inset = [r.top - o.top, o.right - r.right, o.bottom - r.bottom, r.left - o.left];
  g.animate(
    [
      { clipPath: `inset(${inset.map((q) => `${q}px`).join(' ')} round 16px)` },
      { clipPath: 'inset(0px 0px 0px 0px round 0px)' },
    ],
    how,
  );
  await wait(520);
}
/** Closes the scene: the camera flies back into the window of the card, which then shows what comes next. */
async function home() {
  if (!S.away || S.door || S.busy || S.mode === 'build') return;
  press(false);
  Object.assign(S, { mode: 'leaving', picked: [], mark: null });
  around(false);
  sheet(null);
  lay(null);
  page.el.querySelector('.scroll').scrollTop = 0;
  page.still(false);
  cam.window = page.window();
  cam.post = POSTS[S.sit?.post || S.name];
  const closed = door('closes');
  cam.to('card', 1);
  await closed;
  if (page.after) await page.turn(wait);
  else {
    page.count();
    page.still(true);
    await wait(420);
  }
  S.away = false;
  S.fresh = null;
  if (S.kept) toast('Scenen finns under Dina scener');
  S.kept = false;
  await wake();
}
/** The way out of a scene or a sheet, which the phone's own way back takes too. */
const leave = () => (history.state?.scene ? history.back() : home()),
  shut = () => (history.state?.sheet ? history.back() : sheet(null)),
  over = (id) => {
    if (!history.state?.sheet) history.pushState({ sheet: true }, '');
    sheet(id);
  };
addEventListener('popstate', () => (S.away ? home() : sheet(null)));
/** What Hela vägen opens, and what is free (C52): the situations, or the questions of a day. */
function lock(asks = false) {
  const [src, title, line, some, all] = asks
    ? ['ask-roundabout', 'Fler frågor varje dag', 'Du ser svaret hända i trafiken.', 1, 5]
    : [
        'kind-order',
        `Alla ${page.total} situationer`,
        'Du ser vem som kör först, och varför.',
        3,
        page.total,
      ];
  const what = asks ? 'om dagen' : 'situationer';
  $('#lock .art').innerHTML = `<img src="${picture(src)}" alt="">${mark('lock')}`;
  $('#lock h1').textContent = title;
  $('#lock p').textContent = line;
  $('#lock .held').innerHTML =
    `<div><small>Gratis</small><b>${some}</b> ${what}</div><div><small>Hela vägen</small><b>${all}</b> ${what}</div>`;
  over('lock');
}

// ---------------------------------------------------------------- what the learner asks
const CHEVRON = '<svg width="20" height="20" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>',
  /** A scene to tap. In the free version it has a lock when the question of the day is used. */
  offer = ({ ask: name, title, picture: src }, line = '', closed = false) =>
    `<button ${closed ? 'data-do="more"' : `data-play="${name}" data-src="${src}"`}><i class="art"><img src="${picture(src)}" alt="">${closed ? mark('lock') : ''}</i><span>${title}${line ? `<small>${line}</small>` : ''}</span>${CHEVRON}</button>`,
  /** The scenes that the page has, by the words of a question. */
  LIBRARY = [
    ...PROPOSED,
    { ask: 'korsning', title: 'Vem kör först i en korsning?', picture: 'kind-order' },
    { ask: 'danska', title: 'Rondellen på Danska vägen', picture: 'own-road' },
  ],
  /** What a scene is called among the learner's own, and its picture there. */
  NAMES = {
    rondell: ['Rondell', 'own-roundabout'],
    dubbel: ['Dubbel rondell', 'own-lanes'],
    korsning: ['Korsning utan skyltar', 'own-crossing'],
    skola: ['Skolgata', 'own-street'],
    danska: ['Danska vägen', 'own-road'],
  };
const match = (q) => {
  const s = q.toLowerCase();
  if (/danska|göteborg/.test(s)) return 'danska';
  if (/dubb|två körf|byt|vilket körf/.test(s)) return 'dubbel';
  if (/skol|barn|stann|broms|hinner|boll/.test(s)) return 'skola';
  if (/rond|cirk/.test(s)) return 'rondell';
  if (/kors|höger|först|vem/.test(s)) return 'korsning';
  return null;
};
/** What stands in the way of a new scene: no connection, or the scenes of the day are used. */
const stopped = () => {
  if (!navigator.onLine || Q.get('net') === 'off') return 'Du behöver internet för en ny scen';
  if (page.me.scenes) return '';
  return page.me.free ? 'Du får en ny fråga imorgon' : 'Du får fem nya scener imorgon';
};
/** What the field has under it: proposals, or what is already there for the words that are written. */
function offers() {
  const q = $('#q').value.trim(),
    name = q && match(q),
    { scenes: n, free } = page.me,
    used = Boolean(free && !n);
  $('#start').classList.remove('no');
  $('#start .lab').textContent = name ? 'Finns redan' : 'Förslag för dig';
  $('#start .offers').innerHTML = name
    ? offer(
        LIBRARY.find((s) => s.ask === name),
        'Spelas direkt',
        used,
      )
    : PROPOSED.map((s) => offer(s, '', used)).join('');
  // In the free version every question counts, and with Hela vägen only those that need a new scene.
  $('#start .left').textContent =
    stopped() ||
    (free
      ? `${n} fråga kvar idag`
      : name
        ? `Pilen bygger en ny scen, ${n} kvar idag`
        : `${n} ${n === 1 ? 'ny scen' : 'nya scener'} kvar idag`);
  $('#start .ask button').disabled = Boolean(stopped());
}
/** An honest no: what is nearest to the question, and the coach, who answers in words. */
function sorry(q) {
  const near = LIBRARY.find(
    (s) => s.ask === (FAR.find(([words]) => words.test(q)) || FAR.at(-1))[1],
  );
  $('#start').classList.add('no');
  $('#start .lab').innerHTML = '<b>Det kan jag inte visa än</b>Men det här ligger nära.';
  $('#start .offers').innerHTML =
    offer(near, 'Spelas direkt') +
    `<button data-do="coach"><img src="cards/coach.svg" alt=""><span>Fråga AI-coachen<small>Svarar med ord</small></span>${CHEVRON}</button>`;
  $('#start .left').textContent = `Frågan räknas inte, ${page.me.scenes} kvar idag`;
}
const item = (text) =>
  `<div><i><svg width="12" height="12" viewBox="0 0 12 12"><path d="M2.5 6.3l2.3 2.3 4.7-5" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></i>${text}</div>`;
/** A question in the learner's own words: the scene is built in front of the learner, and stays there. */
async function ask(q) {
  if (stopped() || S.asks) return;
  const name = match(q);
  // The question is read, and the scene is written and checked, before anything else happens.
  S.asks = true;
  $('#start').classList.add('reads');
  $('#start .left').textContent = 'Läser din fråga …';
  $('#q').blur();
  await wait(name ? 1100 : 1700);
  S.asks = false;
  $('#start').classList.remove('reads');
  if (S.sheet !== 'start') return;
  if (!name) {
    sorry(q.toLowerCase());
    return;
  }
  Object.assign(S, { mode: 'build', away: true });
  sheet(null);
  $('.veil').classList.add('on');
  await wait(320);
  page.el.classList.add('away');
  // Whatever the card was building is left out now.
  wanted = null;
  await work;
  // The sheet of the scene says what is ready, and the road is drawn over it, where the scene will stand.
  const { place, close = 0, made, kind } = SCENES[name],
    plan = place();
  tell({ title: 'Bygger scenen', more: `<div class="made">${made.map(item).join('')}</div>` });
  const check = (i) => $$('.made div')[i].classList.add('on');
  w.plan = plan;
  cam.close = close;
  setCam('above', S.high);
  sketch(plan);
  await wait(900);
  check(0);
  await wait(650);
  S.name = null;
  const sit = { scene: name, kind };
  await ready(sit);
  S.mode = 'build';
  check(1);
  setCam('above', S.high);
  draw(0.016);
  await wait(420);
  check(2);
  await wait(700);
  $('.veil').classList.remove('on');
  $('#step').classList.add('turns');
  await wait(160);
  $('#q').value = '';
  page.me.scenes -= 1;
  page.keep(name, ...NAMES[name]);
  S.kept = true;
  run(sit);
  // A scene that drives off at once lets the sheet go down first.
  if (S.sheet !== 'step') await wait(420);
  $('#step').classList.remove('turns');
  await wait(500);
  $('.plan').innerHTML = '';
}
const picks = () =>
    $$('.pick[data-of]').forEach((p) =>
      $$('button', p).forEach((b) => b.classList.toggle('on', S[p.dataset.of] === b.dataset.v)),
    ),
  /** The learner's foot. The first time it is what sets everyone in motion. */
  press = (on) => {
    $('.pedal').classList.toggle('down', on);
    if (S.mode !== 'live') return;
    if (on) live.going = true;
    live.drive(on);
  },
  blink = (side) => {
    if (S.mode !== 'live') return;
    live.blink(side);
    feel('choice');
    sound.wake();
  };
function weather() {
  if (S.sheet !== 'weather') {
    S.back = S.sheet;
    picks();
    $('#weather .note').textContent = S.fps ? `${S.fps} bilder i sekunden på din telefon` : '';
    sheet('weather');
    show('.drive', false);
    return;
  }
  if (S.back) sheet(S.back);
  else sheet(null);
  if (S.mode === 'live') show('.drive', true);
  if (sc.kind === 'stop' && S.kind !== S.run.kind) stopScene(S.speed, false);
}
const DO = {
    home,
    leave,
    begin,
    lock: () => lock(),
    more: () => lock(true),
    asking: () => {
      offers();
      over('start');
    },
    road: () => over('road'),
    shut,
    way: () => toast('Hela vägen finns inte i demon'),
    coach: () => toast('AI-coachen finns inte i demon'),
    back: () => toast('Hem finns inte i demon'),
    again: () => start(),
    try: () => lesson(),
    see: () => review(S.review.i),
    seen: report,
    sound: () => {
      sound.toggle();
      $('.sound').classList.toggle('mute', !sound.on);
    },
    weather,
    ask: () => ask($('#q').value || $('#q').placeholder),
    drive: runOrder,
    solve: () => {
      S.picked = [...sc.order];
      runOrder();
    },
    yes: () => answer(true),
    no: () => answer(false),
  },
  answer = (g) => {
    S.guess = g;
    S.mode = 'stopRun';
    S.pace = 0.8;
    sheet(null);
  };
app.addEventListener('pointerdown', () => sound.wake(), { capture: true });
app.addEventListener('click', (e) => {
  const b = e.target.closest('button, .dim');
  if (!b) {
    if (e.target.tagName === 'CANVAS') {
      const { left, top } = app.getBoundingClientRect();
      if (S.mode === 'order') pick(e.clientX - left, e.clientY - top);
      else if (S.mode === 'play' && !S.dragged) S.pause = !S.pause;
    }
    return;
  }
  const d = b.dataset;
  if (d.blink || b.classList.contains('pedal')) return;
  feel(d.view || d.speed || d.v ? 'choice' : 'press');
  if (d.view) {
    S.view = d.view;
    show('.sit', false);
    S['.sit'] = true;
    look();
    if (d.view === 'seat') {
      $('.around').style.bottom = `${S.mode === 'live' ? 112 : S.high * size()[1] + 40}px`;
      hint('.around');
    }
  } else if (d.kind) {
    // The next situation of the kind.
    const sit = page.of(d.kind);
    if (sit === page.sit) begin();
    else enter(sit, $('.art', b));
  } else if (d.own) {
    const q = page.me.own[d.own];
    enter({ ...q, scene: q.ask, kind: SCENES[q.ask].kind }, $('img', b), q.picture);
  } else if (d.play) {
    if (page.me.free && S.sheet === 'start') page.me.scenes -= 1;
    enter({ scene: d.play, kind: SCENES[d.play].kind }, $('img', b), d.src);
  } else if (d.see) review(Number(d.see));
  else if (d.speed) stopScene(Number(d.speed), false);
  else if (d.v) {
    S[b.parentNode.dataset.of] = d.v;
    w.weather(S.kind, S.light);
    picks();
  } else DO[d.do]?.();
});
$('#q').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') DO.ask();
});
$('#q').addEventListener('input', offers);
// The sheet with the field stands on the phone's keyboard. ?keys=322 stands in for one of that height.
const seen = window.visualViewport;
function keys() {
  const high = Number(Q.get('keys')) || size()[1] - seen.height - seen.offsetTop,
    on = high > 90 && S.sheet === 'start';
  app.style.setProperty('--keys', `${on ? high : 0}px`);
  app.classList.toggle('typing', on);
}
for (const n of ['resize', 'scroll']) seen.addEventListener(n, keys);
$('#road .offers').innerHTML = offer(LIBRARY.at(-1), 'Göteborg');
for (const [n, on] of [
  ['pointerdown', true],
  ['pointerup', false],
  ['pointercancel', false],
  ['pointerleave', false],
])
  $('.pedal').addEventListener(n, (e) => {
    e.preventDefault();
    press(on);
  });
$('.drive').addEventListener('contextmenu', (e) => e.preventDefault());
// One thumb holds the pedal while the other blinks, and then the browser gives no click. A screen reader
// and a keyboard give only that.
for (const b of $$('[data-blink]')) {
  b.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    blink(Number(b.dataset.blink));
  });
  b.addEventListener('click', (e) => e.detail || blink(Number(b.dataset.blink)));
}
// On a computer the space bar is the pedal, and the arrow keys are the blinkers.
const KEYS = { ' ': 0, ArrowUp: 0, ArrowLeft: -1, ArrowRight: 1 };
addEventListener('keydown', (e) => {
  if (S.mode !== 'live' || !(e.key in KEYS)) return;
  e.preventDefault();
  if (e.repeat) return;
  if (KEYS[e.key]) blink(KEYS[e.key]);
  else press(true);
});
addEventListener('keyup', (e) => KEYS[e.key] === 0 && press(false));
addEventListener('blur', () => press(false));
if (matchMedia('(hover: hover) and (pointer: fine)').matches)
  $('.pedal small').textContent = 'Mellanslag kör, pilarna blinkar';
$('.sound').classList.toggle('mute', !sound.on);
// In the car a finger that draws the picture sideways turns the head, and lets it go back after a while.
$('canvas').addEventListener('pointerdown', (e) => {
  S.dragged = false;
  if (cam.view !== 'seat') return;
  drag = { id: e.pointerId, x: e.clientX, from: S.turn };
  e.target.setPointerCapture(e.pointerId);
});
$('canvas').addEventListener('pointermove', (e) => {
  if (e.pointerId !== drag?.id) return;
  const by = e.clientX - drag.x;
  if (Math.abs(by) > 6) S.dragged = true;
  if (S.dragged) {
    S.turn = clamp(drag.from + (by / size()[0]) * 2.1, -1.9, 1.9);
    show('.around', false);
  }
});
for (const n of ['pointerup', 'pointercancel'])
  $('canvas').addEventListener(n, (e) => {
    if (e.pointerId !== drag?.id) return;
    drag = null;
    S.until = S.clock + 1.6;
  });

// ---------------------------------------------------------------- time
/** One step in time, for the screen and for the film alike. */
function tick(dt) {
  if (S.busy || !A) return;
  S.clock += dt;
  if (S.mode === 'held' && !S.away) {
    // The card: the picture follows the page, rests when it is out of sight and saves the battery.
    const at = page.window();
    S.moves = Math.abs(at.top - cam.window.top) > 0.1;
    if (at.top + at.height < 40 || (!S.moves && !FILM && (S.odd = !S.odd))) return;
    cam.window = at;
  }
  const open_ = S.sheet === 'weather',
    len = (S.run.frames.length - 1) / 30;
  if (!open_) {
    if (S.mode === 'live') drive(dt);
    else if (S.mode === 'play' && !S.pause) {
      S.t += dt * (sc.steps[S.step].pace || 1);
      const i = sc.steps.findLastIndex((q) => S.t >= q.at);
      if (i > S.step) goStep(i);
      const a = sc.steps[S.step].at,
        z = sc.steps[S.step + 1]?.at ?? len;
      fill(S.step, clamp((S.t - a) / (z - a), 0, 1));
      if (S.t >= len) {
        S.t = len;
        S.mode = 'end';
        tell({
          title: 'Nu är det din tur',
          text: sc.turn,
          buttons: [
            ['Se igen', 'again', 1],
            ['Prova själv', 'try'],
          ],
        });
      }
    } else if (S.mode === 'review') {
      const { from, to, at, who } = S.review;
      S.t = Math.min(to, S.t + dt * (S.t < at - 1.6 ? 0.9 : 0.5));
      S.mark = S.t > at - 1.3 && who ? who : null;
    } else if (S.mode === 'orderRun') {
      S.t = Math.min(len, S.t + dt);
      if (!S.bad) S.glance = S.t < 3 ? -0.75 : S.t < 6 ? 0.8 : 0;
      if (S.t >= len) orderEnd();
    } else if (S.mode === 'stopAsk') {
      S.t += dt;
      if (S.t >= sc.event + 0.3) stopAsk();
    } else if (S.mode === 'stopRun') {
      S.t = Math.min(len, S.t + dt * S.pace);
      if (S.t >= len) stopEnd();
    }
  }
  draw(dt);
}
/** Draws the next picture of a film, with everything that moves on the page dt seconds later. */
async function frame(dt) {
  film.now += dt * 1000;
  const due = film.due.filter((q) => q.at <= film.now);
  film.due = film.due.filter((q) => q.at > film.now);
  due.forEach((q) => q.r());
  do await breathe();
  while (S.busy);
  tick(dt);
  for (const a of document.getAnimations()) {
    a.pause();
    const end = a.effect.getComputedTiming().endTime,
      at = (a.currentTime ?? 0) + dt * 1000;
    if (at < end) a.currentTime = at;
    else a.finish();
  }
}
/** How many points the picture has for each of the page's. The device remembers it to the next time. */
const LEAST = 0.9,
  sharp = (ratio) => {
    w.r.setPixelRatio(ratio);
    w.size(...size());
    localStorage.setItem('ratio', ratio.toFixed(2));
  };
/**
 * A device that draws fewer than 48 pictures in a second gets fewer points in each, after half a second.
 * When that does not help, something else holds it back, such as a phone that saves its battery, and the
 * picture is as sharp as before again.
 */
let slower = null;
function suit(fps) {
  const ratio = w.r.getPixelRatio();
  if (slower) {
    if (slower.settled) return;
    if (fps < slower.fps * 1.08) {
      slower.settled = true;
      sharp(slower.ratio);
      return;
    }
    slower = null;
  }
  if (fps >= 48 || ratio <= LEAST) return;
  slower = { fps, ratio };
  sharp(Math.max(LEAST, ratio * Math.min(0.88, Math.sqrt(fps / 54))));
}
let last = 0,
  count = 0,
  since = 0;
function loop(now) {
  const dt = Math.min(0.1, (now - last) / 1000 || 0.016);
  last = now;
  tick(dt);
  count++;
  if (S.busy || !S.away) {
    count = 0;
    since = now;
  } else if (now - since > 500) {
    S.fps = Math.round((count * 1000) / (now - since));
    count = 0;
    since = now;
    if (!Q.has('ratio')) suit(S.fps);
  }
  requestAnimationFrame(loop);
}
try {
  useSeams(await seams());
  M = Object.fromEntries(
    await Promise.all(
      [
        'car',
        'car-far',
        'bus',
        'truck',
        'driver',
        'bike',
        'rider',
        'adult',
        'child',
        'man',
        'cockpit',
      ].map(async (n) => [n, await load(n)]),
    ),
  );
  C = new Cockpit(M.cockpit);
  G = windscreen();
  await document.fonts.load('600 40px "Readex Pro"');
  Object.assign(window, {
    // Lets someone drive the lesson, by the book or with a mistake of their own.
    drives: (how) => Object.assign(live, { pilot: new Learner(live, how), going: true }),
    S,
    w,
    cam,
    tick,
    frame,
    DO,
    ask,
    blink,
    review,
    sheet,
    look,
    stopScene,
    press,
    pick,
    open,
    draw,
    ready,
    enter,
    start,
    setCam,
    page,
    wake,
  });
  for (const [n, get] of Object.entries({ sc: () => sc, live: () => live, A: () => A, C: () => C }))
    Object.defineProperty(window, n, { get });
  if (!FILM) requestAnimationFrame(loop);
  await wake();
  document.title = 'ok';
} catch (e) {
  console.error(e.stack);
  document.title = 'error ' + e.message;
}
