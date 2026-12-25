// The player: the learner asks, the scene is built, it explains or asks back, and the learner tries it.
import * as THREE from 'three';
import { Actors } from './actors.js';
import { Camera } from './camera.js';
import { Cockpit } from './cockpit.js';
import { clamp } from './flat.js';
import { busy } from './flow.js';
import { edges } from './ground.js';
import { load, seams } from './load.js';
import { sideMirror, useSeams } from './materials.js';
import { SCENES, build, mistake, nearMiss, playOrder, stopping } from './scenes.js';
import { Traffic } from './traffic.js';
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
const w = new World($('canvas'), {
    ratio: Number(Q.get('ratio')) || Math.min(devicePixelRatio, 2),
    shadow: Number(Q.get('shadow')) || 2048,
  }),
  cam = new Camera(w),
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
    tries: Math.floor(Math.random() * 12),
  };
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
const ICON = {
  good: '<svg width="24" height="24" viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="#166534"/><path d="M7.4 12.4l3.1 3.1 6.2-6.6" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  bad: '<svg width="24" height="24" viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="#b42318"/><path d="M8.2 8.2l7.6 7.6M15.8 8.2l-7.6 7.6" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></svg>',
};

// ---------------------------------------------------------------- the sheet, the buttons round the scene and what they show
function sheet(id) {
  $$('.sheet').forEach((q) => q.classList.toggle('on', q.id === id));
  const el = id && $('#' + id);
  S.high = el ? (el.offsetHeight - 24) / size()[1] : 0;
  S.sheet = id;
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
  A.cast(sc.run.T.users);
  C.place(sc.plan);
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
  const left = live ? live.left : S.mode === 'play' && sc.steps[S.step].left;
  if (left) return towards(sc.plan.comes('S'), at);
  return S.mode === 'orderRun' ? S.glance || 0 : 0;
}
/** One picture: where everyone is, the camera, and the inside of the car when we sit in it. */
function draw(dt) {
  let a, b, k;
  if (live) {
    a = b = live.T.users.map((u) => ({
      s: u.s,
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
  const you = A.by.you,
    me = you.o,
    at = me.userData.at;
  if (S.frozen) at.v = S.frozen.v;
  // The pedal hides the lowest part of the picture, so the place stands a little higher over it.
  const high = S.mode === 'live' && cam.view !== 'seat' && !S.sheet ? 0.13 : S.high;
  cam.sheet += (high - cam.sheet) * Math.min(1, dt * 7);
  if (!drag && S.clock > (S.until || 0)) S.turn *= Math.exp(-dt * 3.4);
  const inside = cam.step(dt, at, { glance: clamp(facing(at) + S.turn, -1.7, 1.9) });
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
      blink: at.blink ? ((S.clock * 1.45) % 1 < 0.52 ? -at.blink : 0) : 0,
      limit: sc.limit,
      x: at.x,
      y: at.y,
      a: at.a,
      way: you.u.way,
      s: at.s,
      next: sc.next || '',
    });
    me.updateMatrixWorld(true);
    if (FILM || (S.n = (S.n || 0) + 1) % 2 === 0) C.mirror(w.r, w.s, me);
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
function drive(dt) {
  const { T, me } = live,
    n = Math.max(1, Math.round(dt * 60));
  for (let i = 0; i < n && !live.done; i++) {
    const was = me.s + me.size.front;
    T.step(1 / 60);
    const nose = me.s + me.size.front,
      g = me.mine.find((q) => was <= q.at + 0.3 && nose > q.at + 0.3),
      b = g && T.free({ ...me, s: me.s - 0.3 }, g, true);
    if (b && !live.bad) live.bad = { b, g, t: T.t };
    // What was wrong is what the learner did at the line. It ends before anyone is hit.
    const hit = T.crash(live.bad ? 0.42 : 0, me);
    if (hit) live.bad ||= { b: hit.find((u) => u !== me), g: me.mine[0], t: T.t };
    if (live.bad && (hit || T.t > live.bad.t + 1.6)) live.done = 'wrong';
    if (!live.done && sc.until(T)) live.done = 'right';
  }
  // At the crossing one looks ahead, for those who walk, and after it to the left.
  const left = me.mine[0].at - me.s - me.size.front;
  live.left = left > -2.5 && left < (live.feet ? me.way.yieldAt - me.way.zebraIn + 0.4 : 18);
  // Whether there was room to drive in while the learner stood and waited.
  const room = left > 0 && left < 2.5 && me.v < 0.3 && !S.press && !T.free(me, me.mine[0]);
  live.room = room ? (live.room || 0) + dt : 0;
  if (live.room > 2.2) live.missed = true;
  if (live.done && S.mode === 'live') {
    S.mode = 'judged';
    press(false);
    show('.pedal', false);
    judge();
  }
}
function judge() {
  const ok = live.done === 'right',
    { b, g } = live.bad || {},
    walks = b?.kind === 'walk',
    lane = g?.kind === 'lane';
  if (!ok) look('above');
  S.mark = ok ? null : b.id;
  tell({
    verdict: ok ? 'good' : 'bad',
    title: ok ? 'Rätt' : 'Inte riktigt',
    text: ok
      ? `${sc.good(live.feet)}${live.missed ? ' Det fanns en lucka tidigare som du hade hunnit med.' : ''}`
      : walks
        ? `${b.name} skulle just gå över. Du väntar före övergångsstället.`
        : lane
          ? `${b.name} körde i högra körfältet. Du väntar tills det är fritt.`
          : `${b.name} var redan i rondellen. Den som kör in väjer.`,
    law: walks ? '3 kap. 61 §' : lane ? '3 kap. 43 §' : '3 kap. 22 §',
    buttons: [
      ['Se scenen', 'again', 1],
      [ok ? 'Kör igen' : 'Försök igen', 'try'],
    ],
  });
}
/** The learner drives: the pedal is the only thing to hold, and the car steers itself along its way. */
function trial() {
  // Another traffic each time.
  const seeds = sc.flow.seeds,
    seed = Number(Q.get('seed')) || seeds[S.tries++ % seeds.length],
    T = new Traffic(busy(sc, sc.plan, seed)),
    me = T.by.you;
  me.mine = me.gates;
  me.gates = [];
  me.behind = me.mine[0].at + 0.3;
  me.foot = (_, u, a) => (S.press ? a : -4.2);
  live = { T, me, feet: T.users.some((u) => u.kind === 'walk' && !u.when) };
  A.cast(T.users);
  Object.assign(S, { mode: 'live', press: false, mark: null });
  segs(0);
  look();
  sheet(null);
  show('.pedal', true);
  if (S.view !== 'seat') hint('.sit');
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
        ['Klar', 'home'],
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
function stopScene(speed = sc.speed, asked = true) {
  S.speed = speed;
  cast(stopping(sc, sc.plan, speed, S.kind));
  Object.assign(S, {
    mode: asked ? 'stopAsk' : 'stopRun',
    t: asked ? 0 : 0.9,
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

// ---------------------------------------------------------------- what the learner asks
const start = () => {
  S.mark = null;
  show('.top', true);
  show('.views', true);
  show('.pedal', false);
  show('.spot', Boolean(sc.spot));
  $('.spot b').textContent = sc.spot || '';
  ({ explain, order, stop: () => stopScene() })[sc.kind]();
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
async function ask(q) {
  const name = match(q);
  if (!name) {
    $('.note').textContent = 'Demon kan bara svara på frågorna i listan.';
    return;
  }
  $('#q').blur();
  S.mode = 'build';
  sheet(null);
  $('.veil').classList.add('on');
  const el = $('.say'),
    rows = $$('div', el);
  $('b', el).textContent = 'Bygger scenen';
  rows.forEach((r, i) => {
    r.className = '';
    r.innerHTML = `<i><svg width="12" height="12" viewBox="0 0 12 12"><path d="M2.5 6.3l2.3 2.3 4.7-5" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></i>${SCENES[name].made[i]}`;
  });
  await wait(320);
  const plan = SCENES[name].place();
  w.plan = plan;
  setCam('above', 0.2);
  sketch(plan);
  el.classList.add('on');
  await wait(500);
  rows[0].classList.add('on');
  await wait(650);
  S.busy = true;
  await open(name);
  S.busy = false;
  rows[1].classList.add('on');
  setCam('above', 0.2);
  S.high = 0.2;
  draw(0.016);
  await wait(420);
  rows[2].classList.add('on');
  await wait(600);
  el.classList.remove('on');
  $('.veil').classList.remove('on');
  await wait(500);
  $('.plan').innerHTML = '';
  start();
}
function home() {
  cast(sc.run);
  Object.assign(S, { mode: 'home', t: 0, picked: [], frozen: null, mark: null });
  lay(null);
  show('.top', false);
  show('.views', false);
  show('.spot', false);
  show('.pedal', false);
  show('.sit', false);
  show('.around', false);
  cam.to('above');
  sheet('start');
}
const picks = () =>
    $$('.pick[data-of]').forEach((p) =>
      $$('button', p).forEach((b) => b.classList.toggle('on', S[p.dataset.of] === b.dataset.v)),
    ),
  press = (on) => {
    S.press = on;
    $('.pedal').classList.toggle('down', on);
  };
function weather() {
  if (S.sheet !== 'weather') {
    S.back = S.sheet;
    picks();
    sheet('weather');
    show('.pedal', false);
    return;
  }
  if (S.back) sheet(S.back);
  else sheet(null);
  if (S.mode === 'live') show('.pedal', true);
  if (sc.kind === 'stop' && S.kind !== S.run.kind) stopScene(S.speed, false);
}
const DO = {
    home,
    again: () => start(),
    try: trial,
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
app.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) {
    if (e.target.tagName === 'CANVAS') {
      if (S.mode === 'order') pick(e.clientX, e.clientY);
      else if (S.mode === 'play' && !S.dragged) S.pause = !S.pause;
    }
    return;
  }
  const d = b.dataset;
  if (d.view) {
    S.view = d.view;
    show('.sit', false);
    S['.sit'] = true;
    look();
    if (d.view === 'seat') {
      $('.around').style.bottom = `${S.mode === 'live' ? 112 : S.high * size()[1] + 40}px`;
      hint('.around');
    }
  } else if (d.ask) ask(d.ask);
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
$('.pedal').addEventListener('contextmenu', (e) => e.preventDefault());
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
  const open_ = S.sheet === 'weather',
    len = (S.run.frames.length - 1) / 30;
  if (!open_) {
    if (S.mode === 'live') drive(dt);
    else if (S.mode === 'home') {
      if (sc.kind === 'explain') S.t = (S.t + dt) % len;
    } else if (S.mode === 'play' && !S.pause) {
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
$('.rows').innerHTML = [
  ['Hur funkar en rondell?'],
  ['Vilket körfält i en dubbel rondell?'],
  ['Vem kör först i en korsning?'],
  ['Hinner jag stanna vid en skola?'],
  ['Danska vägen i Göteborg', 'Riktig plats'],
]
  .map(
    ([t, tag]) =>
      `<button data-ask="${t}"><span>${t}</span>${tag ? `<em>${tag}</em>` : ''}<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#93402b" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg></button>`,
  )
  .join('');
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
let last = 0,
  count = 0,
  since = 0,
  slow = 0;
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
  last = now;
  tick(dt);
  count++;
  if (now - since > 1000) {
    S.fps = Math.round((count * 1000) / (now - since));
    count = 0;
    since = now;
    if (S.mode === 'home' && S.clock > 2.5)
      $('.note').textContent = `Demo med färdiga svar. ${S.fps} bilder i sekunden.`;
    if (!Q.has('ratio') && !S.busy) {
      slow = S.fps < 36 ? slow + 1 : 0;
      if (slow > 2 && w.r.getPixelRatio() > 1) {
        w.r.setPixelRatio(Math.max(1, w.r.getPixelRatio() - 0.3));
        w.size(...size());
        slow = 0;
      }
    }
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
  await open(Q.get('scene') || 'rondell');
  Object.assign(window, {
    S,
    w,
    cam,
    tick,
    frame,
    DO,
    ask,
    sheet,
    look,
    stopScene,
    press,
    pick,
    open,
    start,
    setCam,
  });
  for (const [n, get] of Object.entries({ sc: () => sc, live: () => live, A: () => A, C: () => C }))
    Object.defineProperty(window, n, { get });
  setCam('above', 0.3);
  if (!FILM) requestAnimationFrame(loop);
  home();
  $('.veil').classList.remove('on');
  document.title = 'ok';
} catch (e) {
  console.error(e.stack);
  document.title = 'error ' + e.message;
}
