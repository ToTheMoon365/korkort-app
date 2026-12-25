// The idea of the simulator's screen S36, played by a clock of its own, so that
// the same code makes the film (?film) and answers a finger on a phone.
const Q = new URLSearchParams(location.search), FILM = Q.has('film'), $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const phone = $('.phone'), canvas = $('canvas'), over = $('.over'), W = 393; let H = 852;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), step = (t, a, d) => clamp((t - a) / d), soft = (k) => k * k * (3 - 2 * k), smooth = (k) => k * k * k * (k * (6 * k - 15) + 10), out = (k) => 1 - (1 - k) ** 3, spring = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : 1 - Math.exp(-6.5 * k) * Math.cos(9 * k)), lerp = (a, b, k) => a + (b - a) * k;

// How sharp the picture is. A phone that cannot keep up gets a coarser one by itself.
const SHARP = [1, 0.8, 0.62, 0.48]; let sharp = 0;
function fit() {
  const s = FILM ? 1 : window.innerWidth / W; H = FILM ? 852 : Math.round(window.innerHeight / s); phone.style.height = H + 'px'; if (!FILM) { phone.style.transform = `scale(${s})`; for (const e of [$('.clock'), $('.clock + svg'), $('.nav')]) e.style.display = 'none'; }
  const k = FILM ? window.devicePixelRatio : Math.min(2.2, window.devicePixelRatio) * s * SHARP[sharp]; canvas.width = Math.round(W * k); canvas.height = Math.round(H * k);
}
fit(); window.addEventListener('resize', fit);

// ---------------------------------------------------------------- what stands in the scene
const D = drawer(canvas, { map: FILM ? 4096 : 2048 }), town = village(), G = { ground: D.upload(town.ground), things: D.upload(town.things), woods: D.upload(woods()), blob: D.upload(quadMark(), [3, 2]), pit: D.upload(cockpit()) };
const FLAGS = Array.from({ length: 24 }, (_, i) => { const m = new Mesh(); flag(m, ...town.flagAt, (i / 24) * (6.2832 / 3.1)); return D.upload(m); });
const model = (v) => ({ ...v, g: D.upload(v.body), w: D.upload(v.wheel), c: v.cab ? D.upload(v.cab) : null, open: v.cab ? D.upload(openBody(v.body)) : null, l: v.legs ? Array.from({ length: 16 }, (_, i) => D.upload(v.legs((6.2832 * i) / 16))) : null });
const KIND = { du: model(car('#4d8fd6', { split: true })), taxi: model(taxi()), truck: model(truck()), cyclist: model(cyclist()), bus: model(bus()) };
const user = (id, from) => ({ id, from, v: KIND[id] });
const SITUATIONS = [
  { users: [user('du', 'S'), user('taxi', 'E'), user('truck', 'W')], night: 0, ask: ['Vem kör först?', 'Inga skyltar, och alla ska rakt fram. Tryck på dem i den ordning de ska köra.'], why: { 'du taxi': 'Taxin kommer från höger. Då väntar du.', 'truck du': 'Lastbilen har dig på sin högra sida. Då väntar den.' }, look: ['Titta åt höger', 'Taxin kör först. Sedan är det din tur.'], names: { du: 'Du', taxi: 'Taxin', truck: 'Lastbilen' }, rows: ['har ingen från höger', 'hade taxin från höger', 'hade dig från höger'], next: 'Nästa: samma regel i skymning' },
  { users: [user('du', 'S'), user('cyclist', 'E'), user('bus', 'W')], night: 1, ask: ['Vem kör först?', 'Samma regel, nya trafikanter. Alla ska rakt fram.'], why: { 'du cyclist': 'Cyklisten kommer från höger. En cykel är också ett fordon, så du väntar.', 'bus du': 'Bussen har dig på sin högra sida. Då väntar den.' }, look: ['Titta åt höger', 'Cyklisten kör först. Sedan är det din tur.'], names: { du: 'Du', cyclist: 'Cyklisten', bus: 'Bussen' }, rows: ['har ingen från höger', 'hade cyklisten från höger', 'hade dig från höger'], next: 'Börja om' },
];

