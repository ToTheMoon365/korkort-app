// The player: the page of the simulator opens a situation or a scene that the learner asks for, it
// asks or explains, and the learner tries it.
import * as THREE from 'three';
import { Actors } from './actors.js';
import { Camera, ease } from './camera.js';
import { FAR, KINDS, POSTS, PROPOSED, ROUNDS, other } from './cards.js';
import { Cockpit } from './cockpit.js';
import { Course } from './course.js';
import { clamp } from './flat.js';
import { ending } from './end.js';
import { edges } from './ground.js';
import { Home, mark, picture } from './home.js';
import { Learner } from './learner.js';
import { load, seams } from './load.js';
import { Marks } from './marks.js';
import { sideMirror, useSeams } from './materials.js';
import { Round } from './round.js';
import { RULES, called, heads, mistake, reason, together, why } from './rules.js';
import { SCENES, build, nearMiss, playOrder, stopping } from './scenes.js';
import { Sound } from './sound.js';
import { Lesson } from './teacher.js';
import { graded, result, Tutor } from './tutor.js';
import { windscreen } from './weather.js';
import { aid, facts, listed, meter, ordered, scales, sections } from './words.js';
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
    // Who uses a screen reader or has asked for less motion chooses from a list, in pictures that stand still.
    list: Q.has('list') || matchMedia('(prefers-reduced-motion: reduce)').matches,
    // The five situations of a kind, while the learner goes through them.
    round: null,
  },
  sound = new Sound(),
  tutor = new Tutor(app, { wait, sound }),
  course = new Course();
app.classList.toggle('framed', Q.has('frame'));
let M,
  A,
  C,
  G,
  LAWS,
  sc,
  live = null,
  drag = null,
  marks = null;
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
const OVER = ['start', 'road', 'lock', 'law'];
function sheet(id) {
  // The wording of the law lies over the sheet that it was opened from.
  const under = id === 'law' ? 'step' : id,
    dim = $('.dim');
  $$('.sheet').forEach((q) => q.classList.toggle('on', q.id === id || q.id === under));
  if (id === 'law') dim.classList.add('high');
  else wait(320).then(() => S.sheet !== 'law' && dim.classList.remove('high'));
  dim.classList.toggle('on', OVER.includes(id));
  const el = under && $('#' + under);
  S.high = el ? (el.offsetHeight - 24) / size()[1] : 0;
  S.sheet = id;
  keys();
}
/**
 * Fills the sheet of the scene: a title with where one is in the round, a text with a row for each
 * sentence, the law, what is drawn for it alone and the buttons: [text, what it does, soft, waits].
 */
