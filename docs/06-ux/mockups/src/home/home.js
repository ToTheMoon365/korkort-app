// Draws Home (S01), a proposal for WP-060: the hub of the app. Home shows the learner's plan first: where
// the learner stands, the moment to practise now and why, and the road of moments to the test. Under the
// plan come the moments for a driving lesson and every moment of the five test areas, so that the learner
// sees all that the app holds and can choose for themself. Sizes are dp on an iPhone 15 (393 × 852), and the
// texts are the design's Swedish texts. The page loads ../ux/icons.js, ../ux/brand.js, ../sign-in/signin.js,
// ../welcome/packages.js and ../new-learner/learner.js first, and uses their pieces: the phone, the wave,
// the footer, the learner's card and the ring round it. layoutPlans() draws the road of each plan once the
// page is laid out, at the places where its stops ended up.

const avatarOf = id => AVATARS.find(a => a.id === id);
const EASE_IN_OUT = bezier(0.65, 0, 0.35, 1);
// Three new learners, who differ in what they knew before they came. Amina is the learner of S31's
// screenshots, so that her Home follows the end of S31 as it is built.
const LEARNERS = {
  noah: { name: 'Noah', photo: avatarOf('short'), exam: '' },
  elin: { name: 'Elin', photo: avatarOf('bun'), exam: 'Prov 5 februari', days: 47 },
  amina: { name: 'Amina', photo: avatarOf('scarf'), exam: 'Prov 30 december', days: 10 },
};
const cardOf = who => ({ name: who.name, photo: who.photo, licence: true, exam: who.exam, vehicle: true });

// ---------------------------------------------------------------- the ring

// The ring round the card, where S31's ring stood. As S31's ring filled with the questions until the card
// got its check, Home's ring fills with how close the learner is to kortklar: in the green of the check,
// and full when the chance to pass reaches 9 in 10, when the card gets the check again.
function homeRing(card, { done = 0 } = {}) {
  const size = RING_SIZE, c = size / 2, r = c - RING_LINE / 2 - 1, disc = r - RING_LINE / 2 - 3, len = 2 * Math.PI * r;
  const scale = (disc - 1) / CARD_REACH, w = CARD_MIDDLE[2] * scale, h = CARD_MIDDLE[3] * scale;
  return `<div class="pic" style="top:${n(40 - size)}px"><svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" style="display:block" aria-hidden="true">
    <circle cx="${c}" cy="${c}" r="${n(disc)}" fill="#eaf1fb"/>
    <circle cx="${c}" cy="${c}" r="${n(r)}" fill="none" stroke="#e6dfd3" stroke-width="${RING_LINE}"/>
    ${done > 0 ? `<circle cx="${c}" cy="${c}" r="${n(r)}" fill="none" stroke="#16a34a" stroke-width="${RING_LINE}" stroke-linecap="round"
      stroke-dasharray="${n(len)}" stroke-dashoffset="${n(len * (1 - done))}" transform="rotate(-90 ${c} ${c})"/>` : ''}
    <svg x="${n(c - w / 2)}" y="${n(c - h / 2)}" width="${n(w)}" height="${n(h)}" viewBox="${CARD_MIDDLE.join(' ')}">${cardShapes(card)}</svg>
  </svg></div>`;
}

// ---------------------------------------------------------------- the pieces

const tagPill = text => `<div class="tagpill">${text}</div>`;
const settingsButton = '<div class="round gear">' + icon('settings', 22, 'var(--text)') + '</div>';

// Each test area has its own soft colour, from the backdrops of S31's pictures, and keeps it wherever it
// shows: the card of a moment in the area takes its tint, its shelf in the list of moments too, and its
// dot marks the area on the road and in lists. A whole exam, which mixes the areas, has teal. The tints
// sit under dark text, which keeps 4.5 to 1 on them.
const AREA = {
  vehicle: { tint: '#eaf2fb', dot: '#8db3de', name: 'Fordonskännedom och manövrering', short: 'Fordonskännedom' },
  environment: { tint: '#ebf4ed', dot: '#93c4a2', name: 'Miljö', short: 'Miljö' },
  safety: { tint: '#fbefec', dot: '#e3a597', name: 'Trafiksäkerhet', short: 'Trafiksäkerhet' },
  rules: { tint: '#f8f1e4', dot: '#d8b678', name: 'Trafikregler', short: 'Trafikregler' },
  personal: { tint: '#f1edf8', dot: '#b4a3dc', name: 'Personliga förutsättningar', short: 'Personliga förutsättningar' },
  exam: { tint: '#e8f4f3', dot: '#86c3be', name: 'Hela prov', short: 'Hela prov' },
};