// ---------------------------------------------------------------- the state, which only taps and the clock change
const S = { no: 0, phase: 'arrive', at: 0, order: [], taps: {}, night: 0, nightAt: -9, marks: ['on', '', '', '', ''] };
const now0 = () => performance.now() / 1000;
const sit = () => SITUATIONS[S.no];
const go = (phase, at) => { S.phase = phase; S.at = at; };
const ARRIVED = 2.5, LEAD = 0.55;
function tap(what, now) {
  const users = sit().users, u = users.find((x) => x.id === what);
  if (u && S.phase === 'ask') { if (S.order.includes(u)) { S.order = S.order.slice(0, S.order.indexOf(u)); } else S.order = [...S.order, u]; S.taps[what] = now; return; }
  if (what === 'go' && S.phase === 'ask' && S.order.length === users.length) {
    S.mistake = firstMistake(S.order); S.play = rightPlay(users); if (S.mistake) { S.near = nearMiss(S.mistake.a, S.mistake.b); go('wrong', now); } else go('seat', now); S.marks[S.no] = S.mistake ? 'bad' : 'good'; return;
  }
  if (what === 'see' && S.phase === 'why') return go('seat', now);
  if (what === 'next' && S.phase === 'good') { S.no = (S.no + 1) % SITUATIONS.length; if (!S.no) S.marks.fill(''); S.marks[S.no] = 'on'; S.order = []; S.taps = {}; S.mistake = null; S.nightFrom = nightOf(now); S.nightAt = now; go('arrive', now); }
}
const nightOf = (now) => lerp(S.nightFrom ?? 0, sit().night, soft(step(now, S.nightAt, 1.9)));
const SEATED = 1.35, GO_SEAT = 1.6;
function tick(now) {
  const t = now - S.at;
  if (S.phase === 'arrive' && t >= ARRIVED) go('ask', S.at + ARRIVED);
  if (S.phase === 'wrong' && t >= S.near.t + LEAD + 0.6) go('why', S.at + S.near.t + LEAD + 0.6);
  if (S.phase === 'seat' && t >= GO_SEAT + S.play.end - 0.5) go('good', S.at + GO_SEAT + S.play.end - 0.5);
}
/** How far each has driven past its line at the time `now`. */
function far(u, now) {
  const t = now - S.at, i = sit().users.indexOf(u), wrongAt = (q) => (S.mistake.a === u ? driven(q - S.near.ta) : S.mistake.b === u ? driven(q - S.near.tb) : 0);
  if (S.phase === 'arrive') return rolling(t, ARRIVED - 0.1 - i * 0.22, u.id === 'cyclist' ? 1.6 : 2.1, u.id === 'cyclist' ? 2.4 : 3.3);
  if (S.phase === 'wrong') { const q = S.near.t - LEAD; return wrongAt(t < q ? t : S.near.t - LEAD * (1 - clamp((t - q) / (2 * LEAD))) ** 2); }
  if (S.phase === 'why') return wrongAt(S.near.t) * (1 - smooth(step(t, 0.55, 0.9)));
  const top = u.id === 'cyclist' ? 3.1 : TOP;
  if (S.phase === 'seat') return driven(t - GO_SEAT - S.play.start.get(u), ACC, top);
  if (S.phase === 'good') return driven(t + S.play.end - 0.5 - S.play.start.get(u), ACC, top);
  return 0;
}