function tell({ title = '', text = '', law = '', more = '', buttons = [], verdict = '', count }) {
  const el = $('#step'),
    at = count ?? S.round?.count;
  for (const tone of ['good', 'help', 'bad']) el.classList.toggle(tone, verdict === tone);
  $('h2', el).innerHTML =
    `<span class="${verdict ? `verdict ${verdict}` : ''}">${verdict ? ICON[verdict] : ''}${title}</span>${at ? `<em>${at}</em>` : ''}`;
  $('p', el).innerHTML = []
    .concat(text)
    .filter(Boolean)
    .map((q) => `<span>${q}</span>`)
    .join('');
  $('.law', el).innerHTML = law ? `<span>Trafikförordningen <b>${law}</b></span>` : '';
  $('.more', el).innerHTML = more;
  $('.btns', el).innerHTML = buttons
    .map(
      ([t, act, soft, waits]) =>
        `<button class="btn ${soft ? 'soft' : ''}" data-do="${act}"${waits ? ' disabled' : ''}>${t}</button>`,
    )
    .join('');
  sheet('step');
}
const show = (q, on) => $(q).classList.toggle('hide', !on),
  views = () =>
    $$('[data-view]').forEach((b) => b.classList.toggle('on', b.dataset.view === cam.view)),
  look = (v = S.view) => {
    cam.to(v, S.list ? 0.001 : undefined);
    views();
  },
  /** What the scene has round it: the close button, the views and the name of a real place. */
  around = (on) => {
    show('.top', on);
    show('.views', on);
    // The road and the light of a street are among the things that the learner changes in the sheet.
    $('.views').classList.toggle('fixed', sc.kind === 'stop');
    $('.sound').classList.toggle('mute', !sound.on && sc.kind === 'explain');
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
/** What tells one place from another: the scene, and who meets in it. */
const place = ({ scene, meet = '' }) => `${scene} ${meet}`,
  /** What a situation says of the car, the road, the light and the driver. */
  given = ({ speed, weather: road, light, driver, gap }) =>
    Object.fromEntries(
      Object.entries({ speed, road, light, driver, gap }).filter(([, v]) => v !== undefined),
    );
/** Builds the place and everyone in it from the description of the scene. */
async function open(sit) {
  if (w.here) w.clear();
  sc = build(sit.scene, { meet: sit.meet, ...given(sit) });
  cam.close = sc.close || 0;
  w.place(sc.plan);
  await breathe();
  await w.village();
  w.weather(S.kind, S.light);
  await breathe();
  A = new Actors(w, M);
  w.here.add(course.o);
  marks = new Marks(w.here);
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
  Object.assign(S, { t: 0, name: sit.scene, at: place(sit), run: sc.run, picked: [] });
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
/** What one has to see of the street: from the car, or from where the ball came, past the child. */
function stretch(at) {
  const { gap } = S.run.o,
    from = sc.line - gap;
  return [
    sc.plan.lane,
    Math.min(from - 6.5, at.y - 4.5),
    Math.max(sc.line + 20, S.mode === 'judged' ? from + S.run.need + 9 : 0),
  ];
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
  cam.stretch = S.run.o && S.mode !== 'held' ? stretch(A.by.you.o.userData.at) : null;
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
/** What one sees of the rule in the scene, by who had to wait and why. */
const SAYS = { right: 'Från höger', left: 'Mötande', give: 'Huvudled', stop: 'Huvudled' };
/** What stands over the scene: a mark, the numbers of the order, which car is the learner's, and its sign. */
function labels() {
  if (S.mark) return [{ id: S.mark, kind: 'mark', html: '!' }];
  if (S.mode === 'stopWait') return [{ id: 'ball', kind: 'say', html: `${S.what.gap} m` }];
  if (sc.kind === 'stop' && S.mode === 'judged')
    return [{ id: 'kid', kind: 'say', html: 'Barnet' }];
  if (sc.kind !== 'order' || !['order', 'orderRun', 'judged'].includes(S.mode)) return [];
  if (S.bad && S.mode === 'judged') {
    const { a, b, rule } = S.bad;
    return [
      { id: b, kind: 'say', html: b === 'you' ? 'Du' : SAYS[rule] },
      {
        ...A.by[a].u.way.at(70 - sc.plan.line),
        z: 0,
        kind: 'say waits',
        on: '-50%, 0',
        html: a === 'you' ? 'Här väntar du' : 'Väntar här',
      },
    ];
  }
  const sign = sc.plan.signs.S,
    list = S.picked.map((id, i) => ({
      id,
      kind: S.solved ? 'good' : '',
      html: i + 1,
      asked: true,
    }));
  // Who has no number yet is only named at the edge, when the picture does not show it.
  if (S.mode === 'order')
    for (const id of sc.order.filter((q) => !S.picked.includes(q)))
      list.push({ id, kind: 'say', html: id === 'you' ? 'Du' : '', asked: true });
  if (sign && S.mode !== 'orderRun' && cam.view !== 'seat') {
    const [x, y] = sc.plan.post('S').at;
    // Beside the car, so that its number has room.
    list.push({
      x,
      y,
      z: 3,
      kind: 'sign',
      lean: 0.22,
      html: `<img src="signs/sign-${sign}.svg" alt="">`,
    });
  }
  return list;
}
/** How high what stands over someone is. */
const TOPS = { truck: 3.4, bus: 3.3, ball: 0.5, walk: 1.5 };
/** Where the buttons of the views stand: from and to how far down, and how far in from the right. */
const BAR = [80, 340, 66];
/** Where the hub of the steering wheel is in the learner's car: ahead, to the left and up. */
const HUB = [0.5, 0.36, 0.82];
/** The point in the world that a label belongs to: over someone, or on the wheel of whoever sits in the car. */
function anchor(v, { id, x, y, z, kind }) {
  if (!id) return v.set(x, y, z);
  const { o, u } = A.by[id],
    { a } = o.userData.at,
    inside = id === 'you' && cam.view === 'seat',
    // Over the driver, who sits far ahead in a bus and in a truck.
    far = inside ? HUB[0] : kind === 'say' ? 0 : Math.max(0, u.size.front - 2.6) * 0.8,
    left = inside ? HUB[1] : 0,
    top = inside ? HUB[2] : TOPS[u.kind] || (cam.view === 'above' ? 2.1 : 1.6);
  return v.set(
    o.position.x + Math.cos(a) * far - Math.sin(a) * left,
    o.position.y + Math.sin(a) * far + Math.cos(a) * left,
    top,
  );
}
/** A label at the edge of the picture: which way to look, who stands there, and its number when it has one. */
const beside = (side, id, i) => {
  const parts = [
    `<svg viewBox="0 0 8 14" width="7" height="12" aria-hidden="true"><path d="${side === 'left' ? 'M7 1 1 7l6 6' : 'm1 1 6 6-6 6'}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    i ? `<i>${i}</i>` : '',
    big(A.by[id].u),
  ];
  return (side === 'left' ? parts : parts.reverse()).join('');
};
function pins() {
  const el = $('.pins'),
    list = labels(),
    v = new THREE.Vector3(),
    [W, H] = size(),
    count = { left: 0, right: 0 };
  while (el.childElementCount < list.length) el.insertAdjacentHTML('beforeend', '<b></b>');
  while (el.childElementCount > list.length) el.lastChild.remove();
  S.spots = {};
  list.forEach((q, i) => {
    const b = el.children[i],
      { id, asked } = q;
    let { kind, html, lean = 0.5, on = `${-100 * lean}%, -100%` } = q;
    anchor(v, q).applyMatrix4(w.cam.matrixWorldInverse);
    const ahead = v.z < 0,
      side = v.x < 0 ? 'left' : 'right';
    v.applyMatrix4(w.cam.projectionMatrix);
    // From behind the car and from the seat not everyone is in the picture. While the question stands,
    // and when it is answered, the others have their names at the edge.
    const out = asked && (!ahead || Math.abs(v.x) > 1),
      named = out && id !== 'you' && S.mode !== 'orderRun';
    if (named) {
      html = beside(side, id, S.picked.indexOf(id) + 1);
      kind = `beside ${side}${S.solved ? ' good' : ''}`;
      on = side === 'left' ? '0, -50%' : '-100%, -50%';
    }
    const words = `${kind}|${html}`,
      shown = named || (html !== '' && ahead && !out && (!id || A.by[id].o.visible));
    b.style.display = shown ? '' : 'none';
    if (!shown) return;
    if (b.dataset.is !== words) {
      b.dataset.is = words;
      b.className = kind;
      b.innerHTML = html;
      // What is hidden has no width, so it is measured when it is seen.
      b.wide = b.offsetWidth / 2;
    }
    let x_ = ((v.x + 1) / 2) * W,
      y_ = ((1 - v.y) / 2) * H;
    if (named) {
      x_ = side === 'left' ? 8 : W - 8;
      y_ = BAR[1] - 14 + 42 * count[side]++;
    } else {
      // The buttons of the views stand at the right, so a label beside them stays clear of them.
      const over = 2 * b.wide * lean,
        most = W - (y_ > BAR[0] && y_ < BAR[1] ? BAR[2] : 6) - (2 * b.wide - over);
      x_ = clamp(x_, over + 6, most);
    }
    b.style.transform = `translate(${x_}px, ${y_}px) translate(${on})`;
    if (asked)
      S.spots[id] = {
        x: named ? (side === 'left' ? 8 + b.wide : W - 8 - b.wide) : x_,
        y: named ? y_ : y_ - 26,
        wide: b.wide,
        out: named,
      };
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
  if (S.list) return choose();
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
/** What one can do at the line, and what someone who does it drives like. */
const MOVES = [
  ['Du kör in före den', { blind: true }],
  ['Du väntar på en lucka', {}],
  ['Du kör in och stannar i ringen', { stop: 9 }],
];
/** Plays a lesson without showing it, until something holds. */
const until = (holds) => {
  live.going = true;
  for (let i = 0; i < 4000 && !live.done && !holds(); i++) live.step(1 / 30);
  live.events.length = 0;
};
/** In the list the scene stands still where one has to decide, and the learner chooses what to do. */
function choose() {
  const { still } = sc.flow;
  live = teach({ seed: still[S.tries % still.length], to: sc.plan.exits('S')[2] });
  A.cast(live.T.users);
  Object.assign(S, { mode: 'still', mark: null, seen: null });
  live.pilot = new Learner(live, {});
  const at = () =>
    live.at?.g.kind === 'ring' && live.at.far < 2.4 && live.T.free(live.me, live.at.g, true);
  until(at);
  look();
  show('.segs', false);
  tell({
    title: KINDS.choice.title,
    text: at() ? `${at().name} är redan i rondellen.` : 'Du är framme vid rondellen.',
    more: `<div class="listed">${MOVES.map(([text], i) => `<button data-move="${i}"><span><b>${text}</b></span></button>`).join('')}</div>`,
  });
}
function move(i) {
  live.pilot = new Learner(live, MOVES[i][1]);
  until(() => false);
  S.mode = 'judged';
  finish();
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
  answered(seen.right, seen.rules);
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
    more: seen.more + aid([], seen.well),
    buttons: sc.asks
      ? onwards([seen.right ? 'Kör igen' : 'Försök igen', 'try', 1])
      : [
          ['Se scenen', 'again', 1],
          [seen.right ? 'Kör igen' : 'Försök igen', 'try'],
        ],
  });
}
/** The way on from a situation: to the next one of the round, or back to the page. */
const onwards = (soft) =>
  [soft, S.round ? [S.round.last ? 'Se resultatet' : 'Nästa', 'next'] : ['Klar', 'leave']].filter(
    Boolean,
  );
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
    more: row.law ? aid([row.law]) : '',
    buttons: [
      ['Se igen', 'see', 1],
      ['Tillbaka', 'seen'],
    ],
  });
}
// ---------------------------------------------------------------- a scene that asks who drives first
function order() {
  cast(sc.run);
  Object.assign(S, { mode: 'order', t: 0, picked: [], bad: null, solved: false, shown: false });
  segs(0);
  look();
  question();
}
const big = (u) => called(u)[0].toUpperCase() + called(u).slice(1);
/** The question, with what the learner has to go by. The button waits until everyone has a number. */
function question() {
  tell({
    title: sc.title,
    text: [sc.facts, 'Tryck i den ordning de får köra.'],
    more: S.list ? listed(Object.values(sc.by), S.picked, heads, big) : '',
    buttons: [['Kör', 'drive', 0, S.picked.length < sc.order.length]],
  });
}
/** Gives someone the next number, or takes it back. */
function number(id) {
  feel('choice');
  const i = S.picked.indexOf(id),
    { at } = A.by[id].o.userData;
  // In the car the head turns for a moment to who was chosen outside the picture.
  if (i < 0 && cam.view === 'seat' && S.spots?.[id]?.out) {
    S.turn = towards([at.x, at.y], A.by.you.o.userData.at);
    S.until = S.clock + 1.4;
  }
  S.picked = i >= 0 ? S.picked.slice(0, i) : [...S.picked, id];
  question();
}
/** Who was tapped: the one whose label it was, or the one who stands nearest. */
function pick(x, y) {
  const v = new THREE.Vector3(),
    [W, H] = size();
  let best = null;
  for (const { o, u } of A.list) {
    if (!sc.order.includes(u.id)) continue;
    const spot = S.spots?.[u.id],
      on = spot && Math.abs(spot.x - x) < spot.wide + 8 && Math.abs(spot.y - y) < 26,
      // From the seat the wheel is the learner, because one does not see one's own car.
      wheel = u.id === 'you' && cam.view === 'seat',
      pts = (wheel ? [HUB[0]] : [-0.7, 0, 0.7].map((k) => k * u.size.front)).map((k) => {
        v.set(k, wheel ? HUB[1] : 0, 0.8)
          .applyMatrix4(o.matrixWorld)
          .project(w.cam);
        return v.z < 1 ? Math.hypot(((v.x + 1) / 2) * W - x, ((1 - v.y) / 2) * H - y) : 1e9;
      }),
      d = on ? 0 : Math.min(...pts);
    if (d < (wheel ? 80 : 52) && (!best || d < best.d)) best = { d, id: u.id };
  }
  if (best) number(best.id);
}
/** Everyone drives as the learner chose: to the end when it is right, and otherwise until two almost meet. */
function runOrder() {
  S.bad = mistake(sc.duties, S.picked, sc.order);
  S.turns = S.bad ? [] : S.picked;
  cast(S.bad ? nearMiss(sc, sc.plan, S.bad) : playOrder(sc, sc.plan, S.picked));
  marks.clear();
  Object.assign(S, { mode: 'orderRun', t: 0, pace: 1, picked: S.turns, solved: !S.bad, glance: 0 });
  if (S.list) S.t = (S.run.frames.length - 1) / 30;
  sheet(null);
  look(S.bad ? 'above' : S.view);
}
function orderEnd() {
  const { duties: D, by, plan } = sc,
    { bad, turns } = S;
  S.mode = 'judged';
  if (bad) {
    look('above');
    marks.rule(A.by[bad.a].u, A.by[bad.b].u, plan.line);
    answered(false, [rated('miss')]);
    S.shown = true;
    tell({
      verdict: 'bad',
      title: 'Inte riktigt',
      text: why(bad, by),
      more: aid([RULES[bad.rule].law]),
      buttons: [['Se rätt ordning', 'solve']],
    });
    return;
  }
  answered(true, [rated('good')]);
  look('above');
  cast(sc.run);
  Object.assign(S, { t: 0, picked: turns });
  const two = together(turns, D),
    laws = [...new Set(D.map((q) => RULES[q.rule].law))].sort();
  tell({
    verdict: S.shown ? '' : 'good',
    title: S.shown ? 'Rätt ordning' : 'Rätt',
    text: two && `${big(by[two[0]])} och ${called(by[two[1]])} kan köra samtidigt.`,
    more: ordered(turns.map((id) => reason(id, D, by, turns, plan.signs))) + aid(laws),
    buttons: onwards(
      S.round || !S.sit?.id || page.me.free ? ['Se igen', 'solve', 1] : ['En till', 'another', 1],
    ),
  });
}
/** What the answer says of the rule that the situation is about. */
const rated = (grade) => ({ id: sc.rule, title: RULES[sc.rule].title, grade });

// ---------------------------------------------------------------- a scene that asks whether one has time to stop
function stopScene(what = S.what, asked = true, from = sc.event - 2.4) {
  S.what = { ...sc.usual, ...what };
  cast(stopping(sc, sc.plan, S.what));
  Object.assign(S, {
    mode: asked ? 'stopAsk' : 'stopRun',
    t: S.list ? sc.event : asked ? from : sc.event - 1.5,
    pace: 1,
    frozen: null,
    guess: asked ? null : S.guess,
    own: !asked,
    open: asked ? '' : S.open,
  });
  marks.clear();
  segs(0);
  sheet(null);
  look();
}
/** What else the learner has to know: the driver, or what makes the child hard to see. */
const also = ({ driver, light, speed }) =>
  ({ phone: 'Du tittar ner på mobilen.', tired: 'Du har sovit för lite.' })[driver] ||
  (light === 'night' && 'Gatan är mörk och barnet saknar reflex.') ||
  (speed > sc.limit && `Skylten visar ${sc.limit} km/h.`);
function stopAsk() {
  S.mode = 'stopWait';
  marks.strips(sc.plan.lane, sc.line - S.what.gap, [[S.what.gap, '#ffffff', 0.34]]);
  tell({
    title: 'Hinner du stanna?',
    text: [`En boll rullar ut ${S.what.gap} meter framför dig.`, also(S.what)],
    more: facts(S.what),
    buttons: [
      // Neither of them looks like the answer.
      ['Nej', 'no', 1],
      ['Ja', 'yes', 1],
    ],
  });
}
function stopEnd() {
  const r = S.run,
    ok = S.own ? r.stops : S.guess === r.stops;
  S.mode = 'judged';
  if (!S.own)
    answered(ok, [
      { id: S.sit.rule || 'way', title: S.sit.rule || 'Stoppsträcka', grade: ok ? 'good' : 'miss' },
    ]);
  S.frozen = { v: r.stops ? 0 : r.left / 3.6 };
  marks.strips(sc.plan.lane, sc.line - r.o.gap, [
    [r.late, '#56637a'],
    [r.react, '#f2b632'],
    [r.brake, '#e2664a'],
  ]);
  look('above');
  stopTell();
}
/** What the law says of the thing that decides: the driver, or else the speed. */
const LAW = { phone: '4 kap. 10 e §', tired: '3 kap. 1 §' };
/**
 * What the way to a stop was, and the four things to change it with. The choices of the one that is open
 * take the place of the law and the coach, so that the sheet stays as high.
 */
function stopTell() {
  const r = S.run,
    { gap, driver, speed } = r.o,
    ok = S.own ? r.stops : S.guess === r.stops,
    m = Math.round;
  tell({
    verdict: ok ? 'good' : 'bad',
    title: S.own
      ? r.stops
        ? 'Du hinner stanna'
        : 'Du hinner inte stanna'
      : ok
        ? 'Rätt'
        : 'Inte riktigt',
    text: [
      r.late
        ? `I mörkret ser du barnet först på ${gap - r.late} meter.`
        : driver === 'phone'
          ? `Medan du tittar ner kör bilen ${m((speed / 3.6) * 2)} meter.`
          : `Du behöver ${m(r.need)} meter och har ${gap}.`,
      r.stops
        ? `Du stannar ${m(gap - r.need)} meter före barnet.`
        : `Du når barnet i ${r.left} km/h.`,
    ],
    more: `${meter(r)}<div class="lab">Ändra något och prova igen</div>${facts(r.o, S.open || '')}${S.open ? '' : aid([LAW[driver] || sc.law])}`,
    buttons: S.sit.id ? onwards() : [],
  });
}

// ---------------------------------------------------------------- the page, and the window of its card
/** The scene from its start: it explains, or asks. */
const start = () => {
  S.mark = null;
  around(true);
  ({ explain, order, stop: () => stopScene(given(S.sit)), choice: () => lesson() })[
    S.sit?.kind || sc.kind
  ]();
};
/** Builds one thing at a time, and leaves out what nobody waits for any more. */
let work = Promise.resolve(),
  wanted = null;
const ready = (sit) => {
  wanted = sit;
  work = work.then(async () => {
    if (wanted !== sit) return;
    S.busy = true;
    try {
      await hold(sit);
    } finally {
      S.busy = false;
    }
  });
  return work;
};
/** Sets a scene up with its time standing still, as the card shows it until the learner begins. */
async function hold(sit) {
  S.kind = sit.weather || 'dry';
  S.light = sit.light || 'day';
  if (S.at !== place(sit)) await open(sit);
  else w.weather(S.kind, S.light);
  marks.clear();
  Object.assign(S, { mode: 'held', sit, t: sit.from || 0, picked: [], mark: null, frozen: null });
  Object.assign(S, { press: false, turn: 0, own: false, bad: null });
  sc.asks = Boolean(sit.id);
  if (sit.kind === 'choice') {
    live = teach(sit);
    A.cast(live.T.users);
  } else cast(sit.kind === 'stop' ? stopping(sc, sc.plan, given(sit)) : sc.run);
}
/** Time goes on from where it stood still. */
function run(sit) {
  S.fresh = sit.id ? sit : null;
  if (S.round) S.round.began ??= performance.now();
  around(true);
  if (sit.kind === 'choice') lesson(live);
  else if (sit.kind === 'stop') stopScene(given(sit), true, sit.from);
  else start();
  if (history.state?.sheet) history.replaceState({ scene: true }, '');
  else if (!history.state?.scene) history.pushState({ scene: true }, '');
}
/** The first answer to a situation is the one that counts. `seen` is what it says of each rule. */
function answered(right, seen) {
  feel(right ? 'right' : 'wrong');
  const counts = S.fresh && (!S.round || S.round.answer(right, seen));
  if (counts) page.played(S.fresh, right);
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
/** The card opens, and the situation in it goes on: alone, or as the first one of a round. */
async function begin(round = null) {
  if (S.away || S.door) return;
  const { sit } = page;
  S.round = round;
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
// ---------------------------------------------------------------- a round of five, and its end
/** A kind opens a round of five. In the free version it opens the situation that is free, alone. */
function kind(id, el) {
  const round = page.me.free ? null : new Round(id, ROUNDS[id], other),
    sit = round ? round.now.sit : page.of(id);
  if (sit === page.sit) return begin(round);
  S.round = round;
  return enter(sit, el);
}
/** The lines of the next place are drawn where it will stand, and the world comes in their place. */
async function arrive(sit, ticks) {
  const scene = SCENES[sit.scene],
    plan = scene.place(sit),
    tick = (i) => ticks && $$('.made div')[i].classList.add('on');
  // Whatever was being built is left out now.
  wanted = null;
  await work;
  w.plan = plan;
  cam.close = scene.close || 0;
  setCam('above', S.high);
  sketch(plan);
  await wait(900);
  tick(0);
  await wait(ticks ? 650 : 200);
  if (ticks) S.at = null;
  await ready(sit);
  S.mode = 'build';
  tick(1);
  setCam('above', S.high);
  draw(0.016);
  await wait(ticks ? 420 : 120);
  tick(2);
  if (ticks) await wait(700);
  $('.veil').classList.remove('on');
  $('#step').classList.add('turns');
  await wait(160);
}
/** The sheet turns to the question of the scene, which stands there now. */
async function opened(sit) {
  run(sit);
  // A scene that drives off at once lets the sheet go down first.
  if (S.sheet !== 'step') await wait(420);
  $('#step').classList.remove('turns');
  await wait(500);
  $('.plan').innerHTML = '';
}
/** From one situation to another: the sheet says which one comes, while its place is drawn. */
async function onward(sit) {
  press(false);
  live = null;
  Object.assign(S, { mode: 'build', picked: [], mark: null, bad: null });
  show('.drive', false);
  show('.tutor', false);
  show('.segs', false);
  show('.spot', false);
  tell({ title: KINDS[sit.kind].title, text: sit.line });
  $('.veil').classList.add('on');
  await wait(320);
  $('#end').classList.remove('on');
  marks.clear();
  await arrive(sit);
  await opened(sit);
}
/** The next one of the round, or what the round gave. */
function next() {
  const q = S.round.next();
  if (q) onward(q.sit);
  else ended();
}
/** What the round gave (S44), also when the learner leaves it before its end. */
function ended() {
  const { round } = S,
    minutes = Math.max(
      1,
      Math.round(FILM ? round.first.length * 1.1 : (performance.now() - round.began) / 60000),
    );
  press(false);
  live = null;
  S.mode = 'ended';
  page.today += minutes;
  $('#end').innerHTML = ending(round, {
    solved: page.me.solved[round.kind],
    minutes,
    today: page.today,
  });
  const scroll = $('#end .scroll');
  scroll.onscroll = () => $('#end .head').classList.toggle('over', scroll.scrollTop > 6);
  $('#end').classList.add('on');
  wait(400).then(() => {
    if (S.mode !== 'ended') return;
    around(false);
    sheet(null);
  });
}
/** From the end of a round back to the page, whose numbers follow. */
async function close() {
  S.mode = 'leaving';
  S.round = null;
  page.still(true);
  page.el.classList.remove('away');
  $('#end').classList.remove('on');
  marks.clear();
  await wait(320);
  if (page.after) await page.turn(wait);
  else page.count();
  S.away = false;
  await wake();
}

/** Closes the scene: the camera flies back into the window of the card, which then shows what comes next. */
async function home() {
  if (!S.away || S.door || S.busy || S.mode === 'build') return;
  if (S.mode === 'ended') return close();
  press(false);
  Object.assign(S, { mode: 'leaving', picked: [], mark: null, bad: null, round: null });
  around(false);
  sheet(null);
  marks.clear();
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
/**
 * The way out of a scene or a sheet, which the phone's own way back takes too. A round with an answer in it
 * shows what it gave first.
 */
const leave = () => {
    if (S.round?.first.length && S.mode !== 'ended') ended();
    else if (history.state?.scene) history.back();
    else home();
  },
  shut = () => (history.state?.sheet ? history.back() : sheet(null)),
  over = (id) => {
    if (!history.state?.sheet) history.pushState({ sheet: true }, '');
    sheet(id);
  };
addEventListener('popstate', () => {
  if (S.sheet === 'law') sheet('step');
  else if (!S.away) sheet(null);
  else if (S.round?.first.length && S.mode !== 'ended') {
    history.pushState({ scene: true }, '');
    ended();
  } else home();
});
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
  Object.assign(S, { mode: 'build', away: true, round: null });
  sheet(null);
  $('.veil').classList.add('on');
  await wait(320);
  page.el.classList.add('away');
  // The sheet of the scene says what is ready, and the road is drawn over it, where the scene will stand.
  const { made, kind: what } = SCENES[name],
    sit = { scene: name, kind: what };
  tell({ title: 'Bygger scenen', more: `<div class="made">${made.map(item).join('')}</div>` });
  await arrive(sit, true);
  $('#q').value = '';
  page.me.scenes -= 1;
  page.keep(name, ...NAMES[name]);
  S.kept = true;
  await opened(sit);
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
}
/** The wording of what an answer rests on, over the scene (S10). */
function wording(laws) {
  const [first] = laws.map((q) => LAWS[q]),
    date = new Date(first.read).toLocaleDateString('sv-SE', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  $('#law h1').textContent = laws.length > 1 ? sections(laws) : laws[0];
  $('#law .number').textContent = `${first.law}, SFS ${first.number}`;
  $('#law .texts').innerHTML = laws
    .map(
      (q) =>
        `${laws.length > 1 ? `<b>${q}</b>` : ''}<blockquote>${LAWS[q].wording.replaceAll('\n\n', '<br><br>').replaceAll('\n', ' ')}</blockquote>`,
    )
    .join('');
  $('#law .read').textContent = `Hämtad den ${date} från riksdagen.se.`;
  $('#law .texts').scrollTop = 0;
  sheet('law');
}
/** What the sheet says, for the voice. */
const read = () =>
  $$('#step h2 > span, #step p > span, #step .order li, #step .listed button')
    .map((q) => q.textContent.trim().replace(/([^.?!])$/, '$1.'))
    .join(' ');
const DO = {
    home,
    leave,
    begin: () => begin(),
    next,
    done: leave,
    five: () => {
      S.round = new Round(S.round.kind, ROUNDS[S.round.kind], other);
      onward(S.round.now.sit);
    },
    another: () => onward(other(S.sit)),
    number,
    lesson: () => toast('Lektionen finns inte i demon'),
    plan: () => toast('Din plan finns inte i demon'),
    report: () => toast('Rapporten finns inte i demon'),
    read: () => sheet('step'),
    lock: () => lock(),
    more: () => lock(true),
    asking: () => {
      offers();
      over('start');
    },
    road: () => over('road'),
    shut: () => (S.sheet === 'law' ? sheet('step') : shut()),
    way: () => toast('Hela vägen finns inte i demon'),
    coach: () => toast('AI-coachen finns inte i demon'),
    back: () => toast('Hem finns inte i demon'),
    again: () => start(),
    try: () => lesson(),
    see: () => review(S.review.i),
    seen: report,
    sound: () => {
      // A question is read when one asks for it. In a drive the button is for the voice of the teacher.
      if (sc.kind !== 'explain') {
        if (!sound.say(read(), true)) toast('Telefonen har ingen svensk röst');
        return;
      }
      sound.toggle();
      $('.sound').classList.toggle('mute', !sound.on);
    },
    weather,
    ask: () => ask($('#q').value || $('#q').placeholder),
    drive: runOrder,
    solve: () => {
      S.picked = [...(S.shown || !S.turns?.length ? sc.order : S.turns)];
      runOrder();
    },
    yes: () => answer(true),
    no: () => answer(false),
  },
  answer = (g) => {
    S.guess = g;
    show('.around', false);
    S.mode = 'stopRun';
    S.pace = 0.8;
    if (S.list) S.t = (S.run.frames.length - 1) / 30;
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
  if (!d.pick) feel(d.view || d.set || d.fact || d.v ? 'choice' : 'press');
  if (d.view) {
    S.view = d.view;
    show('.sit', false);
    S['.sit'] = true;
    look();
    if (d.view === 'seat') {
      $('.around').style.bottom = `${S.mode === 'live' ? 112 : S.high * size()[1] + 40}px`;
      hint('.around');
    }
  } else if (d.kind) kind(d.kind, $('.art', b));
  else if (d.law) wording(d.law.split('|'));
  else if (d.pick) number(d.pick);
  else if (d.move) move(Number(d.move));
  else if (d.fact) {
    S.open = S.open === d.fact ? '' : d.fact;
    stopTell();
  } else if (d.set) {
    const [what, value] = d.set.split(':'),
      to = { ...S.what, [what]: what === 'speed' ? Number(value) : value };
    S.kind = to.road;
    S.light = to.light;
    w.weather(S.kind, S.light);
    stopScene(to, false);
  } else if (d.own) {
    S.round = null;
    const q = page.me.own[d.own];
    enter({ ...q, scene: q.ask, kind: SCENES[q.ask].kind }, $('img', b), q.picture);
  } else if (d.play) {
    S.round = null;
    if (page.me.free && S.sheet === 'start') page.me.scenes -= 1;
    enter({ scene: d.play, kind: SCENES[d.play].kind }, $('img', b), d.src);
  } else if (d.see) review(Number(d.see));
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
$('#law .tile').innerHTML = scales(28, 1.9);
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
      if (S.t >= sc.event) {
        S.t = sc.event;
        stopAsk();
      }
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
  LAWS = await (await fetch('provisions.json')).json();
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
