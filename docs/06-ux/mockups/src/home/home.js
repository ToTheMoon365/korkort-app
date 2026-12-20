// Draws Home (S01), a proposal for WP-060: the hub of the app, which answers three questions at a glance:
// where the learner stands, what to do next, and whether the learner makes it to the test. Sizes are dp on
// an iPhone 15 (393 × 852), and the texts are the design's Swedish texts. The page loads ../ux/icons.js,
// ../ux/brand.js, ../sign-in/signin.js, ../welcome/packages.js and ../new-learner/learner.js first, and
// uses their pieces: the phone, the wave, the footer, the learner's card and the ring round it.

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
// shows: the card of a step in the area takes its tint, and its dot marks the area in a list. A whole
// exam, which mixes the areas, has teal. The tints sit under dark text, which keeps 4.5 to 1 on them.
const AREA = {
  vehicle: { tint: '#eaf2fb', dot: '#8db3de' },
  environment: { tint: '#ebf4ed', dot: '#93c4a2' },
  safety: { tint: '#fbefec', dot: '#e3a597' },
  rules: { tint: '#f8f1e4', dot: '#d8b678' },
  personal: { tint: '#f1edf8', dot: '#b4a3dc' },
  exam: { tint: '#e8f4f3', dot: '#86c3be' },
};

// The next step: what it is, how long it takes, and why the app chose it, in a plain sentence, on the
// tint of its area.
const nextCard = ({ title, meta, why, area }) => `<div class="nextcard" style="background:${AREA[area].tint}">
    <div class="t">${title}</div>
    <div class="meta">${meta}</div>
    <div class="why">${why}</div>
  </div>`;

