// Draws Boken, the part of the app that holds Teoriproffs' own digital book (D-152, D-154), a proposal for
// WP-132: S39 Boken, with the test areas as chapters and every moment with its state (C33); S40 a lesson;
// and S41 the check of a moment, a question with its feedback and the end. Boken has its own colour,
// pistachio, which the PO chose on 2026-12-21 from the six of BOOK_COLOURS, and every page of Boken
// follows it. The page loads home.js first and uses its pieces: the phone, the footer, the tags, the
// tiles of the parts, the cars and the moments of car B. Sizes are dp on an iPhone 15 (393 × 852), and
// the texts are the design's Swedish texts.

// The six colours that the PO compared for Boken on 2026-12-21, kept so that the choice can be made again
// (sheet.html?view=colours). The PO chose Pistage.
const BOOK_COLOURS = [
  ['Pistage', PART.book],
  ['Violett', { name: 'Boken', tint: '#f3e8f9', pill: '#e6d3f2', line: '#b98fd8', ink: '#5f2d7f' }],
  ['Oliv', { name: 'Boken', tint: '#f1f1dc', pill: '#e3e4bd', line: '#adae5a', ink: '#53551a' }],
  ['Turkos', { name: 'Boken', tint: '#ddf2f4', pill: '#c4e8ec', line: '#5cb8c4', ink: '#165c66' }],
  ['Indigo', { name: 'Boken', tint: '#e7e9fb', pill: '#d5d9f7', line: '#8d97df', ink: '#323f8e' }],
  ['Ljung', { name: 'Boken', tint: '#f8e8f2', pill: '#f0d3e6', line: '#d390bb', ink: '#7a2c5e' }],
];
const BK = PART.book;

// ---------------------------------------------------------------- the state of a moment (C33)

