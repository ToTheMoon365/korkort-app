// The doors of Home redrawn so that they flow with the head and the foot that the PO chose on 2026-12-21:
// proposals asked for the same day. Three ways: a mosaic in the parts' colours (A), the same mosaic on white
// cards that float as the ring's collar and the foot do (B), and all six parts as rows of one white card
// (C). In the mosaics, Din plan is a wide card with the road of the plan across it, the car where the
// learner is and the finish flag at its end; four parts stand two by two; Övningskörning closes the mosaic
// as wide as Din plan opens it. Loads after heads.js and icons2.js.

const handleOf = c => `<span class="handle" style="background:${c.pill}">${icon('chevron-right', 18, c.ink, 2.4)}</span>`;

// Din plan as a wide card: the road runs from where the plan begins at the left, under the words, and rises
// to the finish flag at the right. The road ahead of the car is asphalt in a light black with darker
// edges, and the road the learner has driven turns green, with the white centre line along all of it; the
// flag is black and white (the PO, 2026-12-21).
const ROAD_EDGE = '#43484f', ROAD_ASPHALT = '#565b62', FLAG_INK = '#1b1f24', ROAD_GREEN = ['#46b06d', '#1f8a45'], ROAD_GREEN_EDGE = '#17663a';
const PLAN_HERO_ROAD = [[-14, 100], [110, 116], [212, 60], [316, 86]];
// A new learner's car stands whole at the start of the road, with no green behind it.
const planHero = (L, g, white = false) => {
  const id = `ph${ic2++}`, p = PLAN_HERO_ROAD, at = clamp(L.share, 0.1, 0.94), [x, y] = bend(p, at), d = cubic(p);
  const driven = L.share > 0 ? Array.from({ length: 61 }, (_, i) => i / 60).filter(t => t <= at)
    .map((t, i) => { const [px, py] = bend(p, t); return `${i ? 'L' : 'M'}${n(px)} ${n(py)}`; }).join('') + ` L${n(x)} ${n(y)}` : 'M0 0';
  const flag = 'M321 58.6C324.8 56.6 328.6 60.2 334 58V69.2C328.6 71.4 324.8 67.8 321 69.8Z';
  return `<div class="bhero span2${white ? ' white' : ''}" style="${white ? '' : `background:${g.tint}`}">
    <svg class="hroad" width="353" height="116" viewBox="0 0 353 116" aria-hidden="true">
      <defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${p[0][0]}" y1="0" x2="${n(x)}" y2="0">
          <stop offset="0" stop-color="${ROAD_GREEN[0]}"/><stop offset="1" stop-color="${ROAD_GREEN[1]}"/></linearGradient>
        <pattern id="${id}c" width="5" height="5" patternUnits="userSpaceOnUse" x="321" y="58"><rect width="5" height="5" fill="#ffffff"/>
          <rect width="2.5" height="2.5" fill="${FLAG_INK}"/><rect x="2.5" y="2.5" width="2.5" height="2.5" fill="${FLAG_INK}"/></pattern>
        <radialGradient id="${id}s"><stop offset="0" stop-color="#1e2a3b" stop-opacity=".22"/><stop offset="1" stop-color="#1e2a3b" stop-opacity="0"/></radialGradient></defs>
      <path d="${d}" transform="translate(.8 2.4)" fill="none" stroke="#1e2a3b" stroke-opacity=".12" stroke-width="20"/>
      <path d="${d}" fill="none" stroke="${ROAD_EDGE}" stroke-width="20"/>
      <path d="${d}" fill="none" stroke="${ROAD_ASPHALT}" stroke-width="15.6"/>
      <path d="${driven}" fill="none" stroke="${ROAD_GREEN_EDGE}" stroke-width="20"/>
      <path d="${driven}" fill="none" stroke="url(#${id})" stroke-width="15.6"/>
      <path d="${d}" fill="none" stroke="#ffffff" stroke-width="1.5" stroke-dasharray="6 6"/>
      <ellipse cx="320" cy="88" rx="7" ry="2" fill="url(#${id}s)"/>
      <path d="M320 88V57" stroke="${FLAG_INK}" stroke-width="2" stroke-linecap="round"/>
      <path d="${flag}" fill="url(#${id}c)" stroke="${FLAG_INK}" stroke-width=".8" stroke-linejoin="round"/>
      ${car(x, y, angleAlong(p, at), 0.92, SKY)}</svg>
    <div class="bname">${g.name}</div><div class="bline">${L.doors.plan}</div>${handleOf(g)}</div>`;
};
// A part as a tile of the mosaic: its drawing, the handle, its name and a line of up to two rows.
const bentoTile = (c, art, line, white = false) => `<div class="btile${white ? ' white' : ''}" style="${white ? '' : `background:${c.tint}`}">
    <div class="art2">${art}</div>${handleOf(c)}<div class="bname">${c.name}</div><div class="bline">${line}</div></div>`;