// The road to the test: the four stops of every learner, drawn as a small road with a dashed middle
// line. The learner's car, car B of the packages seen from above, stands on the stop where the learner
// is and drives down the road from stop to stop. The goal is the check of the card, still grey. `at` is the learner's stop,
// and `notes` the short text at the end of each line.
const STOPS = ['Grunden', 'Luckorna', 'Generalrepetition', 'Kortklar'];
const ROW = 24, ROW_GAP = 12, rowMid = i => i * (ROW + ROW_GAP) + ROW / 2;
const ROAD_X = 20; // the middle of the road
let roadCars = 0;
// Car B of the packages seen from above, in the same sky blue, glass, lamps and soft shading, so that it
// can drive down the road: its front points down, towards the goal. Drawn in a box of 16 by 30 round its
// middle and placed at 0.8 of that size.
const carOnRoad = y => {
  const id = `rc${roadCars++}`, c = ['#b8d2ef', '#8db3de', '#668ebf'], line = '#4c75a7';
  const body = 'M-6.8 -14 C-7.6 -13.6 -8 -12.6 -8 -11.4 L-8 10.6 C-8 12.8 -7 14.4 -5 14.8 C-2 15.3 2 15.3 5 14.8 C7 14.4 8 12.8 8 10.6 L8 -11.4 C8 -12.6 7.6 -13.6 6.8 -14 C4.6 -14.9 -4.6 -14.9 -6.8 -14 Z';
  const wheel = (x, wy) => `<rect x="${x - 1.2}" y="${wy - 2.8}" width="2.4" height="5.6" rx="1" fill="${PK.tyre}"/>`;
  return `<g transform="translate(${ROAD_X} ${y}) scale(0.8)">
    <defs>
      <linearGradient id="${id}b" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${c[0]}"/><stop offset=".55" stop-color="${c[1]}"/><stop offset="1" stop-color="${c[2]}"/></linearGradient>
      <linearGradient id="${id}t" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#d3e4f6"/><stop offset="1" stop-color="#a3c3e8"/></linearGradient>
      <linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${PK.glassA}"/><stop offset="1" stop-color="${PK.glassB}"/></linearGradient>
      <radialGradient id="${id}s"><stop offset="0" stop-color="#1e2a3b" stop-opacity=".26"/><stop offset=".7" stop-color="#1e2a3b" stop-opacity=".08"/><stop offset="1" stop-color="#1e2a3b" stop-opacity="0"/></radialGradient>
    </defs>
    <ellipse cx="0.8" cy="1.4" rx="10" ry="17" fill="url(#${id}s)"/>
    ${wheel(-7.7, -9.6)}${wheel(7.7, -9.6)}${wheel(-7.7, 8.6)}${wheel(7.7, 8.6)}
    <path d="${body}" fill="url(#${id}b)" stroke="${line}" stroke-width=".35"/>
    <path d="M-6.4 6.6 C-2 5.8 2 5.8 6.4 6.6" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width=".35"/>
    <path d="M-5.6 5.4 C-2 6 2 6 5.6 5.4 L4.8 1.6 C2 1.1 -2 1.1 -4.8 1.6 Z" fill="url(#${id}g)"/>
    <rect x="-5" y="-7.8" width="10" height="9.6" rx="2.2" fill="url(#${id}t)" stroke="${line}" stroke-opacity=".5" stroke-width=".2"/>
    <path d="M-4.8 -7.8 L-5.2 -11 C-2 -11.6 2 -11.6 5.2 -11 L4.8 -7.8 Z" fill="url(#${id}g)"/>
    <rect x="-6.4" y="-7" width="1" height="8.2" rx=".5" fill="url(#${id}g)"/><rect x="5.4" y="-7" width="1" height="8.2" rx=".5" fill="url(#${id}g)"/>
    <ellipse cx="-8.4" cy="2.6" rx="1.2" ry=".75" fill="${c[1]}" stroke="${line}" stroke-width=".2"/><ellipse cx="8.4" cy="2.6" rx="1.2" ry=".75" fill="${c[1]}" stroke="${line}" stroke-width=".2"/>
    <ellipse cx="-4.6" cy="14" rx="1.7" ry=".75" fill="${PK.lamp}" stroke="${line}" stroke-width=".15"/><ellipse cx="4.6" cy="14" rx="1.7" ry=".75" fill="${PK.lamp}" stroke="${line}" stroke-width=".15"/>
    <ellipse cx="-5" cy="-14.1" rx="1.4" ry=".55" fill="${PK.red}"/><ellipse cx="5" cy="-14.1" rx="1.4" ry=".55" fill="${PK.red}"/>
  </g>`;
};
const tickAt = (y, colour, width) => `<path d="M${ROAD_X - 4.2} ${y}l3 3 5.4-5.8" fill="none" stroke="${colour}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
// While the car drives to a new stop, `carAt` lies between two stops, `pop` is the size of the check that
// the stop it left gets, from 0 to 1, and `bold` is the stop whose name stands in bold.
const road = (at, notes, { carAt = at, pop = 1, bold = at } = {}) => {
  const h = rowMid(STOPS.length - 1) + ROW / 2;
  const marks = STOPS.map((_, i) => {
    const y = rowMid(i);
    if (i === at && carAt === at) return '';
    if (i < at) {
      const grow = i === at - 1 && pop < 1 ? ` transform="translate(${ROAD_X} ${y}) scale(${n(pop)}) translate(${-ROAD_X} ${-y})"` : '';
      return `<g${grow}><circle cx="${ROAD_X}" cy="${y}" r="9" fill="#29588e"/>${tickAt(y, '#ffffff', 2.2)}</g>`;
    }
    if (i === STOPS.length - 1) return `<circle cx="${ROAD_X}" cy="${y}" r="10" fill="#faf7f2" stroke="#7d8799" stroke-width="2"/>${tickAt(y, '#7d8799', 2)}`;
    return `<circle cx="${ROAD_X}" cy="${y}" r="6" fill="#faf7f2" stroke="#7d8799" stroke-width="2"/>`;
  }).join('') + carOnRoad(rowMid(carAt));
  const rows = STOPS.map((name, i) => `<div class="stop${i === bold ? ' now' : ''}"><span class="name">${name}</span><span class="when">${notes[i]}</span></div>`).join('');
  return `<div class="road"><svg class="roadart" width="40" height="${h}" viewBox="0 0 40 ${h}" style="overflow:visible" aria-hidden="true">
      <rect x="${ROAD_X - 9}" y="0" width="18" height="${h}" rx="9" fill="#e3e9f1"/>
      <path d="M${ROAD_X} 4V${h - 4}" stroke="#ffffff" stroke-width="1.6" stroke-dasharray="4 4" stroke-linecap="round"/>${marks}</svg>${rows}</div>`;
};

// Home's quiet row: Välj själv, which opens every way to practise, and how far today's plan has come,
// where S31 shows which question it is.
const homeFoot = (button, today) => ({ labels: [[button, 1]], quiet: [['pair', 1, 0, 'Välj själv', `<span class="wait">${today}</span>`]] });

// ---------------------------------------------------------------- the three learners

// Noah has just begun and has not booked the test: no answers yet, so the ring is empty, and the road
// ends where it is time to book.
const homeNoah = () => {
  const who = LEARNERS.noah;
  return `<div class="content">
    <div class="display">Hej ${who.name}</div>${homeRing(cardOf(who))}
    <p class="body intro">Inget prov bokat än, och det är lugnt. Vi säger till när det är dags att boka.</p>
    <div style="margin-top:24px">${tagPill('Nästa steg')}</div>
    ${nextCard({ area: 'vehicle', title: 'Fordonskännedom, del 1', meta: '10 frågor · ca 8 min', why: 'Ett område i taget, med förklaringen efter varje svar. Inga klockor än, bara förståelse.' })}
    <div style="margin-top:24px">${tagPill('Din väg till provet')}</div>
    ${road(0, ['0 av 5 områden', 'det du missar', 'hela prov på tid', 'dags att boka'])}
  </div>`;
};

// Elin has studied some: after the first check and a week of sessions. `drive` holds a frame of the
// motion when she has just finished Grunden: where the car is, the check's size and the ring.
const homeElin = (drive = null) => {
  const who = LEARNERS.elin;
  return `<div class="content">
    <div class="display">Hej ${who.name}</div>${homeRing(cardOf(who), { done: drive ? drive.done : 0.72 })}
    <p class="body intro">Om provet vore idag fick du troligen <b>47&nbsp;av&nbsp;65</b>. Gränsen är&nbsp;52.</p>
    <div style="margin-top:24px">${tagPill('Nästa steg')}</div>
    ${nextCard({ area: 'rules', title: 'Högerregeln, på djupet', meta: 'Trafikregler · 12 frågor · ca 10 min', why: 'Rätt på en fråga om högerregeln, fel på två andra. Du kan svaret, inte regeln än.' })}
    <div style="margin-top:24px">${tagPill('Din väg till provet')}</div>
    ${road(1, ['klar', '3 regler kvar', 'från 8 januari', 'runt 20 januari'], drive || {})}
  </div>`;
};

// Amina knew a lot already and has ten days left: her first exam passed the first two stops.
const homeAmina = () => {
  const who = LEARNERS.amina;
  return `<div class="content">
    <div class="display">Hej ${who.name}</div>${homeRing(cardOf(who), { done: 0.92 })}
    <p class="body intro">Provet är om <b>10&nbsp;dagar</b>. Idag skulle du klara det ungefär <b>7&nbsp;gånger av&nbsp;10</b>.</p>
    <div style="margin-top:24px">${tagPill('Nästa steg')}</div>
    ${nextCard({ area: 'exam', title: 'Det du missade i provet', meta: 'Från dagens prov · 10 frågor · ca 8 min', why: 'Flest i Fordonskännedom. Vi tar dem nu, medan provet är färskt.' })}
    <div style="margin-top:24px">${tagPill('Din väg till provet')}</div>
    ${road(2, ['klar', 'klar', '1 av 5 prov', 'runt 27 december'])}
  </div>`;
};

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
    <div class="plan"><p><b>Din plan till 5 februari</b>15 minuter om dagen. Då är du kortklar runt 20 januari.</p></div>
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
      <div class="gets">${get('Din plan och nästa steg varje dag')}${get('Alla frågor och hela prov')}${get('Klarargaranti när du följer planen')}</div>
    </div></div>`;
};