// Each state has a colour, a word and a symbol of its own, so that the colour is never the only sign
// (SWR-APP-164). The symbol fills as a ring does: full when every answer of the check was right, half
// when at least half were, a quarter when fewer were, and empty before the first check. `mark` is the
// symbol's colour, at 3 to 1 or more on white, and `ink` writes the word at 4.5 to 1 or more.
const MSTATE = {
  understood: { word: 'Förstått', mark: '#16a34a', ink: '#166534', fill: 1 },
  partly: { word: 'Delvis', mark: '#d26a0c', ink: '#8a4b0f', fill: 0.5 },
  not: { word: 'Inte förstått', mark: '#c9372c', ink: '#b42318', fill: 0.25 },
  none: { word: 'Inte gjort', mark: '#7d8799', ink: 'var(--muted)', fill: 0 },
};
const stateMark = (state, size = 24) => {
  const s = MSTATE[state], c = size / 2, r = c - 1.6;
  const sector = s.fill >= 1 ? `<circle cx="${c}" cy="${c}" r="${n(r)}" fill="${s.mark}"/>`
    : s.fill > 0 ? (() => {
      const a = 2 * Math.PI * s.fill - Math.PI / 2, x = c + r * Math.cos(a), y = c + r * Math.sin(a);
      return `<path d="M${c} ${c}V${n(c - r)}A${n(r)} ${n(r)} 0 ${s.fill > 0.5 ? 1 : 0} 1 ${n(x)} ${n(y)}Z" fill="${s.mark}"/>`;
    })() : '';
  return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true" style="flex:none;display:block">
    <circle cx="${c}" cy="${c}" r="${n(r)}" fill="#ffffff" stroke="${s.mark}" stroke-width="2"/>${sector}</svg>`;
};
const lockMark = (size = 24) => `<span class="lockmark" style="width:${size}px;height:${size}px">${icon('lock', 15, '#7d8799', 2.2)}</span>`;

// ---------------------------------------------------------------- the pictures of the lessons

// The pictures of a lesson are our own (D-152), drawn from above as the simulator draws its scenes (D-146),
// with depth: a soft light from the top left and a shadow under all that stands, kerbs, gardens and slate
// roofs round the roads, and the path of each road user as a ribbon in Boken's colour. The learner's car has
// Boken's colours, and the other road users are grey. In the app each picture moves, and stands still with
// reduced motion; the sheets show its key frame, where the car that moves leaves a fading trail.
const BOOK_CAR = ['#e6f0c8', '#c6dc8c', '#9dbb55', '#46591a'];
const WHITE_CAR = ['#ffffff', '#eef1f5', '#d3d9e1', '#6b7686'];
const ASPHALT = '#d4dae2', KERB = '#ece7dd';
let sceneIds = 0;
// A small generator of numbers, so that the grass comes out the same every time.
const seeded = seed => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const lawn = (w, h, id, seed = 7) => {
  const r = seeded(seed);
  const tufts = Array.from({ length: Math.round((w * h) / 240) }, () =>
    `M${n(r() * w)} ${n(r() * h)}l${n(0.8 + r() * 1.4)} ${n(-1.8 - r() * 2)}`).join('');
  return `<rect width="${w}" height="${h}" fill="url(#${id}g)"/><path d="${tufts}" stroke="#bad6ad" stroke-width=".9" stroke-linecap="round"/>`;
};
const sceneDefs = id => `<linearGradient id="${id}g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e4f0db"/><stop offset="1" stop-color="#d0e4c6"/></linearGradient>
  <radialGradient id="${id}t" cx=".36" cy=".32" r=".78"><stop offset="0" stop-color="#bfe0ad"/><stop offset=".65" stop-color="#95c486"/><stop offset="1" stop-color="#7aab6c"/></radialGradient>
  <radialGradient id="${id}v" cx=".5" cy=".45" r=".75"><stop offset=".6" stop-color="#1e2a3b" stop-opacity="0"/><stop offset="1" stop-color="#1e2a3b" stop-opacity=".09"/></radialGradient>
  <linearGradient id="${id}a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9dfe6"/><stop offset="1" stop-color="#ced5de"/></linearGradient>`;
// A tree from above: its shadow to the bottom right, its crown in the light, and a glint.
const tree = (id, x, y, r) => `<circle cx="${n(x + r * 0.35)}" cy="${n(y + r * 0.45)}" r="${r}" fill="#1e2a3b" opacity=".13"/>
  <circle cx="${x}" cy="${y}" r="${r}" fill="url(#${id}t)"/><circle cx="${n(x - r * 0.32)}" cy="${n(y - r * 0.32)}" r="${n(r * 0.42)}" fill="#ffffff" opacity=".16"/>`;
// A house from above: its roof in two slopes of slate, the ridge, the chimney and the shadow.
const roof = (x, y, w, h) => `<rect x="${x + 3}" y="${y + 4}" width="${w}" height="${h}" rx="2" fill="#1e2a3b" opacity=".12"/>
  <rect x="${x}" y="${y}" width="${w}" height="${h / 2}" rx="1.5" fill="#e0e4ea"/><rect x="${x}" y="${y + h / 2}" width="${w}" height="${h / 2}" rx="1.5" fill="#c3cad4"/>
  <path d="M${x + 1.5} ${y + h / 2}H${x + w - 1.5}" stroke="#f1f3f6" stroke-width="1.2"/><rect x="${n(x + w * 0.7)}" y="${y + 4}" width="5" height="6" rx="1" fill="#a9b2be"/>`;
// The path of a road user: a soft ribbon in Boken's colour, with a white centre and a head.
const ribbon = (d, head) => `<path d="${d}" fill="none" stroke="${BK.line}" stroke-opacity=".55" stroke-width="10" stroke-linecap="round"/>
  <path d="${d}" fill="none" stroke="#ffffff" stroke-width="1.6" stroke-dasharray="3 4" stroke-linecap="round"/><path d="${head}" fill="${BK.ink}"/>`;
// The car that moves leaves a trail of fading copies of itself.
const trail = (x, y, angle, s, c, dx, dy) => [3, 2, 1].map(k => `<g opacity="${n(0.06 * (4 - k))}">${car(x + dx * k, y + dy * k, angle, s, c)}</g>`).join('');
// Who goes first: a number on Boken's ink.
const order = (x, y, k) => `<circle cx="${n(x + 0.8)}" cy="${n(y + 1.4)}" r="9.5" fill="#1e2a3b" opacity=".16"/>
  <circle cx="${n(x)}" cy="${n(y)}" r="9" fill="${BK.ink}" stroke="#ffffff" stroke-width="1.8"/>
  <text x="${n(x)}" y="${n(y + 3.9)}" text-anchor="middle" font-family="Readex" font-weight="600" font-size="11" fill="#ffffff">${k}</text>`;
// A police officer from above, in the yellow vest, with the arms out to stop the traffic.
const officer = (x, y) => `<g transform="translate(${x} ${y})"><ellipse cx="2" cy="3" rx="9" ry="5" fill="#1e2a3b" opacity=".14"/>
  <path d="M-10 0H10" stroke="#2b4a70" stroke-width="3.2" stroke-linecap="round"/><rect x="-5" y="-4" width="10" height="8" rx="3.5" fill="#f2d33f"/>
  <rect x="-5" y="-.6" width="10" height="1.4" fill="#e4e8ee"/><circle cx="0" cy="0" r="3.4" fill="#22405f"/></g>`;
const SCENE = {
  // Högerregeln: two cars meet in a crossroads without signs, and the one from the right goes first.
  crossroads: (w, h, id, { numbers = true, police = false } = {}) => {
    const cx = 206, cy = 98, half = 24;
    const blocks = [[-20, -20, cx - half + 20, cy - half + 20], [cx + half, -20, w - cx - half + 20, cy - half + 20],
      [-20, cy + half, cx - half + 20, h - cy - half + 20], [cx + half, cy + half, w - cx - half + 20, h - cy - half + 20]];
    return `<defs>${sceneDefs(id)}<clipPath id="${id}c">${blocks.map(([x, y, bw, bh]) => `<rect x="${x + 7}" y="${y + 7}" width="${bw - 14}" height="${bh - 14}" rx="8"/>`).join('')}</clipPath></defs>
      <rect width="${w}" height="${h}" fill="url(#${id}a)"/>
      ${blocks.map(([x, y, bw, bh]) => `<rect x="${x}" y="${y}" width="${bw}" height="${bh}" rx="14" fill="${KERB}" stroke="#d8d0c2" stroke-width="1"/>`).join('')}
      <g clip-path="url(#${id}c)">${lawn(w, h, id)}
        ${roof(40, 8, 66, 42)}${roof(28, 140, 58, 38)}${roof(296, 136, 52, 34)}
        ${tree(id, 144, 38, 14)}${tree(id, 126, 58, 8)}${tree(id, 262, 28, 14)}${tree(id, 300, 18, 10)}${tree(id, 334, 50, 13)}
        ${tree(id, 140, 154, 12)}${tree(id, 264, 160, 13)}</g>
      <path d="M0 ${cy}H${cx - half - 8}M${cx + half + 8} ${cy}H${w}M${cx} 0V${cy - half - 8}M${cx} ${cy + half + 8}V${h}" stroke="#ffffff" stroke-width="1.6" stroke-dasharray="8 6"/>
      ${numbers ? ribbon(`M${cx + half + 16} ${cy - 12}H${cx - half - 38}`, `M${cx - half - 48} ${cy - 12}l9 -6v12z`) : ''}
      ${numbers ? trail(cx + half + 40, cy - 12, 90, 1.02, GREY_CAR, 13, 0) : ''}
      ${car(cx + 12, cy + half + 34, 180, 1.02, BOOK_CAR)}${car(cx + half + 40, cy - 12, 90, 1.02, GREY_CAR)}
      ${police ? officer(cx - 4, cy + 2) : ''}
      ${numbers ? order(cx + half + 40, cy - 33, 1) + order(cx + 34, cy + half + 34, 2) : ''}
      <rect width="${w}" height="${h}" fill="url(#${id}v)"/>`;
  },
  // Ut från en parkering: the learner's car waits at the exit while a car from the left passes.
  parking: (w, h, id) => {
    const top = 8, bottom = 56, mid = 32;
    return `<defs>${sceneDefs(id)}</defs>${lawn(w, h, id, 11)}
      <rect x="0" y="0" width="${w}" height="${bottom + 8}" fill="${KERB}"/><rect x="0" y="${top}" width="${w}" height="${bottom - top}" fill="url(#${id}a)"/>
      <path d="M0 ${top}H${w}M0 ${bottom}H146M198 ${bottom}H${w}" stroke="#d8d0c2" stroke-width="1"/>
      <rect x="12" y="${bottom + 8}" width="236" height="${h - bottom}" rx="8" fill="#dde2e9"/><rect x="146" y="${bottom}" width="52" height="12" fill="#dde2e9"/>
      ${[0, 1, 2, 3].map(i => `<path d="M${26 + i * 36} ${h}V${h - 24}" stroke="#ffffff" stroke-width="1.6"/>`).join('')}
      ${car(44, h - 12, 0, 0.82, WHITE_CAR)}${car(116, h - 10, 0, 0.82, GREY_CAR)}
      ${tree(id, 280, 84, 12)}${tree(id, 316, 94, 14)}${tree(id, 344, 76, 9)}
      <path d="M0 ${mid}H${w}" stroke="#ffffff" stroke-width="1.6" stroke-dasharray="8 6"/>
      ${ribbon(`M88 ${bottom - 12}H${w - 44}`, `M${w - 34} ${bottom - 12}l-9 -6v12z`)}
      ${trail(66, bottom - 12, -90, 0.95, GREY_CAR, -13, 0)}${car(66, bottom - 12, -90, 0.95, GREY_CAR)}
      ${car(172, bottom + 24, 180, 0.95, BOOK_CAR)}
      ${order(66, bottom - 33, 1)}${order(196, bottom + 24, 2)}
      <rect width="${w}" height="${h}" fill="url(#${id}v)"/>`;
  },
};
// A picture at w × h. A small one, such as the picture of the lesson on top of Boken, shows the part
// `box` of the lesson's own picture, drawn at the lesson's size `design`, so that both show one drawing.
const scene = (kind, w, h, opts = {}) => {
  const id = `sc${sceneIds++}`, [dw, dh] = opts.design || [w, h], box = opts.box || [0, 0, dw, dh];
  return `<svg class="scene" width="${w}" height="${h}" viewBox="${box.join(' ')}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs><clipPath id="${id}x"><rect width="${dw}" height="${dh}"/></clipPath></defs>
    <g clip-path="url(#${id}x)">${SCENE[kind](dw, dh, id, opts)}</g></svg>`;
};
const THUMB = { numbers: false, design: [353, 188], box: [136, 30, 140, 140] };

// ---------------------------------------------------------------- the learners' states

// Elin's states, a week in: she checked 18 moments of her plan and has 15 understood, 2 partly and one not.
// Väjningsplikt och högerregeln is the moment of now. Every other moment is not done.
const ELIN_STATES = {
  'basic-rules': 'understood', controls: 'understood', 'warning-signs': 'understood', 'priority-signs': 'partly',
  attention: 'understood', 'prohibitory-signs': 'understood', 'speed-rules': 'understood', 'speed-and-risk': 'understood',
  manoeuvring: 'understood', 'mandatory-signs': 'understood', placement: 'not', 'road-markings': 'understood',
  lanes: 'partly', 'traffic-signals': 'understood', turning: 'understood', 'signals-to-others': 'understood',
  interaction: 'understood', 'pedestrians-and-cyclists': 'understood',
};
const NOW = 'give-way';
// Without an account, the free tier opens the first three moments of the plan (D-156, proposed), and the
// rest show a lock that leads to the sign-in (S02). From the launch, a learner who is signed in without a
// pass has the same free moments, and the lock leads to the passes (S28).
const FREE = PLAN.slice(0, 3).map(m => m.id);

// ---------------------------------------------------------------- S39 Boken

const understoodIn = (list, states) => list.filter(([id]) => states[id] === 'understood').length;

// A moment's row: its state, its name, and the check, which starts without the lesson (SWR-APP-162). A tap on
// the row opens the lesson (S40). The state's word is read by TalkBack and explained once at the end of
// the book, so the row carries only its symbol, whose shape tells the state without the colour. The columns
// line up with the chapter's: the symbol under its number, the name under its title and the check under its
// ring. A locked moment shows the lock, and a tap leads to the sign-in.
const checkButton = `<span class="checkbtn" style="background:${BK.tint}">${icon('clipboard-check', 20, BK.ink, 2)}</span>`;
const momentRow = (id, name, { states = {}, locked = false } = {}) => {
  if (locked) return `<div class="mrow locked"><span class="mark">${lockMark()}</span><div class="name">${name}</div></div>`;
  const state = states[id] || 'none', now = id === NOW && states === ELIN_STATES;
  return `<div class="mrow${now ? ' now' : ''}"${now ? ` style="background:${BK.tint}"` : ''}><span class="mark">${stateMark(state)}</span>
    <div class="name">${name}${now ? `<span class="nowpill" style="background:${BK.pill};color:${BK.ink}">Nu</span>` : ''}</div>${checkButton}</div>`;
};
// How far a chapter has come: the count of the moments understood, and a small ring beside it that fills in
// the green of progress. The count stands beside the ring, so that two digits never touch its colour.
const chapterRing = (done, total, size = 26) => {
  const c = size / 2, r = c - 2.5, len = 2 * Math.PI * r;
  return `<span class="cprog"><span class="ccount">${done}/${total}</span><svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true" style="display:block">
    <circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="#e3e9d9" stroke-width="3.5"/>
    ${done > 0 ? `<circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="#16a34a" stroke-width="3.5" stroke-linecap="round"
      stroke-dasharray="${n(len)}" stroke-dashoffset="${n(len * (1 - done / total))}" transform="rotate(-90 ${c} ${c})"/>` : ''}</svg></span>`;
};
// A chapter: its number, its title, the ring and the chevron. Every chapter is closed when Boken opens, and a
// tap on its head opens or closes it. An open chapter shows its moments in the order of the book.
const chapter = (index, { states = {}, free = false, open = false, to = 99 } = {}) => {
  const [area, list] = MOMENTS[index];
  const rows = open ? list.slice(0, to).map(([id, name]) => momentRow(id, name, { states, locked: free && !FREE.includes(id) })).join('') : '';
  return `<div class="chapter${open ? ' open' : ''}"><div class="chead">
      <span class="cnum" style="background:${BK.pill};color:${BK.ink}">${index + 1}</span>
      <div class="cname">${AREA[area].name}</div>${chapterRing(understoodIn(list, states), list.length)}
      <span class="cchev" style="transform:rotate(${open ? 180 : 0}deg)">${icon('chevron-down', 22, 'var(--muted)', 2.2)}</span></div>${rows}</div>`;
};
// The lesson to read next, on top: the moment of now, or the lesson the learner last opened.
// The card on top since D-183: Övning's card (prHero in practice.js) in Teorikunskap's colours, with the green bar
// of the moments understood out of all, full when every one is. The views call it as they render, after
// practice.js has loaded.
const understoodOf = states => Object.values(states).filter(state => state === 'understood').length;
const bookHero = ({ label, id, meta, understood }) => prHero({ label, title: momentOf(id).name,
  meter: progressBar(understood / MOMENT_COUNT), figure: `${understood} av ${MOMENT_COUNT}`,
  figColour: understood === MOMENT_COUNT ? FLAG.good.ink : 'var(--text)', line: meta, art: bookIcon2(56), look: BK });

const BOOK_TITLE = heading('Teorin bakom svaren', `${MOMENT_COUNT} moment i fem kapitel. Läs eller lyssna, och visa sedan att du förstått.`);
// Teorikunskap's tag and head as the app has them since D-163.
const TK = { ...BK, name: 'Teorikunskap' };
const TK_TITLE = heading('Teorin bakom svaren', `${MOMENT_COUNT} moment i fem kapitel. Läs lektionen och visa sedan att du förstått.`);
const elinHero = () => bookHero({ label: 'Läs härnäst', id: NOW, meta: 'Trafikregler · läs på 5 min', understood: understoodOf(ELIN_STATES) });
const chapters = (states, open = -1, extra = {}) => MOMENTS.map((_, i) => chapter(i, { states, open: i === open, ...extra })).join('');
const bookPage = (title = BOOK_TITLE) => `${title}${elinHero()}<div class="chapters">${chapters(ELIN_STATES)}</div>`;
// Further down, after a tap on the chapter of the rules: its moments open under its head.
const BOOK_RULES_SCROLL = 330;
const bookPageRules = () => bookPage().replace(chapters(ELIN_STATES), chapters(ELIN_STATES, 3, { to: 9 }));
// Every moment understood: the bar is full and its figure green, and the card offers the first moment of the
// plan to read again (D-183).
const ALL_UNDERSTOOD = Object.fromEntries(PLAN.map(m => [m.id, 'understood']));
const bookPageDone = () => `${TK_TITLE}${bookHero({ label: 'Läs igen', id: PLAN[0].id,
  meta: `${AREA[PLAN[0].area].name} · läs på 5 min`, understood: MOMENT_COUNT })}<div class="chapters">${chapters(ALL_UNDERSTOOD)}</div>`;
const bookPageFree = (title = BOOK_TITLE) => `${title}
    ${bookHero({ label: 'Börja här', id: FREE[0], meta: 'Fri att läsa · 5 min', understood: 0 })}
    <div class="prow signin"><span class="lockround" style="background:${BK.pill}">${icon('lock', 18, BK.ink, 2.2)}</span><div class="txt"><div class="name">Logga in för alla ${MOMENT_COUNT} moment</div>
      <div class="line">Tre moment är fria att prova</div></div>${chevron('var(--muted)')}</div>
    <div class="chapters">${chapter(0, { free: true, open: true, to: 4 })}</div>`;

// A screen of Boken: the back button, the tag of Boken, the page and its button. `scroll` moves the page
// under the bar of the back button, which gets a line when the page has scrolled.
const bookScreen = ({ body, button, quiet = [], scroll = 0, extra = '', top = 92, foot, tag = BK }) => `<div class="phone">
    <div class="layer"><div class="part" style="top:${top - scroll}px">${body}</div></div>
    ${scroll > 0 ? '<div class="bar"></div>' : ''}<div class="footfade"></div>
    <div class="round">${icon('arrow-left', 24, 'var(--text)')}</div><div class="crumb">${partPill(tag)}</div>${extra}
    <div class="gb"></div>${foot ?? footer({ labels: [[button, 1]], quiet })}${statusBar}</div>`;

// ---------------------------------------------------------------- S40 A lesson

// A source under a paragraph. A tap opens the wording of the provision (S10).
const source = text => `<span class="source" style="background:${BK.tint};color:${BK.ink}">${icon('scale', 15, BK.ink, 2)}${text}</span>`;
const listen = () => `<div class="listen">${icon('volume-2', 20, 'var(--text)')}<span>Lyssna</span></div>`;
const lessonPage = () => `<div class="llabel" style="color:${BK.ink}">Kapitel 4 · Trafikregler</div>
    <div class="ltitle">Väjningsplikt och högerregeln</div>
    <div class="hcard lpic" style="background:${BK.tint}">${scene('crossroads', 353, 188)}<div class="replay">${icon('rotate-ccw', 18, 'var(--text)', 2.2)}</div></div>
    <p class="ltext">När din väg korsar en annan bils väg ska du släppa fram bilen som kommer från höger. Det kallas högerregeln.</p>
    ${source('Trafikförordningen 3 kap. 18 §')}
    <p class="ltext">Att ha väjningsplikt betyder att du i god tid visar att du släpper fram den andra. Du saktar in eller stannar.</p>
    ${source('Trafikförordningen 3 kap. 5 §')}
    <p class="ltext">Kör du ut från en parkering, en bensinstation eller en gård gäller inte högerregeln. Då släpper du fram alla på vägen.</p>`;
// How far the learner has read, as a line under the tag.
const readLine = share => `<div class="readline"><div style="width:${n(share * 100)}%;background:${BK.line}"></div></div>`;

// ---------------------------------------------------------------- S41 The check of a moment

// The check's progress: a segment for each question, filled as it is answered.
const checkBar = (answered, total) => `<div class="checkbar">${Array.from({ length: total }, (_, i) =>
  `<span style="background:${i < answered ? BK.line : '#e6dfd3'}"></span>`).join('')}</div>`;
const OPTIONS = ['Du ska släppa fram bilen', 'Bilen ska släppa fram dig', 'Den som kommer först kör först'];
const crossMark = `<svg width="22" height="22" viewBox="0 0 24 24" style="flex:none"><circle cx="12" cy="12" r="12" fill="${COLOUR.incorrect}"/><path d="M8.2 8.2l7.6 7.6M15.8 8.2l-7.6 7.6" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></svg>`;
const option = (text, kind) => kind === 'right' ? `<div class="opt right">${badge}<span>${text}</span><b>Rätt svar</b></div>`
  : kind === 'wrong' ? `<div class="opt wrong">${crossMark}<span>${text}</span><b>Ditt svar</b></div>`
  : `<div class="opt"><span class="radio"></span><span>${text}</span></div>`;
const EXPLAIN = 'När du kör ut från en parkering släpper du fram alla på vägen, från båda hållen. Högerregeln gäller inte här.';
const questionPage = chosen => `<div class="llabel" style="color:${BK.ink}">Fråga 2 av 4</div>
    <div class="hcard qpic first" style="background:${BK.tint}">${scene('parking', 353, 108)}</div>
    <div class="qtext after">Du kör ut från en parkering, och en bil kommer från vänster. Vem ska släppa fram den andra?</div>
    <div class="opts">${OPTIONS.map((text, i) => option(text, i === 0 ? 'right' : i === chosen ? 'wrong' : '')).join('')}</div>`;
// The feedback after each answer (SWR-APP-161): whether it was right, the explanation and its source, and
// the next question where every screen has its button.
const feedback = right => `<div class="feedback ${right ? 'ok' : 'bad'}">
    <div class="fhead">${right ? badge : crossMark}<span>${right ? 'Rätt' : 'Inte riktigt'}</span></div>
    <p>${EXPLAIN}</p>${source('Trafikförordningen 3 kap. 21 §')}</div>`;
const checkScreen = chosen => `<div class="phone">
    <div class="layer"><div class="part">${questionPage(chosen)}</div></div>
    ${feedback(chosen === 0)}
    <div class="round">${icon('x', 24, 'var(--text)')}</div>${checkBar(2, 4)}
    <div class="gb"></div>${footer({ labels: [['Nästa fråga', 1]] })}${statusBar}</div>`;

// The end of the check (SWR-APP-177): the moment's new state, what the learner missed with the right answer
// and its source, then Läs igen, Gör om kontrollen and the practice of the moment (SWR-APP-176).
const endPage = () => `<div class="endtitle">${stateMark('partly', 30)}<span>Delvis förstått</span></div>
    <div class="psub">3 av 4 rätt i Väjningsplikt och högerregeln. Läs om det du missade, och gör sedan om kontrollen.</div>
    <div class="hcard pad missed">
      <div class="hl" style="color:${BK.ink}">Det du missade</div>
      <div class="mq">Får du köra in i en korsning när du kan bli stående i den?</div>
      <div class="ma"><b>Rätt svar:</b> Nej, inte om du då står i vägen för dem som kör på tvären.</div>
      ${source('Trafikförordningen 3 kap. 20 §')}</div>
    ${prow({ name: 'Gör om kontrollen', line: '4 frågor · ca 2 min' })}
    ${prow({ name: 'Öva på provfrågorna', line: 'Frågor som på provet, om momentet' })}`;

// ---------------------------------------------------------------- C34 what a state means (proposed)

// A tap on a moment's symbol opens a dialog in the middle of the screen (D-159, proposed by the PO on
// 2026-12-21), in place of the symbols explained at the end of Boken. Its head takes the colour of the
// state, with the symbol and the word, and keeps one height in every state. Under it stand the moment, what
// the latest check showed and what the state means, and what the learner should practise: the questions
// missed in the latest check, without their answers, so that the lesson gives them. The button leads on,
// to the lesson, and the link to the check. A tap outside, the cross or back closes it.
const STATE_DIALOG = {
  understood: { title: 'Förstått', head: '#e2f3e7' },
  partly: { title: 'Delvis förstått', head: '#fcebd8' },
  not: { title: 'Inte förstått', head: '#fbe3e0' },
  none: { title: 'Inte gjort', head: '#eeebe5' },
};
const stateDialog = ({ state, moment, result, meaning, practise = [], button, link }) => {
  const look = STATE_DIALOG[state], ink = MSTATE[state].ink;
  return `<div class="scrim"></div><div class="sdialog">
    <div class="shead" style="background:${look.head}">${stateMark(state, 36)}
      <div class="stitle" style="color:${ink}">${look.title}</div>
      <span class="sclose">${icon('x', 22, 'var(--text)', 2.2)}</span></div>
    <div class="sbody"><div class="smoment">${moment}</div><div class="smeaning"><b>${result}</b> ${meaning}</div>
      ${practise.length ? `<div class="hl spl" style="color:${ink}">Det här behöver du öva på</div>
      <ol class="spractise">${practise.map(q => `<li>${q}</li>`).join('')}</ol>` : ''}</div>
    <div class="sfoot"><div class="btn"><span>${button}</span></div><div class="quiet"><div class="centre">${link}</div></div></div>
  </div>`;
};
// A screen with the dialog over it: the scrim covers the page, its footer and the bar, and the status bar
// stays on top, as Android draws it.
const withDialog = (screen, dialog) => screen.replace(/<\/div>\s*$/, `${dialog}${statusBar}</div>`);
const DIALOGS = {
  understood: stateDialog({ state: 'understood', moment: 'Grundregler och polisens anvisningar', result: '4 av 4 rätt på senaste kontrollen.',
    meaning: 'Du har förstått momentet. Gör gärna om kontrollen inför provet, så sitter det kvar.', button: 'Klar', link: 'Gör om kontrollen' }),
  partly: stateDialog({ state: 'partly', moment: 'Körfält och körfältsbyte', result: '3 av 4 rätt på senaste kontrollen.',
    meaning: 'Du kan det mesta. Läs om det du missade, och gör sedan om kontrollen.',
    practise: ['Vem ska lämna företräde när du byter körfält?'], button: 'Läs lektionen', link: 'Gör om kontrollen' }),
  not: stateDialog({ state: 'not', moment: 'Placering och avstånd', result: '1 av 4 rätt på senaste kontrollen.',
    meaning: 'Läs lektionen igen med de här frågorna i tankarna, och gör sedan om kontrollen.',
    practise: ['Var på vägen ska du köra när inget annat gäller?', 'Hur långt avstånd ska du hålla till bilen framför dig?', 'Var ska du placera bilen inför en vänstersväng?'],
    button: 'Läs lektionen', link: 'Gör om kontrollen' }),
  none: stateDialog({ state: 'none', moment: 'Väjningsplikt och högerregeln', result: 'Du har inte gjort kontrollen än.',
    meaning: 'Läs lektionen och gör sedan kontrollen, så ser du vad du har förstått och vad du behöver öva på.', button: 'Läs lektionen', link: 'Gör kontrollen' }),
};

// The paragraphs of the lesson Kontrollamporna i bilen (WP-129), each with its sources as the app shows them
// today (`full`) and as proposed (`short`): the short name of each law, and its sections.
const CONTROLS_LESSON = [["En tänd kontrollampa visar att något i bilen är påslaget eller avslaget, att något fungerar eller inte, att något är i rätt eller fel läge, eller att ett fel har uppstått.", ["Föreskrifter nr 121 från Förenta nationernas ekonomiska kommission för Europa (Unece) punkt 2.5"], [["Unece 121", ["punkt 2.5"]]]], ["En kontrollampa ska bara lysa när den visar ett fel eller ett läge som den övervakar, eller vid en kontroll av att lampan fungerar.", ["Föreskrifter nr 121 från Förenta nationernas ekonomiska kommission för Europa (Unece) punkt 5.3.5"], [["Unece 121", ["punkt 5.3.5"]]]], ["Internationella föreskrifter om bilars reglage och kontrollampor bestämmer vilken färg många kontrollampor ska ha.", ["Föreskrifter nr 121 från Förenta nationernas ekonomiska kommission för Europa (Unece) punkt 5.4"], [["Unece 121", ["punkt 5.4"]]]], ["Kontrollampan för helljuset är blå.", ["Föreskrifter nr 121 från Förenta nationernas ekonomiska kommission för Europa (Unece) tabellen över manöverorgan, kontrollampor och visare", "Föreskrifter nr 121 från Förenta nationernas ekonomiska kommission för Europa (Unece) punkt 5.4"], [["Unece 121", ["tabellen", "punkt 5.4"]]]], ["Kontrollampan för körriktningsvisarna är grön.", ["Föreskrifter nr 121 från Förenta nationernas ekonomiska kommission för Europa (Unece) tabellen över manöverorgan, kontrollampor och visare", "Föreskrifter nr 121 från Förenta nationernas ekonomiska kommission för Europa (Unece) punkt 5.4"], [["Unece 121", ["tabellen", "punkt 5.4"]]]], ["Kontrollampan för säkerhetsbältet är röd.", ["Föreskrifter nr 121 från Förenta nationernas ekonomiska kommission för Europa (Unece) tabellen över manöverorgan, kontrollampor och visare", "Föreskrifter nr 121 från Förenta nationernas ekonomiska kommission för Europa (Unece) punkt 5.4"], [["Unece 121", ["tabellen", "punkt 5.4"]]]], ["Kontrollamporna för fel i ABS-systemet, för fel i motorn och för det bakre dimljuset är gula.", ["Föreskrifter nr 121 från Förenta nationernas ekonomiska kommission för Europa (Unece) tabellen över manöverorgan, kontrollampor och visare", "Föreskrifter nr 121 från Förenta nationernas ekonomiska kommission för Europa (Unece) punkt 5.4"], [["Unece 121", ["tabellen", "punkt 5.4"]]]], ["Kontrollampan som visar en avstängd krockkudde för passageraren är gul.", ["Föreskrifter nr 121 från Förenta nationernas ekonomiska kommission för Europa (Unece) tabellen över manöverorgan, kontrollampor och visare", "Föreskrifter nr 121 från Förenta nationernas ekonomiska kommission för Europa (Unece) punkt 5.4"], [["Unece 121", ["tabellen", "punkt 5.4"]]]], ["Kontrollamporna för oljetrycket, motorns kylvätsketemperatur och batteriets laddning är som regel röda.", ["Föreskrifter nr 121 från Förenta nationernas ekonomiska kommission för Europa (Unece) tabellen över manöverorgan, kontrollampor och visare", "Föreskrifter nr 121 från Förenta nationernas ekonomiska kommission för Europa (Unece) punkt 5.4"], [["Unece 121", ["tabellen", "punkt 5.4"]]]], ["Kontrollampan för bränslenivån är som regel gul.", ["Föreskrifter nr 121 från Förenta nationernas ekonomiska kommission för Europa (Unece) tabellen över manöverorgan, kontrollampor och visare", "Föreskrifter nr 121 från Förenta nationernas ekonomiska kommission för Europa (Unece) punkt 5.4"], [["Unece 121", ["tabellen", "punkt 5.4"]]]], ["Dessa fyra lampor får också lysa i andra färger för att ge olika meddelanden, enligt en internationell standard för färgerna.", ["Föreskrifter nr 121 från Förenta nationernas ekonomiska kommission för Europa (Unece) tabellen över manöverorgan, kontrollampor och visare", "Föreskrifter nr 121 från Förenta nationernas ekonomiska kommission för Europa (Unece) punkt 5.4"], [["Unece 121", ["tabellen", "punkt 5.4"]]]], ["För kontrollampor som föreskrifterna inte räknar upp får tillverkaren själv välja färg. Färgen ska följa den internationella standarden och får inte störa eller skymma märkningen av de kontrollampor, reglage och visare som föreskrifterna räknar upp.", ["Föreskrifter nr 121 från Förenta nationernas ekonomiska kommission för Europa (Unece) punkt 5.4"], [["Unece 121", ["punkt 5.4"]]]]];

// ---------------------------------------------------------------- S40 reading a lesson (proposed, D-160)

// The PO found the lessons dense on the phone on 2026-12-21: with the real lessons, a short paragraph could
// carry two source tags longer than itself. Proposed: under each paragraph a quiet line of its sources, with
// the short name of each law and its sections as the links, and more room between the paragraphs. Gör
// kontrollen opens when the learner has scrolled to the end. Until then the button fills in Boken's colour
// as they read, and the line under it says why it waits. The line under the tag goes, as the button shows
// the same.
const sourceLine = groups => `<div class="srcline">${icon('scale', 14, BK.ink, 2)}<span>${groups
  .map(([name, sections]) => `${name} ${sections.map(section => `<b>${section}</b>`).join('<i> · </i>')}`).join('<i> · </i>')}</span></div>`;
const controlsPage = proposed => `<div class="llabel" style="color:${BK.ink}">Kapitel 1 · Fordonskännedom och manövrering</div>
    <div class="ltitle">Kontrollamporna i bilen</div>
    ${CONTROLS_LESSON.map(([text, full, short]) => proposed
      ? `<p class="ltext airy">${text}</p>${sourceLine(short)}`
      : `<p class="ltext">${text}</p>${full.map(t => source(t).replace('class="source"', 'class="source grow"')).join(' ')}`).join('')}`;
// The button waits while the lesson has more to read: a track in a warm grey, filled in Boken's colour as far
// as the learner has read, with the label in Boken's ink at 4.5 to 1 or more on both. At the end it turns
// the app's blue, and the line under it gives the length of the check.
const readFoot = share => share < 1
  ? `<div class="foot" style="top:${FOOT}px"><div class="btn readwait"><i style="width:${n(share * 100)}%"></i><span>Gör kontrollen</span></div>
      <div class="quiet"><div class="centre waithint">${icon('chevron-down', 18, 'var(--muted)', 2.2)}<span>Läs till slutet, så öppnas kontrollen</span></div></div></div>`
  : footer({ labels: [['Gör kontrollen', 1]], quiet: [['centre', 1, 0, '<span class="today">4 frågor · ca 2 min</span>']] });
const CONTROLS_END_SCROLL = 1040;

// ---------------------------------------------------------------- the screens

const BOOK = {
  home: () => homeScreen(ELIN),
  homeEnd: () => homeScreen(ELIN, HOME_END),
  book: () => bookScreen({ body: bookPage(), button: 'Läs lektionen' }),
  rules: () => bookScreen({ body: bookPageRules(), button: 'Läs lektionen', scroll: BOOK_RULES_SCROLL }),
  free: () => bookScreen({ body: bookPageFree(), button: 'Börja läsa' }),
  // Teorikunskap with Övning's card on top (D-183): before the first check, a week in, and every moment understood.
  cardFree: () => bookScreen({ body: bookPageFree(TK_TITLE), button: 'Börja läsa', tag: TK }),
  card: () => bookScreen({ body: bookPage(TK_TITLE), button: 'Läs lektionen', tag: TK }),
  cardDone: () => bookScreen({ body: bookPageDone(), button: 'Läs lektionen', tag: TK }),
  lesson: () => bookScreen({ body: lessonPage(), button: 'Gör kontrollen', quiet: [['centre', 1, 0, '<span class="today">4 frågor · ca 2 min</span>']],
    extra: listen() + readLine(0.32) }),
  right: () => checkScreen(0),
  wrong: () => checkScreen(1),
  end: () => bookScreen({ body: endPage(), button: 'Läs igen' }),
  state: state => withDialog(BOOK.rules(), DIALOGS[state]),
  controlsToday: () => bookScreen({ body: controlsPage(false), button: 'Gör kontrollen', extra: readLine(0.12),
    quiet: [['centre', 1, 0, '<span class="today">4 frågor · ca 2 min</span>']] }),
  controlsReading: () => bookScreen({ body: controlsPage(true), foot: readFoot(0.35) }),
  controlsEnd: () => bookScreen({ body: controlsPage(true), scroll: CONTROLS_END_SCROLL, foot: readFoot(1) }),
};