// ---------------------------------------------------------------- the cameras
const PAPER = rgb('#faf7f2'), tanOf = (hx, dist) => hx / dist / (W / H), at2 = (y) => 1 - (2 * y) / H;
const shot = (eye, at, hx, mid) => ({ eye, at, tan: tanOf(hx, Math.hypot(...V.sub(eye, at))), shift: at2(mid), fade: [9, 14.5], sky: 0 });
function seatCam(p, turn, mid) { const c = Math.cos(p.a), s = Math.sin(p.a), eye = [p.x + c * EYE[0] - s * EYE[1], p.y + s * EYE[0] + c * EYE[1], EYE[2]], a = p.a - turn, pitch = -0.015; return { eye, at: V.add(eye, [6 * Math.cos(a) * Math.cos(pitch), 6 * Math.sin(a) * Math.cos(pitch), 6 * Math.sin(pitch)]), tan: 0.44 / (W / H), shift: at2(mid), fade: [15, 30], sky: 1 }; }
function fly(a, b, k, lift) { const m = [lerp(a.eye[0], b.eye[0], 0.6), lerp(a.eye[1], b.eye[1], 0.72) - lift, lerp(a.eye[2], b.eye[2], 0.62) + lift * 0.25], q = (i) => (1 - k) ** 2 * a.eye[i] + 2 * (1 - k) * k * m[i] + k * k * b.eye[i], j = smooth(clamp(k * 1.05)); return { eye: [q(0), q(1), q(2)], at: V.mix(a.at, b.at, j), tan: lerp(a.tan, b.tan, k ** 1.6), shift: lerp(a.shift, b.shift, k), fade: [lerp(a.fade[0], b.fade[0], k), lerp(a.fade[1], b.fade[1], k)], sky: lerp(a.sky, b.sky, soft(step(k, 0.25, 0.6))) }; }
const mixCam = (a, b, k) => ({ eye: V.mix(a.eye, b.eye, k), at: V.mix(a.at, b.at, k), tan: lerp(a.tan, b.tan, k), shift: lerp(a.shift, b.shift, k), fade: a.fade.map((x, i) => lerp(x, b.fade[i], k)), sky: lerp(a.sky, b.sky, k) });
let sheetH = { ask: 230, wrong: 236, good: 300 };
function camera(now) {
  const t = now - S.at, mid = (h) => (104 + H - h) / 2 + 6, wide = shot([-2.3, -13.6, 11.2], [0, 0.35, 0], 3.7, mid(sheetH.ask)), du = placeOf(sit().users[0], far(sit().users[0], now));
  const low = shot([-2.0, -11.6, 8.8], [0.42, 0.1, 0], 3.15, mid(80)), why = shot([-2.0, -12.0, 10.4], [0.72, -0.35, 0], 3.35, mid(sheetH.wrong)), good = shot([-2.6, -14.2, 11.6], [0, 0.6, 0], 3.9, mid(sheetH.good));
  if (S.phase === 'arrive') { const high = shot([-5.2, -15.5, 15.5], [0, 0.9, 0], 5.2, mid(sheetH.ask)), from = S.no ? good : high; return mixCam(from, wide, smooth(step(t, 0, S.no ? 1.8 : 2.6))); }
  if (S.phase === 'ask') return wide;
  if (S.phase === 'wrong') return mixCam(wide, low, smooth(step(t, 0.1, S.near.t + LEAD + 0.3)));
  if (S.phase === 'why') return mixCam(low, why, smooth(step(t, 0.1, 1.1)));
  // In the driver's seat the head follows the one who has the right of way, and then looks ahead.
  const first = S.play.order[0], ahead = GO_SEAT + S.play.start.get(sit().users[0]), leave = ahead + 0.85, ts = S.phase === 'good' ? t + GO_SEAT + S.play.end - 0.5 : t;
  const f = placeOf(first, far(first, now)), want = Math.atan2(f.x - du.x, Math.max(1.2, f.y - du.y)), turn = clamp(want, -0.55, 0.5) * 0.86 * (1 - soft(step(ts, ahead - 0.55, 0.7))) , seat = seatCam(du, S.phase === 'good' ? 0 : turn, 440);
  if (S.phase === 'seat' && t < SEATED) return fly(S.mistake ? why : wide, seat, smooth(step(t, 0.05, SEATED - 0.05)), 1.4);
  const upAgain = smooth(step(ts, leave, 1.7)); if (upAgain <= 0) return seat;
  return fly(good, seat, 1 - upAgain, 2.2);
}

