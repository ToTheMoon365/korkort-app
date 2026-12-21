// Draws Boken, the part of the app that holds Kortklar's own digital book (D-152, D-154), a proposal for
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

// The pictures of a lesson are drawn as the simulator draws its scenes (D-146, D-152): the road from above,
// the learner's car in Boken's colours, the other road users grey, and the order in which they go as
// numbers on Boken's ink. Each is animated in the app; the sheets show its key frame.
const BOOK_CAR = ['#e6f0c8', '#c6dc8c', '#9dbb55', '#46591a'];
const order = (x, y, k) => `<circle cx="${n(x)}" cy="${n(y)}" r="9" fill="${BK.ink}" stroke="#ffffff" stroke-width="1.6"/>
  <text x="${n(x)}" y="${n(y + 3.9)}" text-anchor="middle" font-family="Readex" font-weight="600" font-size="11" fill="#ffffff">${k}</text>`;
const arrow = (d, end) => `<path d="${d}" fill="none" stroke="${BK.ink}" stroke-width="2" stroke-dasharray="5 4" stroke-linecap="round"/>
  <path d="${end}" fill="${BK.ink}"/>`;
let sceneIds = 0;
const SCENE = {
  // Högerregeln: two cars meet in a crossroads without signs, and the one from the right goes first.
  crossroads: (w, h, { numbers = true, police = false } = {}) => {
    const cx = w / 2 + 30, cy = h / 2 + 4, half = 22;
    return `<rect width="${w}" height="${h}" fill="#e2eedc"/>
      ${[[26, 22, 13], [52, 14, 9], [w - 40, h - 20, 12], [w - 18, h - 34, 8], [30, h - 18, 10], [w - 30, 18, 9]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#cbe2c6"/>`).join('')}
      <rect x="${cx - half}" y="0" width="${2 * half}" height="${h}" fill="#dde4ed"/><rect x="0" y="${cy - half}" width="${w}" height="${2 * half}" fill="#dde4ed"/>
      <path d="M${cx} 0V${cy - half - 6}M${cx} ${cy + half + 6}V${h}M0 ${cy}H${cx - half - 6}M${cx + half + 6} ${cy}H${w}" stroke="#ffffff" stroke-width="1.8" stroke-dasharray="7 6"/>
      ${numbers ? arrow(`M${cx + half + 4} ${cy - 11}H${cx - half - 34}`, `M${cx - half - 40} ${cy - 11}l8 -5v10z`) : ''}
      ${car(cx + 11, cy + half + 30, 180, 1.02, BOOK_CAR)}${car(cx + half + 34, cy - 11, 90, 1.02, GREY_CAR)}
      ${police ? `<g transform="translate(${cx - 9} ${cy - 2})"><ellipse cx="0" cy="13" rx="7" ry="2" fill="#1e2a3b" opacity=".18"/>
        <path d="M-9 -1L9 -1" stroke="#26476e" stroke-width="3" stroke-linecap="round"/><rect x="-4.4" y="-4" width="8.8" height="15" rx="3.6" fill="#f2d33f"/>
        <circle cx="0" cy="-8" r="3.6" fill="#26476e"/></g>` : ''}
      ${numbers ? order(cx + half + 34, cy - 31, 1) + order(cx + 33, cy + half + 30, 2) : ''}`;
  },
  // Ut från en parkering: the learner's car waits at the exit while a car from the left passes.
  parking: (w, h) => {
    const top = 14, bottom = 58, mid = (top + bottom) / 2;
    return `<rect width="${w}" height="${h}" fill="#e2eedc"/>
      ${[[w - 30, h - 16, 11], [w - 58, h - 10, 7], [22, 8, 8]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#cbe2c6"/>`).join('')}
      <rect x="0" y="${top}" width="${w}" height="${bottom - top}" fill="#dde4ed"/>
      <path d="M0 ${mid}H${w}" stroke="#ffffff" stroke-width="1.8" stroke-dasharray="7 6"/>
      <rect x="18" y="${bottom + 8}" width="200" height="${h - bottom - 8}" rx="6" fill="#e8ebf0"/>
      ${[0, 1, 2, 3, 4].map(i => `<path d="M${30 + i * 34} ${h}V${h - 22}" stroke="#ffffff" stroke-width="1.6"/>`).join('')}
      <rect x="150" y="${bottom}" width="40" height="10" fill="#e8ebf0"/>
      ${car(170, bottom + 26, 180, 0.95, BOOK_CAR)}${car(64, bottom - 11, -90, 0.95, GREY_CAR)}
      ${arrow(`M84 ${bottom - 11}H${w - 40}`, `M${w - 34} ${bottom - 11}l-8 -5v10z`)}
      ${order(64, bottom - 31, 1)}${order(196, bottom + 26, 2)}`;
  },
};
// A picture at w × h. A small one, such as the picture of the lesson on top of Boken, shows the part
// `box` of the lesson's own picture, drawn at the lesson's size `design`, so that both show one drawing.
const scene = (kind, w, h, opts = {}) => {
  const id = `sc${sceneIds++}`, [dw, dh] = opts.design || [w, h], box = opts.box || [0, 0, dw, dh];
  return `<svg class="scene" width="${w}" height="${h}" viewBox="${box.join(' ')}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs><clipPath id="${id}"><rect width="${dw}" height="${dh}"/></clipPath></defs>
    <g clip-path="url(#${id})">${SCENE[kind](dw, dh, opts)}</g></svg>`;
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

const chapterOf = key => MOMENTS.findIndex(([area]) => area === key);
const understoodIn = (list, states) => list.filter(([id]) => states[id] === 'understood').length;

// A moment's row: its state, its name and the state's word, and Kontroll, which starts its check without
// the lesson (SWR-APP-162). A tap on the row opens the lesson (S40). A locked moment shows the lock, and a
// tap leads to the sign-in.
const momentRow = (id, name, { states = {}, locked = false } = {}) => {
  if (locked) return `<div class="mrow locked">${lockMark()}<div class="txt"><div class="name">${name}</div><div class="state">Med konto</div></div></div>`;
  const state = states[id] || 'none', s = MSTATE[state], now = id === NOW && states === ELIN_STATES;
  return `<div class="mrow${now ? ' now' : ''}"${now ? ` style="background:${BK.tint}"` : ''}>${stateMark(state)}
    <div class="txt"><div class="name">${name}</div><div class="state" style="color:${s.ink}">${s.word}${now ? `<span class="nowword" style="color:${BK.ink}"> · läs härnäst</span>` : ''}</div></div>
    <span class="checklink">Kontroll</span></div>`;
};
// A chapter: a test area, with its number, how many of its moments are understood, and its moments in the
// order of the book. `from` and `to` choose the rows that the drawing needs.
const chapter = (index, { states = {}, free = false, from = 0, to = 99, head = true } = {}) => {
  const [area, list] = MOMENTS[index];
  const rows = list.slice(from, to).map(([id, name]) => momentRow(id, name, { states, locked: free && !FREE.includes(id) })).join('');
  const count = free ? `${list.filter(([id]) => FREE.includes(id)).length} av ${list.length} fria` : `${understoodIn(list, states)} av ${list.length} förstådda`;
  return `<div class="chapter">${head ? `<div class="chead"><div class="clabel" style="color:${BK.ink}">Kapitel ${index + 1} · ${count}</div>
    <div class="cname">${AREA[area].name}</div></div>` : ''}${rows}</div>`;
};
// The lesson to read next, on top: the moment of now, or the lesson the learner last opened.
const bookHero = ({ label, id, meta, picture }) => `<div class="hcard bookhero" style="background:${BK.tint}">
    <div class="say"><div class="hl" style="color:${BK.ink}">${label}</div><div class="t">${momentOf(id).name}</div><div class="meta">${meta}</div></div>
    <div class="bpic">${scene(...picture)}</div></div>`;

const BOOK_TITLE = heading('Teorin bakom svaren', `${MOMENT_COUNT} moment i fem kapitel. Läs eller lyssna, och visa sedan att du förstått.`);
const bookPage = () => `${BOOK_TITLE}
    ${bookHero({ label: 'Läs härnäst', id: NOW, meta: 'Trafikregler · läs på 5 min', picture: ['crossroads', 96, 96, THUMB] })}
    ${chapter(0, { states: ELIN_STATES })}`;
// Further down: the chapter of the rules, whose name stays on top while its moments pass under it.
const bookPageRules = () => `${chapter(3, { states: ELIN_STATES, to: 10, head: false })}`;
const bookPageFree = () => `${BOOK_TITLE}
    ${bookHero({ label: 'Börja här', id: FREE[0], meta: 'Fri att läsa · 5 min', picture: ['crossroads', 96, 96, { ...THUMB, police: true }] })}
    <div class="prow signin"><span class="lockround">${icon('lock', 18, BK.ink, 2.2)}</span><div class="txt"><div class="name">Logga in för alla ${MOMENT_COUNT} moment</div>
      <div class="line">Tre moment är fria att prova</div></div>${chevron('var(--muted)')}</div>
    ${chapter(0, { free: true, states: {}, to: 5 })}`;

// A screen of Boken: the back button, the tag of Boken, the page and its button. `scroll` moves the page
// under the tag, and `sticky` holds the name of the chapter on top while its rows pass under it.
const bookScreen = ({ body, button, quiet = [], scroll = 0, sticky = '', extra = '', top = 92 }) => `<div class="phone">
    <div class="layer"><div class="part" style="top:${top - scroll}px">${body}</div></div>
    ${sticky}<div class="footfade"></div>
    <div class="round">${icon('arrow-left', 24, 'var(--text)')}</div><div class="crumb">${partPill(BK)}</div>${extra}
    <div class="gb"></div>${footer({ labels: [[button, 1]], quiet })}${statusBar}</div>`;
const stickyChapter = index => {
  const [area, list] = MOMENTS[index];
  return `<div class="sticky"><div class="clabel" style="color:${BK.ink}">Kapitel ${index + 1} · ${understoodIn(list, ELIN_STATES)} av ${list.length} förstådda</div>
    <div class="cname small">${AREA[area].name}</div></div>`;
};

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
    <div class="qtext">Du kör ut från en parkering, och en bil kommer från vänster. Vem ska släppa fram den andra?</div>
    <div class="hcard qpic" style="background:${BK.tint}">${scene('parking', 353, 108)}</div>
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

// ---------------------------------------------------------------- the screens

const BOOK = {
  home: () => homeScreen(ELIN),
  book: () => bookScreen({ body: bookPage(), button: 'Läs lektionen' }),
  rules: () => bookScreen({ body: bookPageRules(), button: 'Läs lektionen', top: 104, sticky: stickyChapter(3) }),
  free: () => bookScreen({ body: bookPageFree(), button: 'Börja läsa' }),
  lesson: () => bookScreen({ body: lessonPage(), button: 'Gör kontrollen', quiet: [['centre', 1, 0, '<span class="today">4 frågor · ca 2 min</span>']],
    extra: listen() + readLine(0.32) }),
  right: () => checkScreen(0),
  wrong: () => checkScreen(1),
  end: () => bookScreen({ body: endPage(), button: 'Läs igen' }),
};