// The wide card that closes the mosaic, a door as before.
const bentoWide = (c, art, line, white = false) => `<div class="door hx-door bwide span2${white ? ' white' : ''}" style="${white ? '' : `background:${c.tint}`}">
    <div class="art2">${art}</div><div class="txt"><div class="name">${c.name}</div><div class="line">${line}</div></div>${handleOf(c)}</div>`;
const bento = (L, g, white = false) => `<div class="bento">
    ${planHero(L, g, white)}
    ${bentoTile(PART.book, bookIcon2(52, white), L.doors.book, white)}
    ${bentoTile(PART.exam, examIcon2(52, white), L.doors.exam, white)}
    ${bentoTile(PART.sim, simIcon2(52, white), L.doors.sim, white)}
    ${bentoTile(PART.signs, signsIcon2(52, white), L.doors.signs, white)}
    ${bentoWide(PART.drive, driveIcon2(52, white), L.doors.drive, white)}</div>`;

// C: the six parts as rows of one white card, each with its drawing on a tile in the part's colour, its
// name, its line and a chevron in the part's ink, with a hairline between the rows.
const cardRow = (c, art, line) => `<div class="crow"><div class="art3">${art}</div>
    <div class="txt"><div class="name">${c.name}</div><div class="line">${line}</div></div>
    <span class="cchev">${icon('chevron-right', 20, c.ink, 2.2)}</span></div>`;
// Din plan stands over the card as wide as in B (the PO, 2026-12-21). The card never ends just at the foot:
// at rest it runs on under the sheet, and scrolled to its end it stands 16 dp over the sheet.
const rowsCard = (L, g) => `<div class="cplan">${planHero(L, g, true)}</div><div class="rowscard">${[
  cardRow(PART.book, bookIcon2(46, true), L.doors.book),
  cardRow(PART.exam, examIcon2(46, true), L.doors.exam),
  cardRow(PART.sim, simIcon2(46, true), L.doors.sim),
  cardRow(PART.signs, signsIcon2(46, true), L.doors.signs),
  cardRow(PART.drive, driveIcon2(46, true), L.doors.drive),
].join('<div class="hair"></div>')}</div>`;

const DOORS_OF = { colour: (L, g) => bento(L, g), white: (L, g) => bento(L, g, true), rows: rowsCard };
const screenDoors = (kind, L = ELIN_B, scroll = 0) => {
  const g = greenAt(L.share);
  return `<div class="phone"><div class="layer">${headB(L, scroll)}
    <div class="home" style="top:${DOORS_B - scroll}px">${DOORS_OF[kind](L, g)}</div></div>
    ${footSheet(L, g)}<div class="gb"></div>${statusBar}</div>`;
};
// The end of each way's scroll: its doors' bottom 16 dp over the sheet, whose top stands at 652 for Elin.
const DOORS_END = { white: DOORS_B + 116 + 12 + 150 + 12 + 150 + 12 + 76 + 16 - 652, rows: DOORS_B + 116 + 12 + 5 * 66 + 4 + 12 + 16 - 652 };
const DOORS2 = {
  now: () => screenB(ELIN_B),
  colour: () => screenDoors('colour'),
  white: () => screenDoors('white'),
  rows: () => screenDoors('rows'),
  whiteEnd: () => screenDoors('white', ELIN_B, DOORS_END.white),
  rowsEnd: () => screenDoors('rows', ELIN_B, DOORS_END.rows),
  whiteAmina: () => screenDoors('white', AMINA_NOW),
  rowsAmina: () => screenDoors('rows', AMINA_NOW),
};