// The moments of car B: the parts of the five test areas, named as a driver names them. A moment groups the
// knowledge points of its part, so that it can be practised on its own, and the plan takes the learner
// through the moments one at a time, in the order that suits the learner.
const MOMENTS = [
  ['vehicle', ['Bilens reglage', 'Kontroller före körning', 'Däck och bromsar', 'Lampor och ljus', 'Last och släp', 'Manövrering']],
  ['environment', ['Sparsam körning', 'Bränsle och utsläpp', 'Tomgång och miljözoner']],
  ['safety', ['Hastighet', 'Avstånd', 'Mörker', 'Halka', 'Vilt', 'Se risker i tid', 'Olyckor och första hjälpen']],
  ['rules', ['Vägmärken', 'Väjningsplikt', 'Korsningar', 'Rondeller', 'Signaler', 'Omkörning', 'Motorväg', 'Stanna och parkera', 'Gående och cyklister', 'Järnväg och spårvagn']],
  ['personal', ['Alkohol och droger', 'Mediciner', 'Trötthet', 'Stress och känslor', 'Mobilen och annat som stör']],
];
const MOMENT_COUNT = MOMENTS.reduce((sum, [, list]) => sum + list.length, 0);

// Before a driving lesson: the kinds of lesson that a learner books, each with the moments that apply
// there, from any area. Motorväg is drawn in full.
const DRIVES = ['Manövrering', 'Stad', 'Landsväg', 'Motorväg', 'Mörker', 'Halkbanan'];
const MOTORWAY = [['Motorväg', 'rules'], ['Hastighet', 'safety'], ['Avstånd', 'safety'], ['Omkörning', 'rules']];

// ---------------------------------------------------------------- the plan

// The plan: a road down the moments, made for the learner. The moment where the learner is stands out as a
// card on the soft colour of its area, with how long it takes and why it comes now, and the learner's car,
// car B of the packages seen from above, stands beside its title. The road goes on past the next moments
// and whole exams to the goal, the check of the card, still grey. The stops:
//   ['done', text]                       the moments done, with a green dot
//   ['now', card]                        the moment where the learner is, as a card
//   ['next', name, note, area]           a moment or an exam to come, its dot in the colour of its area
//   ['more', text]                       how many follow
//   ['goal', name, note]                 kortklar
//   ['fold', card, k], ['unfold', card, k]
//                                        the drive: the card folds into a done line while the next line
//                                        unfolds into its card, at k from 0 to 1
const ROW = 24, CARD_MID = 26; // a line's height, and the middle of a card's title: its padding and half a line
const ROAD_X = 20;             // the middle of the road
const card = ({ title, meta, why, area }) => `<div class="nextcard" style="background:${AREA[area].tint}"><div class="t">${title}</div><div class="meta">${meta}</div><div class="why">${why}</div></div>`;
const line = (name, note = '') => `<span class="name">${name}</span>${note ? `<span class="when">${note}</span>` : ''}`;
const stopHtml = stop => {
  const [kind] = stop;
  if (kind === 'done') return `<div class="st" data-mark="done">${line(stop[1])}</div>`;
  if (kind === 'now') return `<div class="st now" data-mark="car">${card(stop[1])}</div>`;
  if (kind === 'next') return `<div class="st" data-mark="next" data-colour="${AREA[stop[3]].dot}">${line(stop[1], stop[2])}</div>`;
  if (kind === 'more') return `<div class="st more" data-mark="none">${line(stop[1])}</div>`;
  if (kind === 'goal') return `<div class="st" data-mark="goal">${line(stop[1], stop[2])}</div>`;
  // The titles stay in sight the whole way, so that no frame is empty: the card's other texts fade out
  // before it folds, and as it folds its title shrinks into the line's place and size, where it becomes the
  // line at the end. Unfolding runs the same way backwards, and the card's other texts come in only once it
  // has its full height, so that no text is ever cut or stands on another. The tint and the shadow go last
  // and come first. `g` runs from 0, a card, to 1, a line.
  const [, c, k] = stop, fold = kind === 'fold', g = fold ? foldShare(k) : 1 - foldShare(k);
  const rest = fold ? 1 - clamp(k / 0.2) : clamp((k - 0.8) / 0.2);
  // The bold title and the plain line never show at once, so that no word is drawn twice: one fades out,
  // then the other fades in.
  const title = fold ? 1 - clamp((k - 0.8) / 0.07) : clamp((k - 0.07) / 0.08);
  const plain = fold ? clamp((k - 0.87) / 0.08) : 1 - clamp(k / 0.07);
  const box = fold ? 1 - clamp((k - 0.6) / 0.3) : clamp((k - 0.1) / 0.3);
  return `<div class="st turn" data-mark="${kind}" data-k="${n(k)}" data-colour="${AREA[c.area].dot}">
    <div class="nextcard turning" style="padding:${n(lerp(14, 0, g))}px 14px"><div class="bg" style="background:${AREA[c.area].tint};opacity:${n(box)}"></div>
      <div class="t" style="font-size:${n(lerp(18, 16, g))}px;opacity:${n(title)}">${c.title}</div>
      <div class="rest" style="opacity:${n(rest)}"><div class="meta">${c.meta}</div><div class="why">${c.why}</div></div></div>
    <div class="line" style="opacity:${n(plain)}">${line(c.title, c.note)}</div></div>`;
};
const plan = stops => `<div class="plan"><svg class="roadart" width="40" height="10" aria-hidden="true"></svg>${stops.map(stopHtml).join('')}</div>`;

