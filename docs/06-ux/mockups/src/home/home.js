// Draws Home (S01), a proposal for WP-060, after the PO asked on 2026-12-20 for a Home that is
// more structured and has more colour, without the wave at the top, that shows the app's functions and is
// made for each learner. Home starts under the status bar. The wave's sky blue and its contour lines live on
// in the card of where the learner stands. Under it, one card for each job, each named by a blue tag: the
// plan, the situation of the day (D-146, SYS-192), whole exams, road signs, a driving lesson and every
// moment. Each test area keeps its own soft colour wherever it shows, blue is the learner's own, and green
// is progress. Sizes are dp on an iPhone 15 (393 × 852), and the texts are the design's Swedish texts. The
// page loads ../ux/icons.js, ../ux/brand.js, ../sign-in/signin.js, ../welcome/packages.js and
// ../new-learner/learner.js first, and uses their pieces: the footer, the status bar, the learner's card,
// the contour lines and the colours of the packages.

const avatarOf = id => AVATARS.find(a => a.id === id);
// Three new learners, who differ in what they knew before they came. Amina is the learner of S31's
// screenshots, so that her Home follows the end of S31 as it is built.
const LEARNERS = {
  noah: { name: 'Noah', photo: avatarOf('short'), exam: '' },
  elin: { name: 'Elin', photo: avatarOf('bun'), exam: 'Prov 5 februari' },
  amina: { name: 'Amina', photo: avatarOf('scarf'), exam: 'Prov 30 december' },
};
const cardOf = who => ({ name: who.name, photo: who.photo, licence: true, exam: who.exam, vehicle: true });

// Each test area has its own soft colour, and keeps it wherever it shows: the plan's card when its moment
// is in the area, and the area's card among the moments. `ink` writes the area's name on its tint at 4.5 to 1
// or more. A whole exam, which mixes the areas, has teal.
const AREA = {
  vehicle: { tint: '#e6f0fb', ink: '#2a5482', dot: '#7fa9d8', name: 'Fordonskännedom och manövrering' },
  environment: { tint: '#e5f2e8', ink: '#2d6440', dot: '#86bf98', name: 'Miljö' },
  safety: { tint: '#fcece2', ink: '#8a4a1e', dot: '#e9a476', name: 'Trafiksäkerhet' },
  rules: { tint: '#f7eddb', ink: '#6f5218', dot: '#d6b06a', name: 'Trafikregler' },
  personal: { tint: '#eeeaf8', ink: '#54468a', dot: '#ad9ddb', name: 'Personliga förutsättningar' },
  exam: { tint: '#e1f1ef', ink: '#1f6660', dot: '#7cc0b8', name: 'Hela prov' },
};

// The moments of car B: the parts of the five test areas, named as a driver names them. The names are a
// proposal, and they wait for the PO's word (D-119).
const MOMENTS = [
  ['vehicle', ['Bilens reglage', 'Kontroller före körning', 'Däck och bromsar', 'Lampor och ljus', 'Last och släp', 'Manövrering']],
  ['environment', ['Sparsam körning', 'Bränsle och utsläpp', 'Tomgång och miljözoner']],
  ['safety', ['Hastighet', 'Avstånd', 'Mörker', 'Halka', 'Vilt', 'Se risker i tid', 'Olyckor och första hjälpen']],
  ['rules', ['Vägmärken', 'Väjningsplikt', 'Korsningar', 'Rondeller', 'Signaler', 'Omkörning', 'Motorväg', 'Stanna och parkera', 'Gående och cyklister', 'Järnväg och spårvagn']],
  ['personal', ['Alkohol och droger', 'Mediciner', 'Trötthet', 'Stress och känslor', 'Mobilen och annat som stör']],
];
const MOMENT_COUNT = MOMENTS.reduce((sum, [, list]) => sum + list.length, 0);
const DRIVES = ['Manövrering', 'Stad', 'Landsväg', 'Motorväg', 'Mörker', 'Halkbanan'];

const tagPill = text => `<span class="tagpill">${text}</span>`;
const settingsButton = '<div class="round gear">' + icon('settings', 22, 'var(--text)') + '</div>';

// ---------------------------------------------------------------- the drawings

