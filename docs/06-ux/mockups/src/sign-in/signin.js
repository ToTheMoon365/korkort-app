// Draws the sign-in, S02 (the email address) and S03 (the code), in each of their states, and the
// motion between them. The flow, the motion sheet and the player draw from here, so that a still
// state and a frame of the motion are one drawing. Sizes are dp on an iPhone 15 (393 × 852), and
// the texts are the design's Swedish texts. The page loads ../ux/icons.js and ../ux/brand.js first.

const PW = 393, PH = 852;
const FOOT = 716;                              // the primary button's top: where the tour's Get started stands
const KB = 322, PAD = 302;                     // the heights of the keyboard and of the number pad
const RIDE_S02 = PH - KB - 12 - 48;            // the button on top of the keyboard
const RIDE_S03 = PH - PAD - 4 - 48 - 8 - 48;   // the button and the quiet row on top of the number pad
const SCROLL_S02 = 86;                         // S02 scrolls so that the field and the box show above the keyboard
const EMAIL = 'amina@exempel.se', CODE = '482917', WRONG = '482911';
const COLOUR = { surface: '#ffffff', border: '#7d8799', correct: '#166534', correctBg: '#eaf6ee', incorrect: '#b42318', incorrectBg: '#fcefed' };

const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const lerp = (a, b, k) => a + (b - a) * k;
const smooth = k => k * k * (3 - 2 * k);
const at = (v, i) => (Array.isArray(v) ? v[i] : v);
const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const mix = (a, b, k) => { const x = rgb(a), y = rgb(b); return `rgb(${x.map((v, i) => Math.round(lerp(v, y[i], k))).join(',')})`; };
const n = v => +v.toFixed(3);

// ---------------------------------------------------------------- the motion's curves

// The tour's spring after Next (WelcomeTour.tsx): duration 400, damping ratio 1. Reanimated settles
// such a spring in 1.5 × 400 ms, when 6e-9 of its energy is left; this finds the same stiffness.
const SPRING = (() => {
  const T = 0.6, threshold = 6e-9;
  const left = k => { const w = Math.sqrt(k), x = (1 + w * T) * Math.exp(-w * T); return x * x + w * w * T * T * Math.exp(-2 * w * T) - threshold; };
  let lo = 1e-9, hi = 8000;
  for (let i = 0; i < 200; i++) { const mid = (lo + hi) / 2; if (left(mid) > 0) lo = mid; else hi = mid; }
  return Math.sqrt(lo);
})();
const spring = ms => (ms <= 0 ? 0 : 1 - (1 + SPRING * ms / 1000) * Math.exp(-SPRING * ms / 1000));

const bezier = (x1, y1, x2, y2) => x => {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  let lo = 0, hi = 1, t = x;
  for (let i = 0; i < 40; i++) {
    t = (lo + hi) / 2;
    if (3 * (1 - t) * (1 - t) * t * x1 + 3 * (1 - t) * t * t * x2 + t * t * t < x) lo = t; else hi = t;
  }
  return 3 * (1 - t) * (1 - t) * t * y1 + 3 * (1 - t) * t * t * y2 + t * t * t;
};
// The strong ease-out of the expo-animation skill, for everything that no finger moves.
const EASE_OUT = bezier(0.23, 1, 0.32, 1);
const ease = (ms, duration) => EASE_OUT(clamp(ms / duration));
const since = (t, start, duration) => (t < start ? 0 : ease(t - start, duration));

// A page leaves and arrives as on the tour: it moves with the pager beside the next page, never over
// it, and fades out and shrinks to 0.94 as it leaves the middle. Halfway, both show about a third.
const pageStyle = d => {
  const far = Math.min(1, Math.abs(d)), share = Math.min(1, far / 0.85);
  return `transform:translateX(${n(d * PW)}px) scale(${n(1 - 0.06 * far)});opacity:${n(1 - smooth(share))}`;
};
// What stands still swaps in two halves, as the tour's footer does: the old fades out, then the new fades in.
const outHalf = p => 1 - clamp(p / 0.5);
const inHalf = p => clamp((p - 0.5) / 0.5);

