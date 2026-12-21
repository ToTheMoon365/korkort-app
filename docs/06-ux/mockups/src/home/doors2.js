// The doors of Home redrawn so that they flow with the head and the foot that the PO chose on 2026-12-21:
// proposals asked for the same day. Three ways: a mosaic in the parts' colours (A), the same mosaic on white
// cards that float as the ring's collar and the foot do (B), and all six parts as rows of one white card
// (C). In the mosaics, Din plan is a wide card with the road of the plan across it, the car where the
// learner is and the finish flag at its end; four parts stand two by two; Övningskörning closes the mosaic
// as wide as Din plan opens it. Loads after heads.js and icons2.js.

const handleOf = c => `<span class="handle" style="background:${c.pill}">${icon('chevron-right', 18, c.ink, 2.4)}</span>`;

// Din plan as a wide card: the road runs from where the plan begins at the left, under the words, and rises
// to the finish flag at the right. Green behind the car, deeper up to it, and white ahead.
const PLAN_HERO_ROAD = [[-14, 100], [110, 116], [212, 60], [316, 86]];
const planHero = (L, g, white = false) => {
  const id = `ph${ic2++}`, p = PLAN_HERO_ROAD, at = clamp(L.share, 0.06, 0.94), [x, y] = bend(p, at), d = cubic(p);
  const driven = Array.from({ length: 61 }, (_, i) => i / 60).filter(t => t <= at)
    .map((t, i) => { const [px, py] = bend(p, t); return `${i ? 'L' : 'M'}${n(px)} ${n(py)}`; }).join('') + ` L${n(x)} ${n(y)}`;
  const flag = 'M321 58.6C324.8 56.6 328.6 60.2 334 58V69.2C328.6 71.4 324.8 67.8 321 69.8Z';
  return `<div class="bhero span2${white ? ' white' : ''}" style="${white ? '' : `background:${g.tint}`}">
    <svg class="hroad" width="353" height="116" viewBox="0 0 353 116" aria-hidden="true">
      <defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${p[0][0]}" y1="0" x2="${n(x)}" y2="0">
          <stop offset="0" stop-color="${ROAD_START}"/><stop offset="1" stop-color="${g.road}"/></linearGradient>
        <pattern id="${id}c" width="5" height="5" patternUnits="userSpaceOnUse" x="321" y="58"><rect width="5" height="5" fill="#ffffff"/>
          <rect width="2.5" height="2.5" fill="${g.ink}"/><rect x="2.5" y="2.5" width="2.5" height="2.5" fill="${g.ink}"/></pattern>
        <radialGradient id="${id}s"><stop offset="0" stop-color="#1e2a3b" stop-opacity=".22"/><stop offset="1" stop-color="#1e2a3b" stop-opacity="0"/></radialGradient></defs>
      <path d="${d}" transform="translate(.8 2.2)" fill="none" stroke="#1e2a3b" stroke-opacity=".08" stroke-width="19"/>
      <path d="${d}" fill="none" stroke="${lighter(g.line, white ? 0.6 : 0.4)}" stroke-width="19"/>
      <path d="${d}" fill="none" stroke="#ffffff" stroke-width="15"/>
      <path d="${driven}" fill="none" stroke="url(#${id})" stroke-width="15"/>
      <path d="${d}" fill="none" stroke="${lighter(g.line, 0.15)}" stroke-width="1.4" stroke-dasharray="6 6"/>
      <path d="${driven}" fill="none" stroke="#ffffff" stroke-width="1.4" stroke-dasharray="6 6"/>
      <ellipse cx="320" cy="88" rx="7" ry="2" fill="url(#${id}s)"/>
      <path d="M320 88V57" stroke="${darker(g.ink, 0.1)}" stroke-width="2" stroke-linecap="round"/>
      <path d="${flag}" fill="url(#${id}c)" stroke="${g.ink}" stroke-width=".7" stroke-linejoin="round"/>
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
const rowsCard = (L, g) => `<div class="rowscard">${[
  cardRow(g, planIcon2(L.share, 46, true), L.doors.plan),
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
const DOORS2 = {
  now: () => screenB(ELIN_B),
  colour: () => screenDoors('colour'),
  white: () => screenDoors('white'),
  rows: () => screenDoors('rows'),
};