// The ring round the learner's card, as S31's ring, at `size`: it fills in the green of the check towards
// kortklar, and is full when the chance to pass reaches 9 in 10.
function ring(card, size, done = 0) {
  const c = size / 2, r = c - RING_LINE / 2 - 1, disc = r - RING_LINE / 2 - 3, len = 2 * Math.PI * r;
  const scale = (disc - 1) / CARD_REACH, w = CARD_MIDDLE[2] * scale, h = CARD_MIDDLE[3] * scale;
  return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" style="display:block" aria-hidden="true">
    <circle cx="${c}" cy="${c}" r="${n(disc)}" fill="#ffffff"/>
    <circle cx="${c}" cy="${c}" r="${n(r)}" fill="none" stroke="#c9dbf0" stroke-width="${RING_LINE}"/>
    ${done > 0 ? `<circle cx="${c}" cy="${c}" r="${n(r)}" fill="none" stroke="#16a34a" stroke-width="${RING_LINE}" stroke-linecap="round"
      stroke-dasharray="${n(len)}" stroke-dashoffset="${n(len * (1 - done))}" transform="rotate(-90 ${c} ${c})"/>` : ''}
    <svg x="${n(c - w / 2)}" y="${n(c - h / 2)}" width="${n(w)}" height="${n(h)}" viewBox="${CARD_MIDDLE.join(' ')}">${cardShapes(card)}</svg>
  </svg>`;
}

// The wave's contour lines, in the end side of the card of where the learner stands. They fade out
// before the text, so that no text stands on them.
let topoIds = 0;
const topo = (w, h) => {
  const id = `tp${topoIds++}`;
  return `<svg class="topo" width="${w}" height="${h}" viewBox="150 40 ${w * 1.05} ${h * 1.05}" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">
    <defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".45" stop-color="#fff" stop-opacity="1"/></linearGradient>
      <mask id="${id}m"><rect x="150" y="40" width="${w * 1.05}" height="${h * 1.05}" fill="url(#${id})"/></mask></defs>
    <path d="${TOPO}" fill="none" stroke="#cbdcf1" stroke-width="1.3" mask="url(#${id}m)"/></svg>`;
};

// A car seen from above, drawn round its middle with its front pointing down, as car B of the packages:
// placed at (x, y), turned by `angle` degrees and scaled by `s`. `c` holds its light, middle and dark
// colour and the ink of its lines.
let carIds = 0;
const SKY = ['#b8d2ef', '#8db3de', '#668ebf', '#4c75a7'];
const SAND = ['#f6dea4', '#e9c172', '#cc9e4a', '#a37a2f'];
const car = (x, y, angle, s, c = SKY) => {
  const id = `car${carIds++}`;
  const body = 'M-6.8 -14 C-7.6 -13.6 -8 -12.6 -8 -11.4 L-8 10.6 C-8 12.8 -7 14.4 -5 14.8 C-2 15.3 2 15.3 5 14.8 C7 14.4 8 12.8 8 10.6 L8 -11.4 C8 -12.6 7.6 -13.6 6.8 -14 C4.6 -14.9 -4.6 -14.9 -6.8 -14 Z';
  const wheel = (wx, wy) => `<rect x="${wx - 1.2}" y="${wy - 2.8}" width="2.4" height="5.6" rx="1" fill="${PK.tyre}"/>`;
  return `<g transform="translate(${n(x)} ${n(y)}) rotate(${angle}) scale(${s})">
    <defs>
      <linearGradient id="${id}b" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${c[0]}"/><stop offset=".55" stop-color="${c[1]}"/><stop offset="1" stop-color="${c[2]}"/></linearGradient>
      <linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${PK.glassA}"/><stop offset="1" stop-color="${PK.glassB}"/></linearGradient>
      <radialGradient id="${id}s"><stop offset="0" stop-color="#1e2a3b" stop-opacity=".24"/><stop offset=".7" stop-color="#1e2a3b" stop-opacity=".07"/><stop offset="1" stop-color="#1e2a3b" stop-opacity="0"/></radialGradient>
    </defs>
    <ellipse cx="0.8" cy="1.4" rx="10" ry="17" fill="url(#${id}s)"/>
    ${wheel(-7.7, -9.6)}${wheel(7.7, -9.6)}${wheel(-7.7, 8.6)}${wheel(7.7, 8.6)}
    <path d="${body}" fill="url(#${id}b)" stroke="${c[3]}" stroke-width=".35"/>
    <path d="M-5.6 5.4 C-2 6 2 6 5.6 5.4 L4.8 1.6 C2 1.1 -2 1.1 -4.8 1.6 Z" fill="url(#${id}g)"/>
    <rect x="-5" y="-7.8" width="10" height="9.6" rx="2.2" fill="${c[0]}" stroke="${c[3]}" stroke-opacity=".5" stroke-width=".2"/>
    <path d="M-4.8 -7.8 L-5.2 -11 C-2 -11.6 2 -11.6 5.2 -11 L4.8 -7.8 Z" fill="url(#${id}g)"/>
    <ellipse cx="-4.6" cy="14" rx="1.7" ry=".75" fill="${PK.lamp}" stroke="${c[3]}" stroke-width=".15"/><ellipse cx="4.6" cy="14" rx="1.7" ry=".75" fill="${PK.lamp}" stroke="${c[3]}" stroke-width=".15"/>
    <ellipse cx="-5" cy="-14.1" rx="1.4" ry=".55" fill="${PK.red}"/><ellipse cx="5" cy="-14.1" rx="1.4" ry=".55" fill="${PK.red}"/>
  </g>`;
};

// The road of the plan along the foot of its card: the stretch driven in the green of progress, the
// learner's car where the learner is, and the rest still to drive, out to kortklar at the end.
const ROAD_W = 321;
const planRoad = share => {
  const x0 = 12, x1 = ROAD_W - 12, carX = lerp(x0 + 10, x1 - 10, share);
  return `<svg class="road" width="${ROAD_W}" height="22" viewBox="0 0 ${ROAD_W} 22" aria-hidden="true">
    <rect x="0" y="4" width="${ROAD_W}" height="14" rx="7" fill="rgba(30,42,59,.08)"/>
    <path d="M${n(carX + 12)} 11H${x1}" stroke="#ffffff" stroke-width="1.6" stroke-dasharray="5 5" stroke-linecap="round"/>
    ${share > 0 ? `<path d="M${x0} 11H${n(carX)}" stroke="#16a34a" stroke-width="4" stroke-linecap="round"/>` : ''}
    <circle cx="${x1}" cy="11" r="4" fill="#ffffff"/>
    ${car(carX, 11, -90, 0.62)}</svg>`;
};

// The window on the situation of the day: the scene as the simulator draws it, seen from above, in the
// colours of the packages. The cars stand where the situation asks the question.
const SCENE_W = 156, SCENE_H = 164;
const crossroads = () => `<svg class="scene" width="${SCENE_W}" height="${SCENE_H}" viewBox="0 0 ${SCENE_W} ${SCENE_H}" aria-hidden="true">
    <rect width="${SCENE_W}" height="${SCENE_H}" fill="#dfecdb"/>
    <rect x="58" y="0" width="44" height="${SCENE_H}" fill="#dde4ed"/><rect x="0" y="58" width="${SCENE_W}" height="44" fill="#dde4ed"/>
    <path d="M80 0V52M80 108V${SCENE_H}M0 80H52M108 80H${SCENE_W}" stroke="#ffffff" stroke-width="1.8" stroke-dasharray="7 6"/>
    ${car(91, 132, 180, 1.05)}${car(130, 69, 90, 1.05, SAND)}</svg>`;
const crossing = () => `<svg class="scene" width="${SCENE_W}" height="${SCENE_H}" viewBox="0 0 ${SCENE_W} ${SCENE_H}" aria-hidden="true">
    <rect width="${SCENE_W}" height="${SCENE_H}" fill="#dfecdb"/>
    <rect x="50" y="0" width="60" height="${SCENE_H}" fill="#dde4ed"/>
    <path d="M80 0V33M80 73V${SCENE_H}" stroke="#ffffff" stroke-width="1.8" stroke-dasharray="7 6"/>
    ${[0, 1, 2, 3, 4, 5, 6].map(i => `<rect x="${53.5 + i * 8}" y="40" width="5" height="26" rx="1" fill="#ffffff"/>`).join('')}
    <circle cx="121" cy="48" r="4.6" fill="#e9a476"/><rect x="117" y="53.2" width="8" height="10" rx="3.8" fill="#cc7e4c"/>
    ${car(95, 130, 180, 1.05)}</svg>`;

// Two signs for the tile of road signs, in the colours of Swedish signs: väjningsplikt and 50.
const signs = () => `<svg width="56" height="34" viewBox="0 0 66 40" aria-hidden="true">
    <path d="M3 5.5Q3 3 5.6 3H36.4Q39 3 37.6 5.3L22.6 34Q21 36.5 19.4 34L4.4 5.3Q3 3 3 5.5Z" fill="#d9443f"/>
    <path d="M10.4 8H31.6L21 28.4Z" fill="#f7d04a"/>
    <circle cx="48" cy="22" r="16" fill="#d9443f"/><circle cx="48" cy="22" r="11.6" fill="#f7d04a"/>
    <text x="48" y="26.6" text-anchor="middle" font-family="Readex" font-weight="600" font-size="12.5" fill="#1e2a3b">50</text></svg>`;

// ---------------------------------------------------------------- the cards

const scoreCard = ({ who, ring: done, label, big = '', main = '', small = '' }) => `<div class="hcard score">${topo(230, 124)}
    <div class="say"><div class="slabel">${label}</div>${big ? `<div class="big">${big}</div>` : ''}${main ? `<div class="main">${main}</div>` : ''}${small ? `<div class="small">${small}</div>` : ''}</div>
    <div class="ringbox">${ring(cardOf(who), 92, done)}</div></div>`;

const planCard = ({ area, title, meta, why, share, done, goal }) => `<div class="hcard plancard pad" style="background:${AREA[area].tint}">
    ${tagPill('Din plan')}
    <div class="t">${title}</div><div class="meta">${meta}</div><div class="why">${why}</div>
    ${planRoad(share)}
    <div class="ends"><span>${done}</span><span>${goal}</span></div></div>`;

const situationTile = ({ title, meta, scene }) => `<div class="hcard white sittile">
    <div class="say">${tagPill('Dagens situation')}<div class="t">${title}</div><div class="meta">${meta}</div></div>
    ${scene()}<div class="play">${icon('play', 16, 'var(--accent)', 2.4)}</div></div>`;

const examTile = ({ big, meta }) => `<div class="hcard pad" style="background:${AREA.exam.tint}">${tagPill('Hela prov')}
    <div class="big">${big}</div><div class="meta">${meta}</div></div>`;
const signsTile = () => `<div class="hcard white pad">${tagPill('Vägmärken')}<div class="signart">${signs()}</div>
    <div class="meta">Alla skyltar och vad de betyder</div></div>`;

const lessonCard = () => `<div class="hcard white pad lesson">${tagPill('Inför körlektionen')}
    <div class="line2">Ska du köra snart? Välj vad ni ska öva på, så tar vi det som gäller där.</div>
    <div class="lchips">${DRIVES.map(d => `<span class="lchip">${d}</span>`).join('')}</div></div>`;

// Every moment, by area. `ready` holds the moments that are ready.
const everyMoment = (ready = []) => `<div class="sec to-book">${tagPill('Alla moment')}</div>
    <p class="lead">${MOMENT_COUNT} moment i fem områden. Välj vilket du vill, så väntar planen där du var.</p>
    ${MOMENTS.map(([area, list]) => {
      const done = list.filter(m => ready.includes(m)).length;
      return `<div class="hcard areacard pad" style="background:${AREA[area].tint}">
        <div class="head"><b style="color:${AREA[area].ink}">${AREA[area].name}</b><span>${done} av ${list.length}</span></div>
        <div class="bar"><i style="width:${n(done / list.length * 100)}%"></i></div>
        <div class="mcells">${list.map(m => `<span class="mcell${ready.includes(m) ? ' ready' : ''}">${m}</span>`).join('')}</div></div>`;
    }).join('')}`;

const homePage = L => `<div class="home">
    ${settingsButton}
    <div class="hello">Hej ${L.who.name}</div><div class="hello-sub">${L.sub}</div>
    ${scoreCard({ who: L.who, ...L.score })}
    ${planCard(L.plan)}
    ${situationTile(L.situation)}
    <div class="duo">${examTile(L.exam)}${signsTile()}</div>
    ${lessonCard()}
    ${everyMoment(L.ready)}
  </div>`;

// ---------------------------------------------------------------- the three learners

const NOAH = {
  who: LEARNERS.noah, sub: 'Inget prov bokat än', ready: [],
  score: { ring: 0, label: 'Här står du', main: 'Din första bild kommer efter 20&nbsp;frågor.' },
  plan: { area: 'rules', title: 'Vägmärken', meta: 'Trafikregler · 10 frågor · ca 8 min', share: 0,
    why: 'Vi börjar med skyltarna. De finns i hela provet och på varje gata du kör.',
    done: `<span><b>0</b> av ${MOMENT_COUNT} moment</span>`, goal: 'Vi säger till när du ska boka' },
  situation: { title: 'Vem kör först?', meta: 'Högerregeln · 1 min', scene: crossroads },
  exam: { big: '70 frågor', meta: '50 minuter, när du är redo' },
  today: 'Idag 0 av 15 min',
};
const ELIN_READY = ['Bilens reglage', 'Kontroller före körning', 'Lampor och ljus', 'Sparsam körning', 'Bränsle och utsläpp', 'Hastighet', 'Avstånd', 'Vägmärken', 'Alkohol och droger'];
const ELIN = {
  who: LEARNERS.elin, sub: '47 dagar till provet', ready: ELIN_READY,
  score: { ring: 0.72, label: 'Om provet vore idag', big: '47 av 65', small: 'Gränsen är 52' },
  plan: { area: 'rules', title: 'Väjningsplikt', meta: 'Trafikregler · 12 frågor · ca 10 min', share: ELIN_READY.length / MOMENT_COUNT,
    why: 'Rätt på en fråga om högerregeln, fel på två andra. Du kan svaret, inte regeln än.',
    done: `<span><b>${ELIN_READY.length}</b> av ${MOMENT_COUNT} moment</span>`, goal: 'Kortklar runt <b>20 januari</b>' },
  situation: { title: 'Vem kör först?', meta: 'Högerregeln · 1 min', scene: crossroads },
  exam: { big: '70 frågor', meta: '50 minuter, från 8&nbsp;januari' },
  today: 'Idag 0 av 15 min',
};
const AMINA_LEFT = ['Mörker', 'Halka', 'Last och släp', 'Järnväg och spårvagn', 'Mediciner'];
const AMINA_READY = MOMENTS.flatMap(([, list]) => list).filter(m => !AMINA_LEFT.includes(m));
const AMINA = {
  who: LEARNERS.amina, sub: '10 dagar till provet', ready: AMINA_READY,
  score: { ring: 0.92, label: 'Om provet vore idag', big: '7 av 10', small: 'gånger skulle du klara det' },
  plan: { area: 'exam', title: 'Det du missade i provet', meta: 'Från dagens prov · 10 frågor · ca 8 min', share: AMINA_READY.length / MOMENT_COUNT,
    why: 'Flest i Fordonskännedom. Vi tar dem nu, medan provet är färskt.',
    done: `<span><b>${AMINA_READY.length}</b> av ${MOMENT_COUNT} moment</span>`, goal: 'Kortklar runt <b>27 december</b>' },
  situation: { title: 'Hinner du stanna?', meta: 'Mörker · 1 min', scene: crossing },
  exam: { big: '2 av 5', meta: 'Nästa prov imorgon, på 50 minuter' },
  today: 'Idag 50 av 60 min',
};

// Home's quiet row: Välj själv, which takes the learner down to every moment, and how far today's plan
// has come.
const homeFoot = today => ({ labels: [['Börja', 1]], quiet: [['pair', 1, 0, '<span class="pick">Välj själv</span>', `<span class="wait">${today}</span>`]] });

// A phone with Home: no wave, the page under the status bar, and the foot over the page, which fades out
// above the button. `long` draws the whole page in one picture; the sheet's fitLong() gives it its height.
const homeScreen = (L, { long = false } = {}) => `<div class="phone${long ? ' long' : ''}">
    <div class="layer">${homePage(L)}</div>
    <div class="footfade"></div><div class="gb"></div>${footer(homeFoot(L.today))}${statusBar}</div>`;

const HOME2 = {
  noah: () => homeScreen(NOAH),
  elin: () => homeScreen(ELIN),
  amina: () => homeScreen(AMINA),
  elinLong: () => homeScreen(ELIN, { long: true }),
};

// A moment's name that does not fit in half a row takes the whole row, once the page is laid out. When an
// area is left with an odd number of half rows, the last of them goes to the end of the area, so that the
// grid has no hole except beside the last moment, as a grid of two ends.
function widenCells(root = document) {
  root.querySelectorAll('.mcells').forEach(grid => {
    const cells = [...grid.querySelectorAll('.mcell')];
    cells.forEach(cell => cell.classList.remove('wide'));
    const wide = cells.filter(cell => cell.scrollWidth > cell.clientWidth + 0.5);
    wide.forEach(cell => cell.classList.add('wide'));
    const halves = cells.filter(cell => !wide.includes(cell));
    if (halves.length % 2 && wide.length) grid.appendChild(halves[halves.length - 1]);
  });
}