// ---------------------------------------------------------------- C, the way that the PO chose

// The PO chose C on 2026-12-21 and kept B in case of a change. The same day the PO added a door, Övning,
// where the learner practises many questions, sees their strong and weak test areas, and gets ready for
// Prov, and set the order of the parts under Din plan: what to learn first, then what to practise, then
// what to test and try. Boken is named Teorikunskap, as the PO proposed, because the name says what the
// part holds, where a book could be the driving school's book.
const THEORY = { ...PART.book, name: 'Teorikunskap' };
const PARTS_IN_ORDER = [[THEORY, bookIcon2, 'book'], [PART.signs, signsIcon2, 'signs'], [PART.practice, practiceIcon2, 'practice'],
  [PART.exam, examIcon2, 'exam'], [PART.sim, simIcon2, 'sim'], [PART.drive, driveIcon2, 'drive']];
// Övning's line names the test area where the learner is weakest now, which is also the area whose moments
// Din plan gives first (D-155), and before 20 answers what the part finds.
const withPractice = (L, practice, book = L.doors.book) => ({ ...L, doors: { ...L.doors, practice, book } });
const NOAH_C = withPractice(NOAH_NOW, 'Hitta dina starka och svaga sidor', 'Lektioner med bilder och ljud');
const ELIN_C = withPractice(ELIN_B, 'Svagast just nu: Trafikregler');
const AMINA_C = withPractice(AMINA_NOW, 'Svagast just nu: Trafiksäkerhet');

const rowsCardC = (L, g) => `<div class="cplan">${planHero(L, g, true)}</div><div class="rowscard">${PARTS_IN_ORDER
  .map(([c, art, key]) => cardRow(c, art(46, true, c), L.doors[key])).join('<div class="hair"></div>')}</div>`;
// B, kept: the six parts as tiles three rows of two under Din plan, in the same order.
const bentoKept = (L, g) => `<div class="bento">${planHero(L, g, true)}${PARTS_IN_ORDER
  .map(([c, art, key]) => bentoTile(c, art(52, true, c), L.doors[key], true)).join('')}</div>`;
DOORS_OF.c = rowsCardC;
DOORS_OF.bKept = bentoKept;
DOORS_END.c = DOORS_B + 116 + 12 + 6 * 66 + 5 + 12 + 16 - 652;
DOORS_END.bKept = DOORS_B + 116 + 12 + 3 * 150 + 2 * 12 + 16 - 652;
const DOORS_C = {
  noah: () => screenDoors('c', NOAH_C),
  elin: () => screenDoors('c', ELIN_C),
  elinEnd: () => screenDoors('c', ELIN_C, DOORS_END.c),
  amina: () => screenDoors('c', AMINA_C),
  bElin: () => screenDoors('bKept', ELIN_C),
  bElinEnd: () => screenDoors('bKept', ELIN_C, DOORS_END.bKept),
};

// C with the head as a slim bar (headBar in heads.js): the doors pass under the bar. Noah's next step has
// a title of two lines, so his sheet stands 26 dp higher and Home scrolls 26 dp further.
const screenBar = (L, scroll = 0) => {
  const g = greenAt(L.share);
  return `<div class="phone"><div class="layer"><div class="home" style="top:${DOORS_B - scroll}px">${rowsCardC(L, g)}</div>${headBar(L, scroll)}</div>
    ${footSheet(L, g)}<div class="gb"></div>${statusBar}</div>`;
};
const DOORS_BAR = {
  elin: () => screenBar(ELIN_C),
  elinHalf: () => screenBar(ELIN_C, BAR_COLLAPSE / 2),
  elinEnd: () => screenBar(ELIN_C, DOORS_END.c),
  aminaEnd: () => screenBar(AMINA_C, DOORS_END.c),
  noahEnd: () => screenBar(NOAH_C, DOORS_END.c + 26),
};
