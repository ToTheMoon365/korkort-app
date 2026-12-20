// Draws Home (S01) as the hub that the PO decided on 2026-12-20 (D-148), and the pages of the five parts
// of the app, a proposal for WP-060. Home fits on one screen: where the learner stands, one door to each
// part, and the next step over Börja. Each part has its own colour and its own drawing, which come back on
// its page, and every page of a part shows the part's name in the blue tag next to the back button, so that
// the learner always knows where they are. Sizes are dp on an iPhone 15 (393 × 852), and the texts are the
// design's Swedish texts. The page loads ../ux/icons.js, ../ux/brand.js, ../sign-in/signin.js,
// ../welcome/packages.js and ../new-learner/learner.js first, and uses their pieces: the footer, the status
// bar, the learner's card, the contour lines and the colours of the packages.

const avatarOf = id => AVATARS.find(a => a.id === id);
// Three new learners, who differ in what they knew before they came. Amina is the learner of S31's
// screenshots, so that her Home follows the end of S31 as it is built.
const LEARNERS = {
  noah: { name: 'Noah', photo: avatarOf('short'), exam: '' },
  elin: { name: 'Elin', photo: avatarOf('bun'), exam: 'Prov 5 februari' },
  amina: { name: 'Amina', photo: avatarOf('scarf'), exam: 'Prov 30 december' },
};
const cardOf = who => ({ name: who.name, photo: who.photo, licence: true, exam: who.exam, vehicle: true });

// The five parts of the app (D-148). Each has a colour of its own, which no other part shares, and its
// door, its page and every page under it follow that colour (the PO, 2026-12-20). `tint` is the part's
// soft colour, `pill` the tag with its name, `line` its drawn lines and dots, and `ink` writes on the tint
// and the tag at 4.5 to 1 or more.
const PART = {
  exam: { name: 'Prov', tint: '#efe8fc', pill: '#e3d9f9', line: '#ab98e3', ink: '#523f8f' },
  sim: { name: 'Simulator', tint: '#fde5dc', pill: '#fbd5c7', line: '#ec9a80', ink: '#93402b' },
  signs: { name: 'Vägmärken', tint: '#fbf0c6', pill: '#f5e2a0', line: '#dcb63f', ink: '#6b5212' },
  drive: { name: 'Övningskörning', tint: '#e2edfb', pill: '#d3e3f8', line: '#8fb3e3', ink: '#24507f' },
};
// Din plan is green, the colour of progress, and its green deepens as the learner comes closer to kortklar,
// as the PO asked: light at the start, and with more contrast the further the learner has come. The card
// of where the learner stands belongs to the plan, and takes the same green.
const GREEN_START = { tint: '#eff8f1', pill: '#ddf0e3', line: '#a9d9b6', ink: '#1f5e34' };
const GREEN_END = { tint: '#cbe9d4', pill: '#aedcbc', line: '#4caa68', ink: '#18512d' };
const rgbOf = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mixHex = (a, b, t) => '#' + rgbOf(a).map((v, i) => Math.round(lerp(v, rgbOf(b)[i], t)).toString(16).padStart(2, '0')).join('');
// The road behind the car: light green where the plan begins, and deeper the further the learner has come,
// so that the stretch driven has more contrast with every moment that is ready. `road` is the colour at
// the car.
const ROAD_START = '#a6d9b5';
const ROAD_END = '#1f8a45';
const greenAt = share => {
  const mix = k => mixHex(GREEN_START[k], GREEN_END[k], clamp(share));
  return { name: 'Din plan', tint: mix('tint'), pill: mix('pill'), line: mix('line'), ink: mix('ink'),
    road: mixHex(ROAD_START, ROAD_END, clamp(share)) };
};