const HOME = {
  noah: () => phone({ pages: [[homeNoah(), 0]], back: 0, foot: homeFoot('Starta första passet', 'Idag 0 av 15 min') }).replace('<div class="gb">', `${settingsButton}<div class="gb">`),
  elin: () => phone({ pages: [[homeElin(), 0]], back: 0, foot: homeFoot('Starta passet', 'Idag 0 av 15 min') }).replace('<div class="gb">', `${settingsButton}<div class="gb">`),
  // The car drives from Grunden to Luckorna: a frame at `ms` after Home shows. The check pops in 200 ms from
  // 300 ms, and the car and the ring move together from 300 ms to 1500 ms, eased in and out.
  drive: ms => {
    const k = EASE_IN_OUT(clamp((ms - 300) / 1200)), pop = EASE_OUT(clamp((ms - 300) / 200));
    const frame = { carAt: k, pop, bold: k >= 1 ? 1 : 0, done: lerp(0.6, 0.72, k) };
    return phone({ pages: [[homeElin(frame), 0]], back: 0, foot: homeFoot('Starta passet', 'Idag 15 av 15 min') }).replace('<div class="gb">', `${settingsButton}<div class="gb">`);
  },
  amina: () => phone({ pages: [[homeAmina(), 0]], back: 0, foot: homeFoot('Starta passet', 'Idag 50 av 60 min') }).replace('<div class="gb">', `${settingsButton}<div class="gb">`),
  result: () => phone({ pages: [[resultElin(), 0]], back: 0, foot: { labels: [['Följ planen', 1]], quiet: [['centre', 1, 0, 'Inte nu']] } }),
  pass: () => phone({ pages: [[resultElin(), 0]], back: 0, foot: null }).replace(/(<div class="gb"><\/div>)/, `${passSheet()}$1`)
    .replace(/<\/div>\s*$/, `${footer({ labels: [['Köp passet', 1]], quiet: [['centre', 1, 0, 'Inte nu']] })}</div>`),
};