// ---------------------------------------------------------------- one picture
const DAY = { sun: V.unit([-0.6, -0.12, 0.95]), sunCol: [1.05, 1.02, 0.95], skyCol: [0.9, 0.93, 0.99], zenith: [0.5, 0.72, 0.93], horizon: [0.93, 0.95, 0.955] };
const DUSK = { sun: V.unit([-0.92, 0.3, 0.36]), sunCol: [0.84, 0.62, 0.58], skyCol: [0.49, 0.53, 0.72], zenith: [0.2, 0.27, 0.48], horizon: [0.86, 0.6, 0.55] };
const flatM = (x, y, a, sx, sy, z = 0) => M4.mul(M4.place([x, y, z], a), new Float32Array([sx, 0, 0, 0, 0, sy, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]));
const bands = {}; const band = (key, pts, w) => (bands[key] ??= (() => { const b = bandMark(pts, w); return { g: D.upload(b.a, [3, 2]), len: b.len }; })()), head = D.upload(arrowHead(0.44, 0.34), [3, 2]);
const CORAL = [0.925, 0.604, 0.502], RED = [0.93, 0.3, 0.25], BLUE = [0.55, 0.75, 0.98], WHITEC = [1, 1, 1];
let vp = null, lastFar = new Map(), lastNow = 0;
function scene(now) {
  const n = nightOf(now), t = now - S.at, cam = camera(now), light = { sun: V.unit(V.mix(DAY.sun, DUSK.sun, n)), sunCol: V.mix(DAY.sunCol, DUSK.sunCol, n), skyCol: V.mix(DAY.skyCol, DUSK.skyCol, n), zenith: V.mix(DAY.zenith, DUSK.zenith, n), horizon: V.mix(DAY.horizon, DUSK.horizon, n), night: n, centre: [0, 0.8, 0], reach: 9 };
  light.fog = V.mix(V.mix(PAPER, [0.33, 0.36, 0.5], n), light.horizon, cam.sky);
  const glows = [], list = [{ g: G.ground, ground: true, shadow: false }, { g: G.things }, { g: FLAGS[Math.floor(((now / (6.2832 / 3.1)) % 1) * 24)] }], flat = [], heads = [], where = new Map(); if (cam.sky > 0.01) list.push({ g: G.woods, shadow: false });
  for (const u of sit().users) {
    const s = far(u, now), p = placeOf(u, s), v = u.v, q = far(u, now - 0.12), r = far(u, now - 0.24), acc = S.phase === 'why' || now - S.at < 0.25 ? 0 : clamp((s - 2 * q + r) / 0.0144, -3, 3), m = M4.place([p.x, p.y, 0], p.a, clamp(acc * 0.008, -0.03, 0.03)); where.set(u, { ...p, s });
    if (Math.abs(p.x) > 16 || Math.abs(p.y) > 16) continue;
    const eyeIn = u.id === 'du' && Math.hypot(cam.eye[0] - p.x, cam.eye[1] - p.y) < 0.72 && cam.eye[2] < 0.7; list.push({ g: eyeIn ? v.open : v.g, m }); if (v.c) list.push({ g: v.c, m, hide: eyeIn }); if (eyeIn) list.push({ g: G.pit, m, shadow: false });
    for (const [a, w] of v.spots) list.push({ g: v.w, m: M4.mul(m, M4.place([a, w, v.R], 0, -s / v.R)) });
    if (v.l) list.push({ g: v.l[(((Math.round((-s / 0.46) * (16 / 6.2832)) % 16) + 16) % 16)], m });
    const L = (v.front + v.rear) / 2, mid = (v.front - v.rear) / 2; flat.push({ g: G.blob, kind: 0, col: [0.04, 0.06, 0.09, u.id === 'cyclist' ? 0.3 : 0.46], m: flatM(p.x + Math.cos(p.a) * mid, p.y + Math.sin(p.a) * mid, p.a, L * 1.13, v.hw * 1.36) });
    if (n > 0.01) for (const [a, w] of v.heads) { if (heads.length > 3 || (u.id === 'bus' && w < 0)) continue; const c = Math.cos(p.a), k = Math.sin(p.a), d = V.unit([c, k, -0.16]); heads.push({ p: [p.x + c * a - k * w, p.y + k * a + c * w, 0.36], d, k: n * (u.id === 'cyclist' ? 0.55 : 1) }); }
    if (n > 0.05) { const c = Math.cos(p.a), k = Math.sin(p.a), z = (h) => (u.id === 'cyclist' ? h + 0.24 : h), on = (a, w, h) => [p.x + c * a - k * w, p.y + k * a + c * w, h]; for (const [a, w] of v.heads) glows.push({ p: on(a + 0.03, w, z(0.31)), r: u.id === 'cyclist' ? 0.2 : 0.34, col: [1, 0.93, 0.72, 0.75 * n] }); for (const [a, w] of v.tails) glows.push({ p: on(a - 0.03, w, z(u.id === 'cyclist' ? 0.23 : 0.36)), r: u.id === 'cyclist' ? 0.14 : 0.22, col: [1, 0.2, 0.14, 0.7 * n] }); }
    // A ring under those that still wait for a finger.
    if (S.phase === 'ask' && !S.order.includes(u)) { const pulse = 0.5 + 0.5 * Math.sin(now * 3.4), show = soft(step(t, 0.05, 0.4)); flat.unshift({ g: G.blob, kind: 2, from: 0.86, to: 0.96, col: [...CORAL, show * (0.55 + 0.4 * pulse)], m: flatM(p.x + Math.cos(p.a) * mid, p.y + Math.sin(p.a) * mid, p.a, L * (1.28 + 0.05 * pulse), v.hw * 1.36 + 0.30 + 0.05 * pulse) }); }
  }
  if (S.phase === 'wrong' || S.phase === 'why') {
    const k = S.phase === 'wrong' ? step(t, S.near.t + LEAD - 0.35, 0.45) : 1, gone = S.phase === 'why' ? soft(step(t, 0.3, 0.4)) : 0, r = 0.35 + 0.65 * out(k), wave = (now * 1.1) % 1; if (k > 0) { flat.push({ g: G.blob, kind: 2, from: 0.87, to: 0.96, col: [...RED, 0.95 * k * (1 - gone)], m: flatM(...S.near.at, 0, r, r) }); flat.push({ g: G.blob, kind: 2, from: 0.93, to: 0.97, col: [...RED, 0.6 * k * (1 - wave) * (1 - gone)], m: flatM(...S.near.at, 0, r * (1 + 0.7 * wave), r * (1 + 0.7 * wave)) }); }
  }
  if (S.mistake && (S.phase === 'why' || S.phase === 'seat')) {
    // Why: the way of the one from the right, and the line where the other waits.
    const { a, b } = S.mistake, off = S.phase === 'seat' ? 1 - soft(step(t, 0, 0.5)) : 1, k = S.phase === 'why' ? soft(step(t, 1.15, 0.8)) : 1, go2 = COMES[b.from].go, st = placeOf(b, 0), front = [st.x + go2[0] * (b.v.front + 0.12), st.y + go2[1] * (b.v.front + 0.12)], len = 2.75, B = band(b.from + b.id, [front, [front[0] + go2[0] * len, front[1] + go2[1] * len]], 0.36);
    flat.push({ g: B.g, kind: 1, from: 0.01, to: Math.max(0.02, k * (len - 0.4)), col: [...BLUE, 0.62 * off] }); flat.push({ g: head, kind: 1, from: 0, to: 1, col: [...BLUE, 0.62 * off * step(k, 0.02, 0.1)], m: M4.place([front[0] + go2[0] * k * (len - 0.4), front[1] + go2[1] * k * (len - 0.4), 0], st.a) });
    const ga = COMES[a.from].go, sa = placeOf(a, 0), f = [sa.x + ga[0] * (a.v.front + 0.2), sa.y + ga[1] * (a.v.front + 0.2)], e = out(step(t, S.phase === 'why' ? 1.5 : -1, 0.45)); flat.push({ g: G.blob, kind: 1, from: -9, to: 9, col: [...WHITEC, 0.95 * off * step(e, 0, 0.3)], m: flatM(f[0], f[1], sa.a, 0.055, 0.5 * e + 0.001) });
  }
  const posts = town.lights.slice(0, 6); if (n > 0.05) for (const q of posts) glows.push({ p: q, r: 0.55, col: [1, 0.86, 0.6, 0.6 * n] }); vp = D.draw({ eye: cam.eye, at: cam.at, fov: 2 * Math.atan(cam.tan), fade: cam.fade, sky: cam.sky, shift: [0, cam.shift], air: [cam.sky * cam.eye[0], lerp(0.6, cam.eye[1], cam.sky), 0, 1] }, light, list, flat, { heads, posts, glows, quad: G.blob });
  return { where, cam };
}
const onScreen = (p) => { const q = M4.apply(vp, p); return { x: ((q[0] / q[3] + 1) / 2) * W, y: ((1 - q[1] / q[3]) / 2) * H, ok: q[3] > 0.3 }; };