// ---------------------------------------------------------------- the pieces

const icon = (name, size, colour, width = 2) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${colour}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" style="flex:none">${ICONS[name]}</svg>`;

let clipIds = 0;
// The brand wave as BrandWave.tsx draws it, the width of the screen. Its lowest point stands 144 dp
// down, where the tour's stands in the screenshots, so that the sign-in keeps the tour's wave.
const WAVE_K = PW / 390;
const wave = () => {
  const id = `wave${clipIds++}`;
  return `<svg class="wave" style="top:${n(144 - 298 * WAVE_K)}px" width="${PW}" height="${n(330 * WAVE_K)}" viewBox="0 0 390 330">
    <defs><clipPath id="${id}"><path d="${WAVE}"/></clipPath></defs>
    <path d="${WAVE}" fill="#8db3de"/><g clip-path="url(#${id})"><path d="${TOPO}" fill="none" stroke="#a9c7e8" stroke-width="1.3"/></g></svg>`;
};
const statusBar = `<div class="sb"><span class="time">14:32</span>
  <svg style="left:335.8px;top:5px" width="15.4" height="12.6" viewBox="0 0 16 12"><path d="M8 11.5 0.5 3.6a10.6 10.6 0 0 1 15 0z" fill="currentColor"/></svg>
  <svg style="left:357.3px;top:5px" width="7.6" height="13" viewBox="0 0 7 12"><rect y="1.3" width="7" height="10.7" rx="1.3" fill="currentColor"/><rect x="2" width="3" height="1.8" rx=".4" fill="currentColor"/></svg></div>`;