let roadCars = 0;
// Car B of the packages seen from above, in the same sky blue, glass, lamps and soft shading, so that it
// can drive down the road: its front points down, towards the goal. Drawn in a box of 16 by 30 round its
// middle and placed at 0.8 of that size.
const carOnRoad = y => {
  const id = `rc${roadCars++}`, c = ['#b8d2ef', '#8db3de', '#668ebf'], ink = '#4c75a7';
  const body = 'M-6.8 -14 C-7.6 -13.6 -8 -12.6 -8 -11.4 L-8 10.6 C-8 12.8 -7 14.4 -5 14.8 C-2 15.3 2 15.3 5 14.8 C7 14.4 8 12.8 8 10.6 L8 -11.4 C8 -12.6 7.6 -13.6 6.8 -14 C4.6 -14.9 -4.6 -14.9 -6.8 -14 Z';
  const wheel = (x, wy) => `<rect x="${x - 1.2}" y="${wy - 2.8}" width="2.4" height="5.6" rx="1" fill="${PK.tyre}"/>`;
  return `<g transform="translate(${ROAD_X} ${n(y)}) scale(0.8)">
    <defs>
      <linearGradient id="${id}b" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${c[0]}"/><stop offset=".55" stop-color="${c[1]}"/><stop offset="1" stop-color="${c[2]}"/></linearGradient>
      <linearGradient id="${id}t" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#d3e4f6"/><stop offset="1" stop-color="#a3c3e8"/></linearGradient>
      <linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${PK.glassA}"/><stop offset="1" stop-color="${PK.glassB}"/></linearGradient>
      <radialGradient id="${id}s"><stop offset="0" stop-color="#1e2a3b" stop-opacity=".26"/><stop offset=".7" stop-color="#1e2a3b" stop-opacity=".08"/><stop offset="1" stop-color="#1e2a3b" stop-opacity="0"/></radialGradient>
    </defs>
    <ellipse cx="0.8" cy="1.4" rx="10" ry="17" fill="url(#${id}s)"/>
    ${wheel(-7.7, -9.6)}${wheel(7.7, -9.6)}${wheel(-7.7, 8.6)}${wheel(7.7, 8.6)}
    <path d="${body}" fill="url(#${id}b)" stroke="${ink}" stroke-width=".35"/>
    <path d="M-6.4 6.6 C-2 5.8 2 5.8 6.4 6.6" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width=".35"/>
    <path d="M-5.6 5.4 C-2 6 2 6 5.6 5.4 L4.8 1.6 C2 1.1 -2 1.1 -4.8 1.6 Z" fill="url(#${id}g)"/>
    <rect x="-5" y="-7.8" width="10" height="9.6" rx="2.2" fill="url(#${id}t)" stroke="${ink}" stroke-opacity=".5" stroke-width=".2"/>
    <path d="M-4.8 -7.8 L-5.2 -11 C-2 -11.6 2 -11.6 5.2 -11 L4.8 -7.8 Z" fill="url(#${id}g)"/>
    <rect x="-6.4" y="-7" width="1" height="8.2" rx=".5" fill="url(#${id}g)"/><rect x="5.4" y="-7" width="1" height="8.2" rx=".5" fill="url(#${id}g)"/>
    <ellipse cx="-8.4" cy="2.6" rx="1.2" ry=".75" fill="${c[1]}" stroke="${ink}" stroke-width=".2"/><ellipse cx="8.4" cy="2.6" rx="1.2" ry=".75" fill="${c[1]}" stroke="${ink}" stroke-width=".2"/>
    <ellipse cx="-4.6" cy="14" rx="1.7" ry=".75" fill="${PK.lamp}" stroke="${ink}" stroke-width=".15"/><ellipse cx="4.6" cy="14" rx="1.7" ry=".75" fill="${PK.lamp}" stroke="${ink}" stroke-width=".15"/>
    <ellipse cx="-5" cy="-14.1" rx="1.4" ry=".55" fill="${PK.red}"/><ellipse cx="5" cy="-14.1" rx="1.4" ry=".55" fill="${PK.red}"/>
  </g>`;
};
const tickAt = (y, colour, width) => `<path d="M${ROAD_X - 4.2} ${n(y)}l3 3 5.4-5.8" fill="none" stroke="${colour}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
const roadDot = (y, r, fill, stroke = 'none', width = 0, extra = '') => `<circle cx="${ROAD_X}" cy="${n(y)}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"${extra}/>`;

// Draws the road of every plan in `root` from where its stops stand, once the page is laid out. In the
// drive, the folding card and the unfolding card first take their heights for the frame: they change
// between 20 % and 80 % of the way, while no texts show. The car drives straight down, from the title of
// the card it leaves to where the next card's title ends up, one line and its gap lower, so it never
// stops or turns back while the stops move round it.
const ROW_GAP = 12;
const foldShare = k => clamp((k - 0.2) / 0.6);
function layoutPlans(root = document) {
  root.querySelectorAll('.plan').forEach(plan => {
    const stops = [...plan.querySelectorAll(':scope > .st')];
    stops.filter(st => st.classList.contains('turn')).forEach(st => {
      // The card's full height is measured as the card stands still, with its padding and its title's size.
      const box = st.querySelector('.nextcard'), title = box.querySelector('.t'), k = Number(st.dataset.k);
      const [padding, size] = [box.style.padding, title.style.fontSize];
      Object.assign(box.style, { height: 'auto', padding: '14px' });
      title.style.fontSize = '18px';
      const full = box.offsetHeight, f = foldShare(k);
      box.style.padding = padding;
      title.style.fontSize = size;
      box.style.height = `${st.dataset.mark === 'fold' ? lerp(full, ROW, f) : lerp(ROW, full, f)}px`;
    });
    const marks = stops.map(st => {
      const mark = st.dataset.mark, k = Number(st.dataset.k || 0), f = foldShare(k);
      const mid = mark === 'car' ? CARD_MID : mark === 'fold' ? lerp(CARD_MID, ROW / 2, f) : mark === 'unfold' ? lerp(ROW / 2, CARD_MID, f) : ROW / 2;
      return { y: st.offsetTop + mid, top: st.offsetTop, mark, k, colour: st.dataset.colour };
    });
    const at = marks.find(m => m.mark === 'car'), from = marks.find(m => m.mark === 'fold');
    const carY = at ? at.y : lerp(from.top + CARD_MID, from.top + ROW + ROW_GAP + CARD_MID, from.k);
    const top = marks[0].y - 14, bottom = marks[marks.length - 1].y + 14, h = plan.offsetHeight;
    const dots = marks.map(m => {
      if (m.mark === 'done') return roadDot(m.y, 7, '#16a34a');
      if (m.mark === 'next') return roadDot(m.y, 6, '#faf7f2', m.colour, 2.5);
      if (m.mark === 'goal') return roadDot(m.y, 10, '#faf7f2', '#7d8799', 2) + tickAt(m.y, '#7d8799', 2);
      // The moment just finished turns green once the car has left it, and the next one's dot goes under the car.
      if (m.mark === 'fold') { const s = EASE_OUT(clamp((m.k - 0.35) / 0.25)); return s > 0 ? `<g transform="translate(${ROAD_X} ${n(m.y)}) scale(${n(s)})"><circle r="7" fill="#16a34a"/></g>` : ''; }
      if (m.mark === 'unfold') { const o = 1 - clamp((m.k - 0.7) / 0.2); return o > 0 ? roadDot(m.y, 6, '#faf7f2', m.colour, 2.5, ` opacity="${n(o)}"`) : ''; }
      return '';
    }).join('');
    const svg = plan.querySelector('.roadart');
    svg.setAttribute('height', h);
    svg.setAttribute('viewBox', `0 0 40 ${h}`);
    svg.innerHTML = `<rect x="${ROAD_X - 9}" y="${n(top)}" width="18" height="${n(bottom - top)}" rx="9" fill="#e3e9f1"/>
      <path d="M${ROAD_X} ${n(top + 5)}V${n(bottom - 5)}" stroke="#ffffff" stroke-width="1.6" stroke-dasharray="4 4" stroke-linecap="round"/>${dots}${carOnRoad(carY)}`;
  });
}

// ---------------------------------------------------------------- under the plan

// Before a driving lesson: the learner picks what the lesson practises, and gets the moments that apply
// there in one short session.
const drives = () => `<div class="sec to-drives">${tagPill('Inför körlektionen')}</div>
    <p class="body intro">Ska du köra snart? Välj vad ni ska öva på, så tar vi det som gäller just där.</p>
    <div class="drives">${DRIVES.map(d => `<span class="mchip">${d}</span>`).join('')}</div>`;

// Every moment, by area, as the contents of a book: each area on its soft colour, each moment one tap
// away, and a moment that is ready in the green of progress. `ready` holds the moments that are ready.
const book = (ready = []) => `<div class="sec to-book">${tagPill('Alla moment')}</div>
    <p class="body intro">${MOMENT_COUNT} moment i fem områden. Välj vilket du vill, så väntar planen där du var.</p>
    <div class="book">${MOMENTS.map(([area, list]) => {
      const done = list.filter(m => ready.includes(m)).length;
      return `<div class="shelf" style="background:${AREA[area].tint}"><div class="sh"><b>${AREA[area].name}</b>${ready.length ? `<span>${done} av ${list.length}</span>` : ''}</div>
        <div class="chips">${list.map(m => `<span class="mchip${ready.includes(m) ? ' ready' : ''}">${m}</span>`).join('')}</div></div>`;
    }).join('')}
      <div class="shelf" style="background:${AREA.exam.tint}"><div class="sh"><b>Hela prov</b><span>70 frågor på 50 minuter</span></div></div>
    </div>`;

// ---------------------------------------------------------------- the three learners

const homePage = ({ who, ring = 0, intro, lead = '', stops, ready = [] }) => `${settingsButton}<div class="content">
    <div class="display">Hej ${who.name}</div>${homeRing(cardOf(who), { done: ring })}
    <p class="body intro">${intro}</p>
    <div class="sec first">${tagPill('Din plan')}</div>${lead ? `<p class="lead">${lead}</p>` : ''}
    ${plan(stops)}
    ${drives()}
    ${book(ready)}
  </div>`;

// Noah has just begun and has not booked the test: no answers yet, so the ring is empty, the road ends
// where it is time to book, and a line says once what the plan is.
const NOAH = {
  who: LEARNERS.noah,
  intro: 'Inget prov bokat än, och det är lugnt. Vi säger till när det är dags att boka.',
  lead: 'Skräddarsydd för dig, ett moment i taget.',
  stops: [
    ['now', { area: 'vehicle', title: 'Bilens reglage', meta: 'Fordonskännedom · 10 frågor · ca 8 min', why: 'Vi börjar med bilen du ska köra, med förklaringen efter varje svar.' }],
    ['next', 'Kontroller före körning', '', 'vehicle'],
    ['next', 'Vägmärken', '', 'rules'],
    ['more', `${MOMENT_COUNT - 3} moment till`],
    ['next', 'Hela prov på tid', '', 'exam'],
    ['goal', 'Kortklar', 'dags att boka'],
  ],
};

// Elin has studied some: after the first check and a week of sessions, nine moments are ready.
const ELIN_NOW = { area: 'rules', title: 'Väjningsplikt', meta: 'Trafikregler · 12 frågor · ca 10 min', why: 'Rätt på en fråga om högerregeln, fel på två andra. Du kan svaret, inte regeln än.' };
const ELIN_NEXT = { area: 'rules', title: 'Rondeller', meta: 'Trafikregler · 10 frågor · ca 8 min', why: 'Samma regler som i korsningen, fast i en ring. Därför kommer den nu.' };
const ELIN_READY = ['Bilens reglage', 'Kontroller före körning', 'Lampor och ljus', 'Sparsam körning', 'Bränsle och utsläpp', 'Hastighet', 'Avstånd', 'Vägmärken', 'Alkohol och droger'];
const ELIN = {
  who: LEARNERS.elin, ring: 0.72, ready: ELIN_READY,
  intro: 'Om provet vore idag fick du troligen <b>47&nbsp;av&nbsp;65</b>. Gränsen är&nbsp;52.',
  stops: [
    ['done', `${ELIN_READY.length} moment klara`],
    ['now', ELIN_NOW],
    ['next', ELIN_NEXT.title, '', 'rules'],
    ['more', `${MOMENT_COUNT - ELIN_READY.length - 2} moment till`],
    ['next', 'Hela prov på tid', 'från 8 januari', 'exam'],
    ['goal', 'Kortklar', 'runt 20 januari'],
  ],
};
// The frame of the drive at k: Elin has just finished Väjningsplikt. Home shows its new texts at once, and
// the card folds while the car drives to Rondeller, which unfolds, and the ring fills in the same rhythm.
const elinDrive = k => ({
  ...ELIN, ring: lerp(0.72, 0.75, k),
  intro: 'Om provet vore idag fick du troligen <b>48&nbsp;av&nbsp;65</b>. Gränsen är&nbsp;52.',
  stops: [
    ['done', `${ELIN_READY.length} moment klara`],
    ['fold', ELIN_NOW, k],
    ['unfold', ELIN_NEXT, k],
    ['more', `${MOMENT_COUNT - ELIN_READY.length - 3} moment till`],
    ['next', 'Hela prov på tid', 'från 8 januari', 'exam'],
    ['goal', 'Kortklar', 'runt 20 januari'],
  ],
});

// Amina knew a lot already and has ten days left: her first exam showed most moments ready, so her plan
// is mostly whole exams and what they miss.
const AMINA = {
  who: LEARNERS.amina, ring: 0.92, ready: MOMENTS.flatMap(([, list]) => list).filter(m => !['Mörker', 'Halka', 'Last och släp', 'Järnväg och spårvagn', 'Mediciner'].includes(m)),
  intro: 'Provet är om <b>10&nbsp;dagar</b>. Idag skulle du klara det ungefär <b>7&nbsp;gånger av&nbsp;10</b>.',
  stops: [
    ['done', `${MOMENT_COUNT - 5} moment klara`],
    ['now', { area: 'exam', title: 'Det du missade i provet', meta: 'Från dagens prov · 10 frågor · ca 8 min', why: 'Flest i Fordonskännedom. Vi tar dem nu, medan provet är färskt.' }],
    ['next', 'Hela prov, 2 av 5', 'imorgon', 'exam'],
    ['next', 'Mörker', 'kvar', 'safety'],
    ['more', '4 moment och 3 prov till'],
    ['goal', 'Kortklar', 'runt 27 december'],
  ],
};

// Home's quiet row: Välj själv, which takes the learner down to every moment, and how far today's plan
// has come, where S31 shows which question it is.
const homeFoot = today => ({ labels: [['Börja', 1]], quiet: [['pair', 1, 0, '<span class="pick">Välj själv</span>', `<span class="wait">${today}</span>`]] });

// Home scrolls under its foot, so the page fades out above the button. `scrollTo` names a section that
// the page is scrolled to, `at` dp under the top of the screen; the sheet's fitScroll() measures it once
// the page is laid out, and the status bar gets a milk-white fade over the scrolled page.
const homePhone = (page, foot, { scrollTo = '', at = 64 } = {}) => {
  const html = phone({ pages: [[page, 0]], back: 0, foot }).replace('<div class="foot"', '<div class="footfade"></div><div class="foot"');
  return scrollTo ? html.replace('<div class="phone">', `<div class="phone" data-scroll-to="${scrollTo}" data-at="${at}">`)
    .replace('<div class="gb">', '<div class="topfade"></div><div class="gb">') : html;
};
// The whole of Home in one long picture, as the learner sees it while scrolling, with the foot that stays at
// the bottom of the screen at its end. fitLong() in the sheet gives it the height of its page.
const longPhone = (page, foot) => homePhone(page, foot).replace('<div class="phone">', '<div class="phone long">');

// ---------------------------------------------------------------- what a tap opens

// The sheet that a moment or a driving lesson opens over Home: what it holds, how long it takes, and
// Börja where Home's button stands, so that the learner's thumb does not move. The page dims under it.
const startSheet = ({ tag = '', title, area = '', text, rows, facts, height }) => `<div class="dim"></div><div class="sheetbox" style="height:${height}px"><div class="handle"></div><div class="in">
      ${tag ? `<div style="margin-bottom:12px">${tagPill(tag)}</div>` : ''}<div class="h">${title}</div>
      ${area ? `<div class="arealine"><i style="background:${AREA[area].dot}"></i>${AREA[area].name}</div>` : ''}
      <p class="body intro">${text}</p>
      <div class="rows">${rows.join('')}</div>
      <p class="facts">${facts}</p>
    </div></div>`;
const overHome = (page, scroll, sheet, quiet) => homePhone(page, null, scroll).replace(/(<div class="gb"><\/div>)/, `${sheet}$1`)
  .replace(/<\/div>\s*$/, `${footer({ labels: [['Börja', 1]], quiet: [['centre', 1, 0, quiet]] })}</div>`);

const motorwaySheet = () => startSheet({
  tag: 'Inför körlektionen', title: 'Motorväg', height: 540,
  text: 'Påfart, fart, avstånd och omkörning: det ni övar på motorvägen, från fyra moment.',
  rows: MOTORWAY.map(([name, area]) => `<div class="mrow"><i style="background:${AREA[area].dot}"></i><span>${name}</span><span class="ma">${AREA[area].short}</span></div>`),
  facts: '12 frågor · ca 10 min',
});
const RIGHT_OF_WAY = ['Högerregeln', 'Väjningsplikt och stopplikt', 'Huvudled', 'Sväng till vänster', 'Gående när du svänger', 'Cyklister på cykelöverfart', 'Ut från parkering och gård'];
const momentSheet = () => startSheet({
  title: 'Väjningsplikt', area: 'rules', height: 660,
  text: 'Vem som ska släppa fram vem, och hur märkena och vägen visar det.',
  rows: RIGHT_OF_WAY.map(name => `<div class="mrow"><span>${name}</span></div>`),
  facts: `${RIGHT_OF_WAY.length} regler · 12 frågor · ca 10 min`,
});

// ---------------------------------------------------------------- the first session's result and the pass

// Elin's first session was the check of her level: 20 questions from all five areas. Its result shows
// what her own answers say, and her plan to the test day. It is free, with or without an account.
const resultElin = () => {
  const who = LEARNERS.elin;
  const AREAS = [['Miljö', 0.95, 'environment'], ['Trafiksäkerhet', 0.8, 'safety'], ['Personliga förutsättningar', 0.74, 'personal'], ['Fordonskännedom', 0.66, 'vehicle'], ['Trafikregler', 0.42, 'rules', true]];
  const areas = AREAS.map(([name, share, area, most]) => `<div class="area${most ? ' most' : ''}"><span class="an"><i style="background:${AREA[area].dot}"></i>${name}</span>
      <span class="bar"><i style="width:${n(share * 100)}%"></i></span></div>`).join('');
  return `<div class="content">
    <div class="display">Här står du</div>${homeRing(cardOf(who), { done: 0.6 })}
    <p class="body intro">20 frågor räckte för en första bild. Om provet vore idag fick du troligen <b>44&nbsp;av&nbsp;65</b>.</p>
    <div style="margin-top:20px">${tagPill('Dina fem områden')}</div>
    <div class="areas">${areas}</div>
    <p class="body intro" style="margin-top:18px"><b>Mest att vinna i Trafikregler,</b> och två regler där du kunde svaret i en fråga men inte i en annan.</p>
    <div class="planbox"><p><b>Din plan till 5 februari</b>15 minuter om dagen, ett moment i taget. Då är du kortklar runt 20 januari.</p></div>
  </div>`;
};

// The pass sheet, over the result when the learner has no pass. The pass that lasts until the test day
// is chosen, and no pass renews (D-016). The prices come from the pricing session.
const passSheet = () => {
  const choice = (what, until, price, on, fits) => `<div class="choice${on ? ' on' : ''}">
      <div class="what"><b>${what}${fits ? '<span class="fits">Passar ditt prov</span>' : ''}</b><span>${until}</span></div>
      <span class="price">${price}</span>${on ? icon('check', 22, 'var(--accent)') : ''}</div>`;
  const get = text => `<div>${icon('check', 16, 'var(--correct)', 2.5)}<span>${text}</span></div>`;
  return `<div class="dim"></div><div class="sheetbox" style="height:600px"><div class="handle"></div><div class="in">
      <div class="h">Följ planen till provet</div>
      <p class="body intro">Välj hur länge passet ska gälla. Det förnyas inte av sig självt.</p>
      <div class="choices">
        ${choice('Till provet', '7 veckor, till 6 februari', '– kr', true, true)}
        ${choice('1 månad', 'Till 20 januari', '– kr')}
        ${choice('1 vecka', 'Till 27 december', '– kr')}
      </div>
      <div class="gets">${get('Din plan, moment för moment')}${get('Alla moment och hela prov')}${get('Klarargaranti när du följer planen')}</div>
    </div></div>`;
};

const HOME = {
  noah: () => homePhone(homePage(NOAH), homeFoot('Idag 0 av 15 min')),
  elin: () => homePhone(homePage(ELIN), homeFoot('Idag 0 av 15 min')),
  amina: () => homePhone(homePage(AMINA), homeFoot('Idag 50 av 60 min')),
  noahLong: () => longPhone(homePage(NOAH), homeFoot('Idag 0 av 15 min')),
  elinBook: () => homePhone(homePage(ELIN), homeFoot('Idag 0 av 15 min'), { scrollTo: 'book' }),
  motorway: () => overHome(homePage(NOAH), { scrollTo: 'drives', at: 120 }, motorwaySheet(), 'Läs reglerna'),
  moment: () => overHome(homePage(NOAH), { scrollTo: 'book', at: 64 }, momentSheet(), 'Läs reglerna'),
  // The car drives from Väjningsplikt to Rondeller: a frame at `ms` after Home shows. The card, the car and
  // the ring move together from 300 ms to 1500 ms, eased in and out.
  drive: ms => homePhone(homePage(elinDrive(EASE_IN_OUT(clamp((ms - 300) / 1200)))), homeFoot('Idag 15 av 15 min')),
  result: () => phone({ pages: [[resultElin(), 0]], back: 0, foot: { labels: [['Följ planen', 1]], quiet: [['centre', 1, 0, 'Inte nu']] } }),
  pass: () => phone({ pages: [[resultElin(), 0]], back: 0, foot: null }).replace(/(<div class="gb"><\/div>)/, `${passSheet()}$1`)
    .replace(/<\/div>\s*$/, `${footer({ labels: [['Köp passet', 1]], quiet: [['centre', 1, 0, 'Inte nu']] })}</div>`),
};