// ---------------------------------------------------------------- the app's own surfaces over the picture
const badges = new Map(), tags = {};
function badge(id) { if (!badges.has(id)) { const e = document.createElement('div'); e.className = 'badge'; e.innerHTML = '<svg width="46" height="56" viewBox="-4 -4 46 56"><path class="pin" d="M19 46 12.4 36.6h13.2z"/><circle class="disc" cx="19" cy="19" r="19"/><circle class="rim" cx="19" cy="19" r="16.6" fill="none" stroke-width="3"/></svg><b></b>'; e.style.filter = 'drop-shadow(0 2px 4px rgba(16,22,32,.28))'; over.append(e); badges.set(id, e); } return badges.get(id); }
const tag = (id, text, blue) => (tags[id] ??= (() => { const e = document.createElement('div'); e.className = 'tag' + (blue ? ' blue' : ''); e.textContent = text; over.append(e); return e; })());
const put = (e, x, y, k = 1, o = 1) => { e.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) scale(${Math.max(0.001, k).toFixed(4)})`; e.style.opacity = o.toFixed(3); };
const say = (e, text) => { if (e.textContent !== text) e.textContent = text; };
const FACE = { empty: ['#ffffff', '#ec9a80', '#93402b'], chosen: ['#93402b', '#ffffff', '#ffffff'], bad: ['#c9372c', '#ffffff', '#ffffff'], good: ['#16a34a', '#ffffff', '#ffffff'] };
function face(e, kind, text) { const key = kind + text; if (e.dataset.key === key) return; e.dataset.key = key; const [a, b, c] = FACE[kind]; $('.disc', e).setAttribute('fill', a); $('.pin', e).setAttribute('fill', a); $('.rim', e).setAttribute('stroke', b); const t = $('b', e); t.style.color = c; t.textContent = text; }
function sheet(name, k) { const e = $('.sheet.' + name); e.style.transform = `translateY(${((1 - k) * 105).toFixed(3)}%)`; e.style.visibility = k <= 0.001 ? 'hidden' : 'visible'; }
let shown = -1;
function surfaces(now, { where, cam }) {
  const t = now - S.at, x = sit(), users = x.users, P = S.phase;
  if (shown !== S.no) { shown = S.no; say($('.ask h1'), x.ask[0]); say($('.ask p'), x.ask[1]); say($('.count'), `${S.no + 1} av 5`); badges.forEach((e) => e.remove()); badges.clear(); }
  $$('.segs i').forEach((e, i) => { const c = S.marks[i]; if (e.className !== c) e.className = c; });
  if (S.mistake) say($('.wrong p'), x.why[`${S.mistake.a.id} ${S.mistake.b.id}`]);
  if (P === 'good' || P === 'seat') { say($('.good .verdict span'), S.mistake ? 'Rätt ordning' : 'Rätt'); const html = S.play.order.map((u, i) => `<div><i>${i + 1}</i><span><b>${x.names[u.id]}</b> ${x.rows[i]}</span></div>`).join(''), r = $('.rows'); if (r.dataset.h !== html) { r.dataset.h = html; r.innerHTML = html; } say($('.good .btn'), x.next); }
  const btn = $('.ask .btn'); btn.classList.toggle('off', S.order.length < users.length);
  const easeUp = (k) => 1 - (1 - k) ** 3.2; let ask = 0, wrong = 0, good = 0, chip = 0;
  if (P === 'arrive') { ask = easeUp(step(t, S.no ? 0.7 : 1.1, 0.7)); if (S.no) good = 1 - easeUp(step(t, 0, 0.5)); }
  if (P === 'ask') ask = 1; if (P === 'wrong' || (P === 'seat' && !S.mistake)) ask = 1 - easeUp(step(t, 0, 0.45));
  if (P === 'why') wrong = easeUp(step(t, 0.05, 0.6)); if (P === 'seat') { wrong = S.mistake ? 1 - easeUp(step(t, 0, 0.4)) : 0; chip = easeUp(step(t, 1.15, 0.5)) * (1 - soft(step(t, GO_SEAT + S.play.start.get(users[0]) + 0.55, 0.4))); }
  if (P === 'good') good = easeUp(step(t, 0, 0.65));
  sheet('ask', ask); sheet('wrong', wrong); sheet('good', good); const ch = $('.chip'); ch.style.opacity = chip.toFixed(3); ch.style.transform = `translateY(${((1 - chip) * 26).toFixed(2)}px)`; say($('.chip b'), x.look[0]); say($('.chip span'), x.look[1]);
  const inside = cam.sky;
  for (const u of users) {
    const w = where.get(u), e = badge(u.id), q = onScreen([w.x, w.y, u.v.top + 0.12]), i = S.order.indexOf(u); let k = 0, kind = 'empty', text = '';
    if (P === 'arrive') k = spring(step(t, ARRIVED - 0.35, 0.6)); else if (P === 'ask') k = 1;
    if (P === 'ask' || P === 'wrong') { if (i >= 0) { kind = 'chosen'; text = String(i + 1); k = 0.72 + 0.28 * spring(step(now, S.taps[u.id], 0.55)); } }
    if (P === 'wrong') k = 1 - soft(step(t, 0.35, 0.3));
    // In the right order the numbers are green. Who was right sees the own ones turn green at once.
    if (P === 'seat' || P === 'good') { const r = S.play.order.indexOf(u); kind = 'good'; text = String(r + 1); k = P === 'good' ? 1 : S.mistake ? spring(step(t, SEATED + 0.05 + r * 0.12, 0.5)) : 0.72 + 0.28 * spring(step(t, 0.05 + r * 0.08, 0.5)); if (u.id === 'du' && inside > 0.02) k *= 1 - clamp(inside * 3); }
    face(e, kind, text); const edge = Math.min(q.y - 118, 60) / 60; put(e, q.x, q.y, q.ok ? k : 0, clamp(edge) * clamp((q.x + 30) / 30) * clamp((W + 30 - q.x) / 30));
  }
  // Which car is yours, and while the reason stands: who comes from the right and who waits.
  const du = where.get(users[0]), mine = tag('du', 'Du'), c = onScreen([du.x, du.y - 0.75, 0.42]), showMine = P === 'arrive' ? spring(step(t, ARRIVED - 0.5, 0.6)) : P === 'ask' ? 1 : P === 'wrong' || (P === 'seat' && !S.mistake) ? 1 - step(t, 0, 0.25) : 0; mine.style.marginLeft = '-20px'; mine.style.marginTop = '6px'; put(mine, c.x, c.y, showMine, clamp(showMine * 2));
  const l1 = tag('from', 'Från höger', true), l2 = tag('wait', 'Väntar'); let k1 = 0, k2 = 0; if (S.mistake) { const { a, b } = S.mistake, pb = where.get(b), pa = where.get(a), q1 = onScreen([pb.x, pb.y, b.v.top + 0.15]), q2 = onScreen([pa.x, pa.y, a.v.top + 0.1]), offK = P === 'seat' ? 1 - step(t, 0, 0.25) : 1; if (P === 'why' || P === 'seat') { k1 = spring(step(P === 'why' ? t : 9, 1.25, 0.6)) * offK; k2 = spring(step(P === 'why' ? t : 9, 1.6, 0.6)) * offK; } l1.style.marginLeft = '-48px'; l1.style.marginTop = '-34px'; l2.style.marginLeft = '-34px'; l2.style.marginTop = '-32px'; put(l1, clamp(q1.x, 62, W - 62), q1.y, k1, clamp(k1 * 2)); put(l2, clamp(q2.x, 46, W - 46), q2.y, k2, clamp(k2 * 2)); } else { put(l1, 0, -99, 0, 0); put(l2, 0, -99, 0, 0); }
}
const frameTimes = []; let speedAt = 0;
function picture(now) { const s0 = S.phase; tick(now); surfaces(now, scene(now)); }

// ---------------------------------------------------------------- a finger, or the film's script
const measure = () => { for (const k of ['ask', 'wrong', 'good']) sheetH[k] = $('.sheet.' + k).offsetHeight; };
function start() {
  if (FILM) return film();
  phone.addEventListener('pointerdown', (e) => {
    const s = window.innerWidth / W, x = e.clientX / s, y = e.clientY / s, now = now0(), b = e.target.closest('[data-do]'); if (b) return tap(b.dataset.do, now); if (S.phase !== 'ask' || y < 100) return;
    let best = null; for (const u of sit().users) { const p = placeOf(u, 0), q = onScreen([p.x, p.y, u.v.top * 0.6]), r = Math.hypot(q.x - x, q.y - y); if (!best || r < best.r) best = { r, u }; } if (best.r < 84) { tap(best.u.id, now); navigator.vibrate?.(8); }
  });
  S.at = now0() + 0.2; let last = 0;
  const loop = (ms) => {
    const now = ms / 1000, gone = now - last; if (last && gone < 0.25) { frameTimes.push(gone); if (frameTimes.length > 400) frameTimes.shift(); } last = now; picture(Math.max(now, S.at));
    if (now - speedAt > 1 && frameTimes.length > 90) {
      speedAt = now; const a = [...frameTimes].sort((p, q) => p - q), mean = a.reduce((p, q) => p + q, 0) / a.length, sv = (x, d) => x.toFixed(d).replace('.', ',');
      if (mean > 0.0195 && sharp < SHARP.length - 1) { sharp++; frameTimes.length = 0; fit(); }
      $('.speed').textContent = S.phase === 'good' || Q.has('info') ? `${Math.round(1 / mean)} bilder per sekund, 95 % under ${sv(a[Math.floor(a.length * 0.95)] * 1000, 1)} ms, skärpa ${Math.round(SHARP[sharp] * 100)} %` : '';
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
const SCRIPT = [[3.3, 'du'], [4.05, 'taxi'], [4.8, 'truck'], [5.75, 'go'], [12.7, 'see'], [21.9, 'next'], [25.3, 'cyclist'], [26.0, 'du'], [26.7, 'bus'], [27.5, 'go']];
const STEPS = [['Du väljer', 'Du trycker på trafikanterna i den ordning de ska köra.'], ['Bilarna kör', 'Ditt val spelas upp och stannar precis innan det smäller.'], ['Du får veta varför', 'En mening, och paragrafen i lagen.'], ['Du kör själv', 'Rätt ordning, så som den ser ut från förarplatsen.'], ['Samma regel, ny situation', 'Nya trafikanter och nytt ljus. Appen kontrollerar varje variant mot regeln.']];
function film() {
  document.body.classList.add('film'); $('.side').hidden = false; $('.foot').hidden = false; $('.steps').innerHTML = STEPS.map(([a, b], i) => `<div class="step"><u></u><i>${i + 1}</i><b>${a}</b><span>${b}</span></div>`).join('');
  let clock = 0, next = 0, stepNow = 0, stepAt = -9, stepWas = 0;
  // The state runs from the start in small steps, so that every picture is the same each time.
  window.frame = (n) => {
    const until = n / 30; while (clock <= until + 1e-6) { tick(clock); while (next < SCRIPT.length && SCRIPT[next][0] <= clock + 1e-6) tap(SCRIPT[next++][1], clock); const want = S.no ? 4 : S.phase === 'arrive' || S.phase === 'ask' ? 0 : S.phase === 'wrong' ? 1 : S.phase === 'why' ? 2 : 3; if (want !== stepNow) { stepWas = stepNow; stepNow = want; stepAt = clock; } clock += 1 / 60; }
    picture(until);
    $$('.step').forEach((e, i) => { const k = soft(step(until, stepAt, 0.35)), on = i === stepNow ? k : i === stepWas ? 1 - k : 0; e.style.opacity = lerp(0.42, 1, stepAt < 0 && i === 0 ? 1 : on); const c = $('i', e); c.style.background = (i === stepNow && (k > 0.5 || stepAt < 0)) ? '#93402b' : '#fff'; c.style.color = (i === stepNow && (k > 0.5 || stepAt < 0)) ? '#fff' : '#93402b'; });
    // The finger comes, presses and leaves.
    const f = $('.touch'); let near = null; for (const [at, what] of SCRIPT) if (until > at - 0.38 && until < at + 0.3) near = [at, what]; if (!near) { f.style.opacity = 0; return; }
    const [at, what] = near, u = sit().users.find((q) => q.id === what); let x, y; if (u) { const p = placeOf(u, 0), q = onScreen([p.x, p.y, u.v.top * 0.55]); x = clamp(q.x, 34, W - 34); y = q.y; } else { const b = $(`[data-do=${what}]`); x = W / 2 + 60; y = H - b.offsetParent.offsetHeight + b.offsetTop + 27; }
    const come = soft(step(until, at - 0.38, 0.28)), press = Math.sin(Math.PI * step(until, at - 0.08, 0.2)), leave = soft(step(until, at + 0.1, 0.2)); f.style.opacity = come * (1 - leave); f.style.transform = `translate(${x}px, ${y}px) scale(${1.35 - 0.35 * come - 0.2 * press + 0.25 * leave})`;
  };
  window.frame(0);
}
document.fonts.ready.then(async () => { await Promise.all([document.fonts.load("400 16px 'Readex Pro'"), document.fonts.load("600 16px 'Readex Pro'")]); try { S.play = rightPlay(sit().users); surfacesReady(); measure(); start(); document.title = 'ok ' + D.triangles() + ' triangles'; } catch (e) { document.title = 'error ' + e.message; document.body.append(Object.assign(document.createElement('pre'), { textContent: e.stack, style: 'position:absolute;top:120px;left:10px;font-size:11px;white-space:pre-wrap;z-index:9;color:#b00' })); } });
/** Fills the sheets once with the first situation's words, so that their heights can be read. */
function surfacesReady() { const x = SITUATIONS[0]; $('.ask h1').textContent = x.ask[0]; $('.ask p').textContent = x.ask[1]; $('.wrong p').textContent = x.why['du taxi']; $('.good .verdict span').textContent = 'Rätt ordning'; $('.rows').innerHTML = x.rows.map((r, i) => `<div><i>${i + 1}</i><span><b>Lastbilen</b> ${r}</span></div>`).join(''); $('.good .btn').textContent = x.next; }