const caret = '<span class="caret"></span>';
const tick = k => `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12l5 5L20 6" stroke-dasharray="23" stroke-dashoffset="${n(23 * (1 - k))}"/></svg>`;
const spinner = angle => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" style="transform:rotate(${n(angle)}deg)"><circle cx="12" cy="12" r="9" stroke="rgba(255,255,255,.35)" stroke-width="3"/><path d="M12 3a9 9 0 0 1 9 9" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg>`;
const badge = `<svg width="22" height="22" viewBox="0 0 24 24" style="flex:none"><circle cx="12" cy="12" r="12" fill="${COLOUR.correct}"/><path d="M7 12.3l3.4 3.4L17.2 9" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const err = (name, text) => style => `<div class="err" style="${style}">${icon(name, 16, 'var(--incorrect)')}<span>${text}</span></div>`;

// The messages of a screen. A slot shows one of them; in the motion, the old fades out before the new fades in.
const MESSAGE = {
  tip: style => `<p class="tip" style="${style}">Koden gäller i 10 minuter.<br>Hittar du den inte? Titta i skräpposten.</p>`,
  wrong: err('circle-x', 'Koden stämmer inte eller har gått ut. Försök igen eller be om en ny kod.'),
  blocked: err('circle-x', 'För många fel försök. Be om en ny kod.'),
  offline: err('wifi-off', 'Det gick inte att nå servern. Kontrollera anslutningen och försök igen.'),
  tooMany: err('timer', 'Du har bett om för många koder. Vänta en stund och försök igen.'),
  done: style => `<div class="done" style="${style}">${badge}<span>Du är inloggad.</span></div>`,
};
const stack = items => items.filter(([, o]) => o > 0)
  .map(([kind, o, dy = 0]) => MESSAGE[kind](`position:absolute;left:0;right:0;top:0;margin:0;opacity:${n(o)};transform:translateY(${n(dy)}px)`)).join('');

// S02: the email address and the terms.
const s02 = ({ email = '', focus = false, caretOn = true, accepted = 0, badEmail = false, badAccept = false } = {}) => `
  <div class="content">
    <div class="display">Logga in</div>
    <p class="body intro">Vi skickar en kod till din e-post. Är du ny här skapas ditt konto samtidigt.</p>
    <div class="label">E-postadress</div>
    <div class="field${focus ? ' focus' : ''}${badEmail ? ' bad' : ''}">${email ? `<span>${email}</span>${focus && caretOn ? caret : ''}` : `${focus && caretOn ? caret : ''}<span class="ph">namn@exempel.se</span>`}</div>
    ${badEmail ? err('circle-x', 'Skriv en giltig e-postadress.')('') : ''}
    <div class="accept">
      <div class="box${badAccept ? ' bad' : ''}">${accepted > 0 ? `<div class="fill" style="opacity:${n(clamp(accepted / 0.5))}">${tick(clamp((accepted - 0.3) / 0.7))}</div>` : ''}</div>
      <div><p class="body">Jag godkänner användarvillkoren. <span style="color:var(--muted)">Är jag under 18 år har min vårdnadshavare också godkänt dem.</span></p>
      ${badAccept ? err('circle-x', 'Godkänn villkoren för att få en kod.')('') : ''}</div>
    </div>
    <div class="links"><span class="link">Användarvillkor</span><span class="link">Integritetsmeddelande</span></div>
  </div>`;

// S03: the code. `ok` and `bad` are how far each cell has turned green or red, 0 to 1.
const s03 = ({ digits = '', active = -1, caretOn = true, digitIn = 1, ok = 0, bad = 0, dx = 0, slot = [['tip', 1]] } = {}) => {
  let cells = '';
  for (let i = 0; i < 6; i++) {
    if (i === 3) cells += '<div class="split"></div>';
    const g = at(ok, i), r = at(bad, i);
    let style = '';
    if (g > 0) style = `border:2px solid ${mix(COLOUR.border, COLOUR.correct, g)};background:${mix(COLOUR.surface, COLOUR.correctBg, g)};transform:scale(${n(1 + 0.04 * Math.sin(Math.PI * g))})`;
    else if (r > 0) style = `border:2px solid ${mix(COLOUR.border, COLOUR.incorrect, r)};background:${mix(COLOUR.surface, COLOUR.incorrectBg, r)}`;
    const k = at(digitIn, i);
    const inside = digits[i] ? (k > 0 ? `<span style="opacity:${n(k)};transform:scale(${n(0.92 + 0.08 * k)})">${digits[i]}</span>` : '') : (i === active && caretOn ? caret : '');
    cells += `<div class="cell${i === active ? ' active' : ''}" style="${style}">${inside}</div>`;
  }
  return `
  <div class="content">
    <div class="display">Kolla din e-post</div>
    <p class="body intro">Om adressen har en inbjudan har vi skickat en kod till <span class="addr">${EMAIL}</span>.</p>
    <div class="codes" style="transform:translateX(${n(dx)}px)">${cells}</div>
    <div class="slot" style="height:40px">${stack(slot)}</div>
  </div>`;
};

// The footer. `labels` are the button's texts, each with its opacity, and a spinner's angle while it waits.
const footer = ({ top = FOOT, o = 1, pressed = false, labels = [], quiet = [] }) => {
  if (o <= 0) return '';
  const button = labels.filter(([, lo]) => lo > 0)
    .map(([text, lo, angle]) => `<span style="opacity:${n(lo)}">${angle === undefined ? '' : spinner(angle)}${text}</span>`).join('');
  const row = quiet.filter(([, qo]) => qo > 0).map(([kind, qo, dy, a, b]) => kind === 'centre'
    ? `<div class="centre" style="opacity:${n(qo)};transform:translateY(${n(dy)}px)">${a}</div>`
    : `<div class="pair" style="opacity:${n(qo)};transform:translateY(${n(dy)}px)"><span class="left">${a}</span>${b}</div>`).join('');
  return `<div class="foot" style="top:${n(top)}px;opacity:${n(o)}">
    <div class="btn${pressed ? ' pressed' : ''}" style="transform:scale(${pressed ? 0.97 : 1})">${button}</div>
    <div class="quiet">${row}</div></div>`;
};
const wait = s => `<span class="wait">Ny kod om ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}</span>`;
const resend = '<span class="right">Skicka ny kod</span>';
const tryFree = (o, dy = 0) => ['centre', o, dy, 'Prova gratis utan konto'];
const pair = (o, right, dy = 0) => ['pair', o, dy, 'Ändra adress', right];

const keys = rows => rows.map(r => `<div class="row">${r.map(k => {
  const cls = k === '⇧' || k === '⌫' || k === '?123' ? 'k wide' : k === ' ' ? 'k space' : k === '→' ? 'k go' : 'k';
  return `<div class="${cls}">${k === ' ' ? 'Svenska' : k}</div>`;
}).join('')}</div>`).join('');
// The keyboard offers the address of the phone's account, and the number pad the code from the email.
const letters = k => k <= 0 ? '' : `<div class="kb" style="transform:translateY(${n((1 - k) * KB)}px)"><div class="strip"><span>${EMAIL}</span></div>
  ${keys([['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p', 'å'], ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', 'ö', 'ä'], ['⇧', 'z', 'x', 'c', 'v', 'b', 'n', 'm', '⌫'], ['?123', '@', ' ', '.', '→']])}
  <div class="gb"></div></div>`;
const numberPad = k => k <= 0 ? '' : `<div class="kbn" style="transform:translateY(${n((1 - k) * PAD)}px)"><div class="strip"><span class="chip">${icon('mail', 18, '#444')}${CODE}</span></div>
  <div class="rows">
    <div class="r"><div class="n">1</div><div class="n">2</div><div class="n">3</div><div class="n s">−</div></div>
    <div class="r"><div class="n">4</div><div class="n">5</div><div class="n">6</div><div class="n s">␣</div></div>
    <div class="r"><div class="n">7</div><div class="n">8</div><div class="n">9</div><div class="n s">⌫</div></div>
    <div class="r"><div class="n">,</div><div class="n">0</div><div class="n">.</div><div class="n s go">→</div></div>
  </div><div class="gb"></div></div>`;

// A phone. `pages` are the contents that move, each with its page offset: 0 in the middle, 1 to the right.
const phone = ({ scroll = 0, pages = [], back = 1, dots = 0, note = [], foot = null, keyboard = '', finger = null }) => {
  const moving = pages.filter(([, d]) => Math.abs(d) < 1)
    .map(([html, d]) => `<div class="layer" style="${d === 0 ? '' : pageStyle(d)}">${html}</div>`).join('');
  const backButton = back > 0 ? `<div class="round" style="opacity:${n(back)}">${icon('arrow-left', 24, 'var(--text)')}</div>` : '';
  return `<div class="phone">
    <div class="layer" style="transform:translateY(${n(-scroll)}px)">${wave()}${moving}${backButton}</div>
    ${dots > 0 ? `<div class="tourdots" style="opacity:${n(dots)}"></div>` : ''}
    ${note.length ? `<div class="note" style="height:40px">${stack(note)}</div>` : ''}
    <div class="gb"></div>
    ${foot ? footer(foot) : ''}${keyboard}${statusBar}
    ${finger ? `<div class="finger" style="left:${finger.x}px;top:${finger.y}px;opacity:${n(finger.o)}"></div>` : ''}
  </div>`;
};
const tourPage = '<div class="tourpage"></div>';

// ---------------------------------------------------------------- the states

const STATE = {
  // The tour's last page is the app's own screenshot.
  tour: () => '<div class="phone"><img src="../../01-welcome-tour/s30-tour-4-packages.png" width="393" height="852" style="display:block" alt=""></div>',
  s02: () => phone({ pages: [[s02(), 0]], foot: { labels: [['Skicka kod', 1]], quiet: [tryFree(1)] } }),
  s02Typing: () => phone({ scroll: SCROLL_S02, pages: [[s02({ email: EMAIL, focus: true }), 0]], foot: { top: RIDE_S02, labels: [['Skicka kod', 1]] }, keyboard: letters(1) }),
  s02Sending: () => phone({ pages: [[s02({ email: EMAIL, accepted: 1 }), 0]], foot: { labels: [['Skickar kod …', 1, 0]], quiet: [tryFree(1)] } }),
  s02Missing: () => phone({ pages: [[s02({ email: 'amina@exempel', badEmail: true, badAccept: true }), 0]], foot: { labels: [['Skicka kod', 1]], quiet: [tryFree(1)] } }),
  s02Offline: () => phone({ pages: [[s02({ email: EMAIL, accepted: 1 }), 0]], note: [['offline', 1]], foot: { labels: [['Skicka kod', 1]], quiet: [tryFree(1)] } }),
  s02TooMany: () => phone({ pages: [[s02({ email: EMAIL, accepted: 1 }), 0]], note: [['tooMany', 1]], foot: { labels: [['Skicka kod', 1]], quiet: [tryFree(1)] } }),
  s03: () => phone({ pages: [[s03({ active: 0 }), 0]], foot: { top: RIDE_S03, labels: [['Logga in', 1]], quiet: [pair(1, wait(52))] }, keyboard: numberPad(1) }),
  s03Checking: () => phone({ pages: [[s03({ digits: CODE }), 0]], foot: { top: RIDE_S03, labels: [['Loggar in …', 1, 0]], quiet: [pair(1, wait(31))] }, keyboard: numberPad(1) }),
  s03Right: () => phone({ pages: [[s03({ digits: CODE, ok: 1, slot: [['done', 1]] }), 0]], back: 0 }),
  s03Wrong: () => phone({ pages: [[s03({ digits: WRONG, bad: 1, slot: [['wrong', 1]] }), 0]], foot: { labels: [['Logga in', 1]], quiet: [pair(1, resend)] } }),
  s03Blocked: () => phone({ pages: [[s03({ digits: WRONG, bad: 1, slot: [['blocked', 1]] }), 0]], foot: { labels: [['Skicka ny kod', 1]], quiet: [pair(1, '')] } }),
  s03Offline: () => phone({ pages: [[s03({ digits: CODE, slot: [['offline', 1]] }), 0]], foot: { labels: [['Logga in', 1]], quiet: [pair(1, wait(24))] } }),
};

// ---------------------------------------------------------------- the motion

// The way through when all goes well, in ms. A tap is a finger down and up; the app acts on the up.
const T = {
  go: 700, goUp: 820,            // Get started on the tour's last page
  field: 1900, fieldUp: 1980,    // the email field
  suggest: 2600, suggestUp: 2680, // the address that the keyboard offers
  box: 3200, boxUp: 3280,        // the terms
  send: 3900, sendUp: 4020,      // Skicka kod
  sent: 4900,                    // the API has sent the code
  focus: 5600,                   // the first cell takes the focus
  chip: 6300, chipUp: 6380,      // the code that the number pad offers from the email
  login: 7050, loginUp: 7170,    // Logga in
  ok: 8000,                      // the API accepts the code
  end: 9800,
};
const TAPS = [
  [T.go, T.goUp, 196.5, FOOT + 24], [T.field, T.fieldUp, 196.5, 362], [T.suggest, T.suggestUp, 196.5, PH - KB + 22],
  [T.box, T.boxUp, 32, 342], [T.send, T.sendUp, 196.5, RIDE_S02 + 24], [T.chip, T.chipUp, 196.5, PH - PAD + 22],
  [T.login, T.loginUp, 196.5, RIDE_S03 + 24],
];
const fingerAt = (t, taps) => {
  for (const [down, up, x, y] of taps) {
    if (t >= down - 140 && t <= up + 180) return { x, y, o: clamp((t - (down - 140)) / 140) * (1 - clamp((t - up) / 180)) };
  }
  return null;
};
const pressedAt = (t, taps) => taps.some(([down, up]) => t >= down && t < up);
const countdown = (t, sentAt) => Math.max(0, 60 - Math.ceil(Math.max(0, t - sentAt) / 1000));

function rightFrame(t, { fingers = true } = {}) {
  const caretOn = Math.floor(t / 530) % 2 === 0, angle = t * 0.45;
  const p1 = t < T.goUp ? 0 : spring(t - T.goUp);       // the tour's page → S02
  const p2 = t < T.sent ? 0 : spring(t - T.sent);       // S02 → S03
  const k1 = since(t, T.fieldUp, 280) * (1 - since(t, T.sendUp, 280));   // the keyboard
  const k2 = since(t, T.focus, 280) * (1 - since(t, T.ok, 280));         // the number pad
  const away = since(t, T.ok, 150);                     // what has no job once the learner is in
  const toBusy1 = clamp((t - T.sendUp) / 80), busy1 = clamp((t - T.sendUp - 80) / 80);
  const toBusy2 = clamp((t - T.loginUp) / 80), busy2 = clamp((t - T.loginUp - 80) / 80);
  const sent = t >= T.sendUp;

  const form = s02({ email: t >= T.suggestUp ? EMAIL : '', focus: t >= T.fieldUp && !sent, caretOn, accepted: since(t, T.boxUp, 180) });
  const digitIn = [0, 1, 2, 3, 4, 5].map(i => since(t, T.chipUp + 40 * i, 120));
  const ok = [0, 1, 2, 3, 4, 5].map(i => since(t, T.ok + 30 * i, 180));
  const code = s03({
    digits: t >= T.chipUp ? CODE : '', active: t >= T.focus && t < T.chipUp ? 0 : -1, caretOn, digitIn, ok,
    slot: [['tip', 1 - clamp((t - T.ok) / 120)], ['done', since(t, T.ok + 120, 210), 4 * (1 - since(t, T.ok + 120, 210))]],
  });
  const pages = [[tourPage, -p1], [form, 1 - p1 - p2]];
  if (p2 > 0) pages.push([code, 1 - p2]);
  return phone({
    scroll: SCROLL_S02 * k1,
    pages,
    back: inHalf(p1) * (1 - away),
    dots: outHalf(p1),
    foot: {
      top: FOOT + (RIDE_S02 - FOOT) * k1 + (RIDE_S03 - FOOT) * k2,
      o: 1 - away,
      pressed: pressedAt(t, TAPS.filter(([down]) => [T.go, T.send, T.login].includes(down))),
      labels: [
        ['Kom igång', outHalf(p1)],
        ['Skicka kod', inHalf(p1) * (1 - toBusy1)],
        ['Skickar kod …', busy1 * outHalf(p2), angle],
        ['Logga in', inHalf(p2) * (1 - toBusy2)],
        ['Loggar in …', busy2, angle],
      ],
      quiet: [
        tryFree(inHalf(p1) * (1 - clamp(k1 / 0.5)) * outHalf(p2), 8 * (1 - inHalf(p1))),
        pair(inHalf(p2), wait(countdown(t, T.sent)), 8 * (1 - inHalf(p2))),
      ],
    },
    keyboard: letters(k1) + numberPad(k2),
    finger: fingers ? fingerAt(t, TAPS) : null,
  });
}

// A wrong code. It starts as S03 checks the code; the API answers at W.bad.
const W = { bad: 700, end: 2700 };
const shake = ms => (ms >= 360 ? 0 : -8 * Math.sin(2 * Math.PI * ms / 120) * (1 - ms / 360));
function wrongFrame(t) {
  const caretOn = true, angle = t * 0.45, u = t - W.bad;
  const red = t < W.bad ? 0 : ease(u, 120), pad = t < W.bad ? 1 : 1 - ease(u, 280);
  const code = s03({
    digits: WRONG, caretOn, bad: red, dx: t < W.bad ? 0 : shake(u),
    slot: [['tip', 1 - clamp(u / 100)], ['wrong', since(t, W.bad + 100, 180), 4 * (1 - since(t, W.bad + 100, 180))]],
  });
  const swap = clamp(u / 80), swapIn = clamp((u - 80) / 80);
  return phone({
    pages: [[code, 0]],
    foot: {
      top: FOOT + (RIDE_S03 - FOOT) * pad,
      labels: [['Loggar in …', 1 - swap, angle], ['Logga in', swapIn]],
      quiet: [pair(1, `<span style="position:relative;display:inline-block">
        <span style="opacity:${n(1 - swap)}">${wait(countdown(t, -18000))}</span>
        <span style="position:absolute;right:0;top:0;white-space:nowrap;opacity:${n(swapIn)}">${resend}</span></span>`)],
    },
    keyboard: numberPad(pad),
  });
}