// The test areas, named on the moments of Din plan. They take no colour of their own, so that no colour
// of another part shows within the plan.
const AREA = {
  vehicle: { name: 'Fordonskännedom' },
  environment: { name: 'Miljö' },
  safety: { name: 'Trafiksäkerhet' },
  rules: { name: 'Trafikregler' },
  personal: { name: 'Personliga förutsättningar' },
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

// The tag with a part's name, in the part's colours `c`.
const partPill = c => `<span class="tagpill" style="background:${c.pill};color:${c.ink}">${c.name}</span>`;
const settingsButton = '<div class="round gear">' + icon('settings', 22, 'var(--text)') + '</div>';
const chevron = colour => `<span class="chev">${icon('chevron-right', 20, colour, 2.2)}</span>`;

// ---------------------------------------------------------------- the drawings

// The ring round the learner's card, as S31's ring, at `size`: it fills in the green of the check towards
// kortklar, and is full when the chance to pass reaches 9 in 10.
function ring(card, size, done = 0, track = '#c9dbf0') {
  const c = size / 2, r = c - RING_LINE / 2 - 1, disc = r - RING_LINE / 2 - 3, len = 2 * Math.PI * r;
  const scale = (disc - 1) / CARD_REACH, w = CARD_MIDDLE[2] * scale, h = CARD_MIDDLE[3] * scale;
  return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" style="display:block" aria-hidden="true">
    <circle cx="${c}" cy="${c}" r="${n(disc)}" fill="#ffffff"/>
    <circle cx="${c}" cy="${c}" r="${n(r)}" fill="none" stroke="${track}" stroke-width="${RING_LINE}"/>
    ${done > 0 ? `<circle cx="${c}" cy="${c}" r="${n(r)}" fill="none" stroke="#16a34a" stroke-width="${RING_LINE}" stroke-linecap="round"
      stroke-dasharray="${n(len)}" stroke-dashoffset="${n(len * (1 - done))}" transform="rotate(-90 ${c} ${c})"/>` : ''}
    <svg x="${n(c - w / 2)}" y="${n(c - h / 2)}" width="${n(w)}" height="${n(h)}" viewBox="${CARD_MIDDLE.join(' ')}">${cardShapes(card)}</svg>
  </svg>`;
}

// The wave's contour lines, in the end side of the card of where the learner stands. They fade out
// before the text, so that no text stands on them.
let topoIds = 0;
const topo = (w, h, stroke = '#cbdcf1') => {
  const id = `tp${topoIds++}`;
  return `<svg class="topo" width="${w}" height="${h}" viewBox="150 40 ${w * 1.05} ${h * 1.05}" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">
    <defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".45" stop-color="#fff" stop-opacity="1"/></linearGradient>
      <mask id="${id}m"><rect x="150" y="40" width="${w * 1.05}" height="${h * 1.05}" fill="url(#${id})"/></mask></defs>
    <path d="${TOPO}" fill="none" stroke="${stroke}" stroke-width="1.3" mask="url(#${id}m)"/></svg>`;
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
  return `<g transform="translate(${n(x)} ${n(y)}) rotate(${n(angle)}) scale(${s})">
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

// ---------------------------------------------------------------- the drawings of the parts

// The drawing of a part, on a tile that is white at its top and takes the part's colour at its foot. Each is
// drawn by hand on a grid of 48 in its own part's colours, with a soft shadow under what it shows, so that
// the five read as one family and no part borrows another's colour. On a white row the tile is the part's
// colour all through (`solid`), so that its edge shows.
let iconIds = 0;
const partTile = (c, body, size = 48, solid = false) => {
  const id = `pt${iconIds++}`;
  return `<svg width="${size}" height="${size}" viewBox="0 0 48 48" aria-hidden="true">
    <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset=".45" stop-color="${solid ? c.tint : '#ffffff'}"/><stop offset="1" stop-color="${solid ? c.pill : c.tint}"/></linearGradient>
      <radialGradient id="${id}s"><stop offset="0" stop-color="#1e2a3b" stop-opacity=".24"/><stop offset="1" stop-color="#1e2a3b" stop-opacity="0"/></radialGradient></defs>
    <rect width="48" height="48" fill="url(#${id})"/>${body(`url(#${id}s)`)}</svg>`;
};
// A point and the way along a curve of one cubic segment, at t from 0 to 1.
const bend = (p, t) => { const u = 1 - t; return [0, 1].map(k => u * u * u * p[0][k] + 3 * u * u * t * p[1][k] + 3 * u * t * t * p[2][k] + t * t * t * p[3][k]); };
const angleAlong = (p, t) => { const [x, y] = bend(p, t), [x2, y2] = bend(p, t + 0.01); return Math.atan2(x - x2, y2 - y) * 180 / Math.PI; };

// Din plan: the road to kortklar, which sweeps up to the finish flag. The stretch driven is green, light
// where it begins and deeper up to the learner's car, which stands where the learner is.
const PLAN_ROAD = [[0, 44], [22, 46], [13, 19], [32.4, 16]];
const planIcon = share => { const g = greenAt(share), id = `pr${iconIds++}`; return partTile(g, shadow => {
  const at = clamp(share, 0.18, 0.78), [x, y] = bend(PLAN_ROAD, at);
  const d = `M${PLAN_ROAD[0]} C${PLAN_ROAD[1]} ${PLAN_ROAD[2]} ${PLAN_ROAD[3]}`;
  const driven = Array.from({ length: 41 }, (_, i) => i / 40).filter(t => t <= at)
    .map((t, i) => { const [px, py] = bend(PLAN_ROAD, t); return `${i ? 'L' : 'M'}${n(px)} ${n(py)}`; }).join('');
  const flag = [0, 1, 2].flatMap(r => [0, 1, 2, 3].map(c => `<rect x="${n(35.4 + c * 2.4)}" y="${n(3.4 + r * 2.3)}" width="2.4" height="2.3" fill="${(r + c) % 2 ? '#ffffff' : g.ink}"/>`)).join('');
  return `<defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${PLAN_ROAD[0][0]}" y1="${PLAN_ROAD[0][1]}" x2="${n(x)}" y2="${n(y)}">
      <stop offset="0" stop-color="${ROAD_START}"/><stop offset="1" stop-color="${g.road}"/></linearGradient></defs>
    <path d="${d}" fill="none" stroke="#d5ebdc" stroke-width="9"/>
    <path d="${driven}" fill="none" stroke="url(#${id})" stroke-width="9"/>
    <path d="${d}" fill="none" stroke="#ffffff" stroke-width="1" stroke-dasharray="2.4 2.4"/>
    <ellipse cx="35.4" cy="17.2" rx="3.6" ry="1.1" fill="${shadow}"/>
    <path d="M35.4 17V3.4" stroke="${g.ink}" stroke-width="1.4" stroke-linecap="round"/>
    ${flag}<rect x="35.4" y="3.4" width="9.6" height="6.9" fill="none" stroke="${g.ink}" stroke-width=".6"/>
    ${car(x, y, angleAlong(PLAN_ROAD, at), 0.42, SKY)}`;
}); };

// Prov: an answer sheet with two questions answered, and the stopwatch of the 50 minutes.
const examIcon = (size = 48) => partTile(PART.exam, shadow => `
    <ellipse cx="21" cy="42.6" rx="14" ry="2.4" fill="${shadow}"/>
    <g transform="rotate(-5 21 24)">
      <rect x="8.5" y="6.5" width="25" height="33" rx="3.5" fill="#ffffff" stroke="${PART.exam.pill}" stroke-width="1.2"/>
      <rect x="12.5" y="10" width="11" height="2.2" rx="1.1" fill="${PART.exam.ink}"/>
      ${[0, 1, 2].map(i => `<circle cx="14.2" cy="${n(18.2 + i * 6.8)}" r="2.2" fill="${i < 2 ? PART.exam.ink : '#ffffff'}" stroke="${PART.exam.ink}" stroke-width="1.1"/>
        <rect x="18.6" y="${n(17.1 + i * 6.8)}" width="${[10, 8, 9][i]}" height="2.2" rx="1.1" fill="${PART.exam.line}"/>`).join('')}
    </g>
    <ellipse cx="35.4" cy="44.6" rx="7.6" ry="1.6" fill="${shadow}"/>
    <rect x="33.8" y="24.4" width="3.2" height="3.4" rx="1" fill="${PART.exam.ink}"/>
    <circle cx="35.4" cy="36" r="8.4" fill="#ffffff" stroke="${PART.exam.ink}" stroke-width="2.2"/>
    <path d="M35.4 30.3A5.7 5.7 0 0 1 40.34 38.85" fill="none" stroke="${PART.exam.line}" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M35.4 36V31.9" stroke="${PART.exam.ink}" stroke-width="1.7" stroke-linecap="round"/>
    <circle cx="35.4" cy="36" r="1.4" fill="${PART.exam.ink}"/>`, size);

// Simulator: a situation seen from above, as the simulator shows it, in the simulator's colours. The learner's
// car is coral, and the other road users are grey.
const CORAL_CAR = ['#fbd5c7', '#f2ad97', '#df8466', '#93402b'];
const GREY_CAR = ['#e3e7ec', '#bec6d0', '#939dab', '#4a5568'];
// The roads are coral on a white tile, and white on a coral one.
const SIM_ICON = {
  // Turordning: two cars meet at a crossroads, and the one from the right goes first.
  crossroads: (road, dash) => `<path d="M16 0H32V48H16ZM0 16H48V32H0Z" fill="${road}"/>
    <path d="M24 0V13M24 35V48M0 24H13M35 24H48" stroke="${dash}" stroke-width="1.1" stroke-dasharray="2.6 2.6"/>
    ${car(28, 41.4, 180, 0.5, CORAL_CAR)}${car(41.4, 20, 90, 0.5, GREY_CAR)}`,
  // Beslut: the light turns yellow just before the stop line.
  light: (road, dash) => `<path d="M14 0H30V48H14Z" fill="${road}"/>
    <path d="M22 0V48" stroke="${dash}" stroke-width="1.1" stroke-dasharray="2.6 2.6"/>
    <rect x="22.8" y="19" width="6.4" height="1.8" fill="${dash}"/>
    <rect x="37.4" y="19" width="1.8" height="18" rx=".9" fill="#7d8592"/>
    <rect x="33.8" y="4" width="9" height="17.4" rx="2.8" fill="#3d4757"/>
    <circle cx="38.3" cy="8.4" r="2" fill="#8c6767"/><circle cx="38.3" cy="12.7" r="2.3" fill="#f5b84a"/><circle cx="38.3" cy="17" r="2" fill="#62786a"/>
    <circle cx="38.3" cy="12.7" r="3.6" fill="#f5b84a" opacity=".22"/>
    ${car(26, 35, 180, 0.5, CORAL_CAR)}`,
  // Stoppsträcka: a walker steps out on the crossing in front of the car.
  crossing: (road, dash) => `<path d="M12 0H32V48H12Z" fill="${road}"/>
    <path d="M22 0V9M22 23V48" stroke="${dash}" stroke-width="1.1" stroke-dasharray="2.6 2.6"/>
    ${[0, 1, 2, 3, 4].map(i => `<rect x="${n(13.4 + i * 3.8)}" y="11" width="2.2" height="10" rx=".6" fill="${dash}"/>`).join('')}
    <circle cx="36.6" cy="11.2" r="2.1" fill="${PART.sim.ink}"/>
    <path d="M36.6 13.6L35.4 19M36.6 13.6L38.6 18.6M35.4 19L33.8 22.4M35.4 19L36.8 22.6M36.2 15.4L33.8 16.6M36.4 15.4L38.8 15.2"
      stroke="${PART.sim.ink}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
    ${car(27, 37, 180, 0.5, CORAL_CAR)}`,
};
const simIcon = (kind = 'crossroads', size = 48, solid = false) =>
  partTile(PART.sim, () => SIM_ICON[kind](solid ? '#ffffff' : '#f6d9ce', solid ? PART.sim.line : '#ffffff'), size, solid);

// The window on the situation of the day on the simulator's page: the crossroads, wide, with a few trees.
const wideCrossroads = (w, h) => `<svg class="scene" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true">
    <rect width="${w}" height="${h}" fill="#dfecdb"/>
    ${[[34, 24, 13], [58, 16, 9], [300, 112, 12], [324, 102, 8], [36, 112, 10]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#c6dfc4"/>`).join('')}
    <rect x="${w / 2 + 40}" y="0" width="44" height="${h}" fill="#dde4ed"/><rect x="0" y="${h / 2 - 22}" width="${w}" height="44" fill="#dde4ed"/>
    <path d="M${w / 2 + 62} 0V${h / 2 - 28}M${w / 2 + 62} ${h / 2 + 28}V${h}M0 ${h / 2}H${w / 2 + 34}M${w / 2 + 90} ${h / 2}H${w}" stroke="#ffffff" stroke-width="1.8" stroke-dasharray="7 6"/>
    ${car(w / 2 + 73, h - 14, 180, 1.05)}${car(w - 52, h / 2 - 11, 90, 1.05, SAND)}</svg>`;

// The signs, in the colours of Swedish signs: one for each group on the page of road signs, and
// väjningsplikt for the door.
const SIGN = {
  warning: () => '<path d="M20 4.6Q21.4 2.4 22.8 4.6L39 32.4Q40.2 34.8 37.6 34.8H5.4Q2.8 34.8 4 32.4Z" fill="#d9443f" transform="translate(-1.4 0)"/><path d="M20 11.6L33.2 31H6.8Z" fill="#f7d04a"/><rect x="18.7" y="16.4" width="2.6" height="8.6" rx="1.2" fill="#1e2a3b"/><circle cx="20" cy="28" r="1.6" fill="#1e2a3b"/>',
  giveWay: () => '<path d="M3 5.5Q3 3 5.6 3H34.4Q37 3 35.6 5.3L21.6 34Q20 36.5 18.4 34L4.4 5.3Q3 3 3 5.5Z" fill="#d9443f"/><path d="M10.4 8H29.6L20 28.4Z" fill="#f7d04a"/>',
  limit: () => '<circle cx="20" cy="20" r="17" fill="#d9443f"/><circle cx="20" cy="20" r="12.4" fill="#f7d04a"/><text x="20" y="24.8" text-anchor="middle" font-family="Readex" font-weight="600" font-size="13" fill="#1e2a3b">50</text>',
  ahead: () => '<circle cx="20" cy="20" r="17" fill="#2f6fb5"/><path d="M20 9L27 17H22.4V30H17.6V17H13Z" fill="#ffffff"/>',
  parking: () => '<rect x="3" y="3" width="34" height="34" rx="5" fill="#2f6fb5"/><text x="20" y="28.6" text-anchor="middle" font-family="Readex" font-weight="600" font-size="22" fill="#ffffff">P</text>',
  direction: () => '<rect x="1" y="8" width="38" height="24" rx="4" fill="#2f6fb5"/><path d="M28 13.2L35 20L28 26.8V22.4H24V17.6H28Z" fill="#ffffff"/><rect x="5.5" y="14" width="14" height="3" rx="1.5" fill="#ffffff"/><rect x="5.5" y="22.4" width="10" height="3" rx="1.5" fill="#ffffff"/>',
  plate: () => '<rect x="2" y="11" width="36" height="18" rx="3" fill="#f7d04a" stroke="#1e2a3b" stroke-width="1.4"/><text x="20" y="24.4" text-anchor="middle" font-family="Readex" font-weight="600" font-size="11" fill="#1e2a3b">300 m</text>',
  marking: () => '<rect x="1" y="5" width="38" height="30" rx="5" fill="#8e98a6"/><path d="M20 7V33" stroke="#ffffff" stroke-width="2.4" stroke-dasharray="5 4"/><path d="M5 30L12 30M28 30L35 30" stroke="#ffffff" stroke-width="2.4"/>',
};
const sign = (kind, size = 40) => `<svg width="${size}" height="${size}" viewBox="0 0 40 40" aria-hidden="true">${SIGN[kind]()}</svg>`;
// Vägmärken: the sign of väjningsplikt on its post, in the colours of Swedish signs.
const signsIcon = (size = 48) => partTile(PART.signs, shadow => `
    <ellipse cx="24" cy="44.4" rx="6.6" ry="1.6" fill="${shadow}"/>
    <rect x="22.9" y="22" width="2.2" height="22.4" rx="1" fill="#a3abb6"/>
    <g transform="translate(7.4 4.6) scale(.83)" opacity=".16"><path d="M3 5.5Q3 3 5.6 3H34.4Q37 3 35.6 5.3L21.6 34Q20 36.5 18.4 34L4.4 5.3Q3 3 3 5.5Z" fill="#1e2a3b"/></g>
    <g transform="translate(7.4 3.4) scale(.83)">${SIGN.giveWay()}</g>`, size);

// Övningskörning: the steering wheel, with its rim, its three spokes and the hub, in Övningskörning's blue.
const driveIcon = (size = 48) => partTile(PART.drive, shadow => `
    <ellipse cx="24" cy="44" rx="12.6" ry="2" fill="${shadow}"/>
    <circle cx="24" cy="23.4" r="15.2" fill="none" stroke="${PART.drive.ink}" stroke-width="4.4"/>
    <path d="M12.4 15.2A15.2 15.2 0 0 1 35.6 15.2" fill="none" stroke="#ffffff" stroke-opacity=".34" stroke-width="1.1" stroke-linecap="round"/>
    <circle cx="24" cy="23.4" r="12.3" fill="none" stroke="${PART.drive.pill}" stroke-width="1.1"/>
    <rect x="9.6" y="21.6" width="9.8" height="4.2" rx="2.1" fill="${PART.drive.ink}"/>
    <rect x="28.6" y="21.6" width="9.8" height="4.2" rx="2.1" fill="${PART.drive.ink}"/>
    <rect x="21.9" y="28" width="4.2" height="9.6" rx="2.1" fill="${PART.drive.ink}"/>
    <rect x="17" y="17.6" width="14" height="12.2" rx="4.6" fill="${PART.drive.line}" stroke="${PART.drive.ink}" stroke-width="2"/>
    <rect x="21" y="21.8" width="6" height="2.2" rx="1.1" fill="#ffffff" opacity=".7"/>`, size);

// A recorded drive on a small map: the streets in white on a soft ground, the route in Övningskörning's
// blue from its start, and a ringed dot at each place on it that becomes a situation.
const routeMap = (size = 96) => `<svg class="map" width="${size}" height="${size}" viewBox="0 0 96 96" aria-hidden="true">
    <rect width="96" height="96" fill="#eceee8"/>
    <rect x="58" y="28" width="18" height="24" rx="3" fill="#dcebd8"/><rect x="0" y="64" width="14" height="16" rx="3" fill="#dcebd8"/>
    <path d="M0 22H96M0 58H96M0 86H96M18 0V96M52 0V96M82 0V96" stroke="#ffffff" stroke-width="5"/>
    <circle cx="52" cy="58" r="6.5" fill="none" stroke="#ffffff" stroke-width="5"/>
    <path d="M18 92V58H45.5M52 51.5V22H82V6" fill="none" stroke="${PART.drive.ink}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M45.5 58A6.5 6.5 0 0 1 52 51.5" fill="none" stroke="${PART.drive.ink}" stroke-width="3" stroke-linecap="round"/>
    ${[[18, 58], [52, 58], [52, 22], [82, 22]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.6" fill="#ffffff" stroke="${PART.drive.ink}" stroke-width="1.8"/>`).join('')}
    <circle cx="18" cy="91" r="4.2" fill="${PART.drive.ink}" stroke="#ffffff" stroke-width="1.5"/><circle cx="82" cy="7" r="4.2" fill="${PART.drive.ink}" stroke="#ffffff" stroke-width="1.5"/></svg>`;

// ---------------------------------------------------------------- Home

// Where the learner stands: the plan's green with the wave's contour lines, and the card in its ring. A tap
// opens Progress (S16), a page of Din plan.
const scoreCard = ({ who, ring: done, label, big = '', main = '', small = '' }, g) => `<div class="hcard score" style="background:${g.pill}">${topo(230, 104, mixHex(g.pill, g.line, 0.5))}
    <div class="say"><div class="slabel" style="color:${g.ink}">${label}</div>${big ? `<div class="big">${big}</div>` : ''}${main ? `<div class="main">${main}</div>` : ''}${small ? `<div class="small">${small}</div>` : ''}</div>
    <div class="ringbox">${ring(cardOf(who), 80, done, 'rgba(255, 255, 255, .8)')}</div></div>`;

// A door to a part: its drawing, its name, a line made for the learner, on the part's colours `c`.
const door = (c, art, line) => `<div class="door" style="background:${c.tint}">
    <div class="art">${art}</div>
    <div class="txt"><div class="name">${c.name}</div><div class="line">${line}</div></div>${chevron(c.ink)}</div>`;

// The plan's next step, just over Börja, which starts it. Its label has the plan's green.
const nextCard = ({ title, meta, why }, g) => `<div class="hcard white nextcard">
    <div class="nhead"><span class="nlabel" style="color:${g.ink}">Nästa steg</span><span class="nmeta">${meta}</span></div>
    <div class="nt">${title}</div><div class="nwhy">${why}</div></div>`;

const homePage = (L, g = greenAt(L.share)) => `<div class="home">
    ${settingsButton}
    <div class="hello">Hej ${L.who.name}</div><div class="hello-sub">${L.sub}</div>
    ${scoreCard({ who: L.who, ...L.score }, g)}
    <div class="doors">
      ${door(g, planIcon(L.share), L.doors.plan)}
      ${door(PART.exam, examIcon(), L.doors.exam)}
      ${door(PART.sim, simIcon(L.doors.scene), L.doors.sim)}
      ${door(PART.signs, signsIcon(), L.doors.signs)}
      ${door(PART.drive, driveIcon(), L.doors.drive)}
    </div></div>
  ${nextCard(L.next, g)}`;

const NOAH = {
  who: LEARNERS.noah, sub: 'Inget prov bokat än', share: 0,
  score: { ring: 0, label: 'Här står du', main: 'Din första bild kommer efter 20&nbsp;frågor.' },
  doors: { plan: `${MOMENT_COUNT} moment, ett i taget`, exam: '70 frågor på 50 minuter', sim: 'Dagens: Vem kör först?', scene: 'crossroads',
    signs: 'Alla skyltar och vad de betyder', drive: 'Välj vad ni ska öva' },
  next: { title: 'Vägmärken', meta: '10 frågor · ca 8 min', why: 'Vi börjar med skyltarna. De finns i hela provet.' },
  today: 'Idag 0 av 15 min',
};
const ELIN_READY = 9;
const ELIN = {
  who: LEARNERS.elin, sub: '47 dagar till provet', share: ELIN_READY / MOMENT_COUNT,
  score: { ring: 0.72, label: 'Om provet vore idag', big: '47 av 65', small: 'Gränsen är 52' },
  doors: { plan: 'Kortklar runt 20 januari', exam: 'Senast 44 av 65 · nästa 8 jan', sim: 'Dagens: Vem kör först?', scene: 'crossroads',
    signs: '12 skyltar att öva igen', drive: 'Öva på gårdagens rutt' },
  next: { title: 'Väjningsplikt', meta: '12 frågor · ca 10 min', why: 'Du kan svaret, men inte regeln än.' },
  today: 'Idag 0 av 15 min',
};
const AMINA = {
  who: LEARNERS.amina, sub: '10 dagar till provet', share: 26 / MOMENT_COUNT,
  score: { ring: 0.92, label: 'Om provet vore idag', big: '7 av 10', small: 'gånger skulle du klara det' },
  doors: { plan: 'Kortklar runt 27 december', exam: 'Nästa prov imorgon', sim: 'Dagens: Hinner du stanna?', scene: 'crossing',
    signs: 'Alla skyltar och vad de betyder', drive: 'Inför lektionen: Mörker' },
  next: { title: 'Det du missade i provet', meta: '10 frågor · ca 8 min', why: 'Mest Fordonskännedom, från dagens prov.' },
  today: 'Idag 50 av 60 min',
};

// Home's foot: Börja, and how far today's plan has come.
const homeFoot = today => ({ labels: [['Börja', 1]], quiet: [['centre', 1, 0, `<span class="today">${today}</span>`]] });
const homeScreen = L => `<div class="phone">
    <div class="layer">${homePage(L)}</div>
    <div class="gb"></div>${footer(homeFoot(L.today))}${statusBar}</div>`;

// ---------------------------------------------------------------- the pages of the parts

// A page of a part: the back button, the part's name in the tag of its colour next to it, a title of one
// line, the page, and the page's own button where every screen has it. The button keeps the app's blue on
// every page, so that what to do now always looks the same.
const partScreen = (c, body, button) => `<div class="phone">
    <div class="layer"><div class="part">${body}</div></div>
    <div class="footfade"></div>
    <div class="round">${icon('arrow-left', 24, 'var(--text)')}</div><div class="crumb">${partPill(c)}</div>
    <div class="gb"></div>${footer({ labels: [[button, 1]] })}${statusBar}</div>`;
const heading = (title, sub) => `<div class="ptitle">${title}</div><div class="psub">${sub}</div>`;
// A row that opens a page of the part.
const prow = ({ art = '', name, line }) => `<div class="prow${art ? ' with-art' : ''}">${art ? `<div class="art">${art}</div>` : ''}
    <div class="txt"><div class="name">${name}</div><div class="line">${line}</div></div>${chevron('var(--muted)')}</div>`;

// S32 Din plan: the plan moment by moment, as a road on the plan's green. The moments that are ready lie
// behind in the strong green of progress, the car stands at the moment of now, and the next moments come
// with the names of their areas.
const PLAN_AHEAD = [['rules', 'Korsningar'], ['rules', 'Rondeller'], ['safety', 'Se risker i tid'], ['rules', 'Signaler'], ['safety', 'Mörker']];
const planPage = (g = greenAt(ELIN.share)) => `${heading('Kortklar runt 20 januari', `${ELIN_READY} av ${MOMENT_COUNT} moment är klara.`)}
    <div class="tiles">${[['Alla moment', `${MOMENT_COUNT} i fem områden`], ['Framsteg', '47 av 65 idag'], ['Mina misstag', '14 frågor'], ['Sparade frågor', '6 frågor']]
      .map(([name, line]) => `<div class="tile"><b>${name}</b><span>${line}</span></div>`).join('')}</div>
    <div class="hcard planfield" style="background:${g.tint}"><div class="plroad" style="--dash:${g.line}"><div class="band"></div>
      <div class="driven" style="background:linear-gradient(${ROAD_START}, ${g.road})"></div>
      <div class="stop done"><span class="dot" style="background:${g.road}"></span><span class="sname"><b>${ELIN_READY} moment</b> klara</span></div>
      <div class="stop now"><svg class="carat" width="28" height="40" viewBox="0 0 28 40" aria-hidden="true">${car(14, 20, 0, 0.95)}</svg>
        <div class="nowcard" style="border-color:${g.ink}"><div class="nhead"><span class="nlabel" style="color:${g.ink}">Nu</span><span class="nmeta">12 frågor · ca 10 min</span></div>
          <div class="nt">Väjningsplikt</div><div class="area">${AREA.rules.name}</div></div></div>
      ${PLAN_AHEAD.map(([area, name]) => `<div class="stop"><span class="dot" style="background:#ffffff;border-color:${g.line}"></span>
        <span class="sname">${name}<small>${AREA[area].name}</small></span></div>`).join('')}
    </div></div>`;

// S33 Prov: whole exams as the real test, the learner's own test day, and the exams done.
const examPage = () => `${heading('Som det riktiga provet', '70 frågor på 50 minuter. Du klarar det med 52 rätt av 65.')}
    <div class="hcard pad examhero" style="background:${PART.exam.tint}"><div class="art">${examIcon(56)}</div>
      <div class="hl" style="color:${PART.exam.ink}">Ditt prov</div><div class="big">5 februari</div>
      <div class="meta">Om 47 dagar. Planen säger till när det är dags för hela prov, runt 8&nbsp;januari.</div></div>
    <div class="sec2">Mina prov</div>
    ${prow({ name: '15 december', line: '44 av 65 på 41 minuter' })}
    <div class="sec2">Efter provet</div>
    ${prow({ name: 'Mitt riktiga prov', line: 'Berätta hur det gick' })}`;

// S34 Simulator: the situation of the day on top, and the three kinds of situation under it.
const simPage = () => `${heading('Du väljer, bilarna kör', 'En situation tar en minut. Sedan ser du vad som hände och varför.')}
    <div class="hcard simhero" style="background:${PART.sim.tint}">${wideCrossroads(353, 112)}
      <div class="say"><div class="hl" style="color:${PART.sim.ink}">Dagens situation</div><div class="t">Vem kör först?</div><div class="meta">Högerregeln · 1 min</div></div></div>
    ${prow({ art: simIcon('crossroads', 40, true), name: 'Turordning', line: 'Korsningar och rondeller' })}
    ${prow({ art: simIcon('light', 40, true), name: 'Beslut', line: 'Köra, vänta eller stanna' })}
    ${prow({ art: simIcon('crossing', 40, true), name: 'Stoppsträcka', line: 'Hinner du stanna?' })}
    ${prow({ name: 'Mina resultat', line: '6 situationer, 4 rätt på första försöket' })}`;

// S18 Vägmärken: the signs in their groups, each group with a sign of its own.
const SIGN_GROUPS = [['Varning', 'warning'], ['Väjningsplikt', 'giveWay'], ['Förbud', 'limit'], ['Påbud', 'ahead'],
  ['Anvisning', 'parking'], ['Vägvisning', 'direction'], ['Tilläggstavlor', 'plate'], ['Vägmarkeringar', 'marking']];
const signsPage = () => `${heading('Vad skylten säger', 'Vad varje skylt betyder och var den står.')}
    <div class="hcard pad signhero" style="background:${PART.signs.tint}"><div class="missed">${['giveWay', 'limit', 'warning', 'ahead'].map(k => sign(k, 30)).join('')}</div>
      <div class="hl" style="color:${PART.signs.ink}">Att öva igen</div><div class="big">12 skyltar</div>
      <div class="meta">De du svarade fel på. Öva skyltar tar dem först.</div></div>
    <div class="sgrid">${SIGN_GROUPS.map(([name, kind]) => `<div class="stile">${sign(kind)}<b>${name}</b></div>`).join('')}</div>`;

// S35 Övningskörning: the last recorded drive (D-149): the learner recorded the route and the driving,
// and the app compared them with the map and made questions from them. Then the kinds of lesson to
// prepare for the next one, and the recording of the next drive.
const LESSONS = [['Manövrering', 6], ['Stad', 9], ['Landsväg', 5], ['Motorväg', 4], ['Mörker', 3], ['Halkbanan', 3]];
const drivePage = () => `${heading('Öva på det ni kör', 'Före lektionen det som gäller där, och efter den rutten ni körde.')}
    <div class="hcard drivecard" style="background:${PART.drive.tint}">${routeMap(88)}<div class="dtext">
      <span class="hl" style="color:${PART.drive.ink}">Igår, 34 minuter</span><b>Mest defensiv körning</b><span>Två hårda inbromsningar</span><span>Sex frågor från rutten</span></div></div>
    <div class="sec2">Inför nästa lektion</div>
    <div class="lgrid">${LESSONS.map(([name, count]) => `<div class="ltile"><b>${name}</b><span>${count} moment</span></div>`).join('')}</div>
    ${prow({ name: 'Spela in nästa körning', line: 'Starta innan du kör iväg' })}`;

const HUB = {
  noah: () => homeScreen(NOAH),
  elin: () => homeScreen(ELIN),
  amina: () => homeScreen(AMINA),
  plan: () => partScreen(greenAt(ELIN.share), planPage(), 'Börja'),
  exam: () => partScreen(PART.exam, examPage(), 'Starta ett helt prov'),
  sim: () => partScreen(PART.sim, simPage(), 'Börja'),
  signs: () => partScreen(PART.signs, signsPage(), 'Öva skyltar'),
  drive: () => partScreen(PART.drive, drivePage(), 'Öva på rutten'),
};
