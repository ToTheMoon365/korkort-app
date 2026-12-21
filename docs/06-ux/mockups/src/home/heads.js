// Draws Home (S01) with a head, the doors and a foot that each have a shape of their own: proposals that
// the PO asked for on 2026-12-21 after testing the built Home on the phone. Home was too rectangular, a
// column of rounded boxes of one width, so the eye could not see where the head ends, where the doors are
// and where the foot begins. Here the head hangs from the top edge of the screen in the plan's green, the
// doors stay as they are on milk white, and the foot stands on the bottom edge as a white sheet. Three
// heads: the brand's wave (A), an arc with the learner's ring on its edge (B), and a road with the car
// where the learner is in the plan (C). Shown for Elin, a week in, with the texts of the built app. Loads
// after home.js, whose pieces it uses.

const ELIN_NOW = {
  ...ELIN,
  score: { ring: 0.71, value: 46, of: 'av 65', big: '46 av 65', small: 'Trolig poäng 42–50 · gräns 52' },
  doors: { plan: `${ELIN_READY} av ${MOMENT_COUNT} moment förstådda`, book: '15 förstådda, 3 att läsa igen',
    exam: '70 frågor på 50 minuter', sim: 'Trafiksituationer att lösa', scene: 'crossroads',
    signs: 'Alla skyltar och vad de betyder', drive: 'Inför nästa körlektion' },
  next: { title: 'Väjningsplikt och högerregeln', meta: '4 frågor · ca 6 min', why: 'Nästa moment i planen.' },
};

// The point of a cubic segment `p` whose x is `x`, found by halving: the edges run one way across.
const pointAtX = (p, x) => {
  let lo = 0, hi = 1;
  const rising = bend(p, 1)[0] > bend(p, 0)[0];
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if ((bend(p, mid)[0] < x) === rising) lo = mid; else hi = mid;
  }
  return bend(p, (lo + hi) / 2);
};
const cubic = p => `M${p[0]} C${p[1]} ${p[2]} ${p[3]}`;

// The colours of a head: its field, a shade lighter at the top so that the field has depth without a
// second colour, the contour lines, and the ink of the lines under the greeting. In the plan's green (A,
// C), or in the blue of the brand's wave, as the tour and the sign-in have it (B, the PO, 2026-12-21), so
// that Din plan's door is the only green. Dark text has 6.6 to 1 on the blue, and the blue ink 5.3 to 1.
const headGreen = g => ({ top: mixHex(g.pill, g.tint, 0.55), bottom: g.pill, line: mixHex(g.pill, g.line, 0.55), ink: g.ink, track: g.pill });
const HEAD_BLUE = { top: '#8db3de', bottom: '#8db3de', line: '#a9c7e8', ink: '#1b3a60', track: '#d6e4f4' };
let headIds = 0;
const headField = (path, c, h, topo = true) => {
  const id = `hx${headIds++}`;
  return `<svg class="hfield" width="${PW}" height="${h}" viewBox="0 0 ${PW} ${h}" aria-hidden="true">
    <defs><linearGradient id="${id}g" x1="0" y1="0" x2=".35" y2="1"><stop offset="0" stop-color="${c.top}"/><stop offset="1" stop-color="${c.bottom}"/></linearGradient>
      <clipPath id="${id}c"><path d="${path}"/></clipPath>
      <linearGradient id="${id}f" x1="0" y1="0" x2="1" y2="0"><stop offset=".34" stop-color="#fff" stop-opacity="0"/><stop offset=".66" stop-color="#fff"/></linearGradient>
      <mask id="${id}m"><rect width="${PW}" height="${h}" fill="url(#${id}f)"/></mask></defs>
    <path d="${path}" fill="url(#${id}g)"/>
    ${topo ? `<g clip-path="url(#${id}c)"><path d="${TOPO}" fill="none" stroke="${c.line}" stroke-width="1.3" mask="url(#${id}m)"/></g>` : ''}</svg>`;
};

// What the head says, the same in each proposal: the greeting, the days to the test, the likely score as
// one big number with the points it is out of, and the range with the pass mark. The secondary lines take
// the plan's deep green, so that the text belongs to the field it stands on.
const headWords = (L, c) => `<div class="hello">Hej ${L.who.name}</div>
  <div class="days" style="color:${c.ink}">${L.sub}</div>
  <div class="score"><b>${L.score.value}</b><span style="color:${c.ink}">${L.score.of}</span></div>
  <div class="range" style="color:${c.ink}">${L.score.small}</div>`;
const headGear = '<div class="round gear">' + icon('settings', 22, 'var(--text)') + '</div>';
const RING_AT = [281, 76];
const headRing = (L, [x, y] = RING_AT, track = 'rgba(255, 255, 255, .8)') =>
  `<div class="ringat" style="left:${x}px;top:${y}px">${ring(cardOf(L.who), 92, L.score.ring, track)}</div>`;

// A: the brand's wave, as the tour and the sign-in draw it, pressed to the height of the head: deep under
// the words, high under the ring.
const WAVE_HEAD = (() => {
  const x = v => n(v * PW / 390), y = v => n(186 + (v - 210) * 0.477);
  return `M0 0 H${PW} V${y(226)} C${x(352)} ${y(248)} ${x(318)} ${y(210)} ${x(264)} ${y(210)} C${x(196)} ${y(210)} ${x(166)} ${y(298)} ${x(96)} ${y(298)} C${x(52)} ${y(298)} ${x(22)} ${y(274)} 0 ${y(258)} Z`;
})();
const headWave = (L, g) => { const c = headGreen(g); return `<div class="hx">${headField(WAVE_HEAD, c, 236)}${headWords(L, c)}${headRing(L)}${headGear}</div>`; };

// B: one arc that rises to the right, and the ring with the learner's card on its edge, on a white collar
// that floats over the edge, so that the learner's card holds the head and the doors together.
const ARC_EDGE = [[PW, 136], [296, 146], [168, 216], [0, 218]];
const ARC_HEAD = `M0 0 H${PW} V${ARC_EDGE[0][1]} C${ARC_EDGE[1]} ${ARC_EDGE[2]} ${ARC_EDGE[3]} Z`;
const ARC_RING = (() => { const [, y] = pointAtX(ARC_EDGE, 322); return [322, n(y)]; })();
const headArc = (L, g, c = headGreen(g)) => {
  const [cx, cy] = ARC_RING;
  return `<div class="hx">${headField(ARC_HEAD, c, 236)}${headWords(L, c)}
    <div class="collar" style="left:${cx - 51}px;top:${cy - 51}px"></div>
    ${headRing(L, [cx - 46, cy - 46], c.track)}${headGear}</div>`;
};

// C: the head ends in a road, which runs from where the plan begins on the left to kortklar beyond the
// right edge. The stretch driven is green up to the car, light where the plan began and deeper at the car,
// and the road ahead is white. The road takes the place of the contour lines.
const ROAD_HEAD = [[-24, 186], [110, 226], [262, 160], [PW + 24, 196]];
const headRoad = (L, g) => {
  const id = `hr${headIds++}`, at = clamp(L.share, 0.06, 0.94);
  const p = ROAD_HEAD, down = q => q.map(([x, y]) => [x, y + 22]);
  const v = down(p);
  const field = `M-24 0 H${PW + 24} V${v[3][1]} C${v[2]} ${v[1]} ${v[0]} Z`;
  const [cx, cy] = bend(p, at);
  const driven = Array.from({ length: 61 }, (_, i) => i / 60).filter(t => t <= at)
    .map((t, i) => { const [x, y] = bend(p, t); return `${i ? 'L' : 'M'}${n(x)} ${n(y)}`; }).join('') + ` L${n(cx)} ${n(cy)}`;
  const c = headGreen(g);
  return `<div class="hx">${headField(field, c, 236, false)}
    <svg class="hfield" width="${PW}" height="236" viewBox="0 0 ${PW} 236" aria-hidden="true">
      <defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${p[0][0]}" y1="0" x2="${n(cx)}" y2="0">
        <stop offset="0" stop-color="${ROAD_START}"/><stop offset="1" stop-color="${g.road}"/></linearGradient>
        <filter id="${id}s" x="-10%" y="-50%" width="120%" height="200%"><feDropShadow dx="0" dy="1.5" stdDeviation="1.5" flood-color="#1e2a3b" flood-opacity=".14"/></filter></defs>
      <path d="${cubic(p)}" fill="none" stroke="#ffffff" stroke-width="22" filter="url(#${id}s)"/>
      <path d="${driven}" fill="none" stroke="url(#${id})" stroke-width="22"/>
      <path d="${cubic(p)}" fill="none" stroke="${mixHex(g.pill, g.line, 0.7)}" stroke-width="1.6" stroke-dasharray="7 7"/>
      <path d="${driven}" fill="none" stroke="#ffffff" stroke-width="1.6" stroke-dasharray="7 7"/>
      ${car(cx, cy, angleAlong(p, at), 1.04, SKY)}</svg>
    ${headWords(L, c)}${headRing(L)}${headGear}</div>`;
};

// The doors as they are, on milk white. Each opens its part with a round handle in the part's colour.
const doorWithHandle = (c, art, line) => `<div class="door hx-door" style="background:${c.tint}">
    <div class="art">${art}</div>
    <div class="txt"><div class="name">${c.name}</div><div class="line">${line}</div></div>
    <span class="handle" style="background:${c.pill}">${icon('chevron-right', 18, c.ink, 2.4)}</span></div>`;
const headDoors = (L, g, top) => `<div class="home" style="top:${top}px"><div class="doors">
    ${doorWithHandle(g, planIcon(L.share), L.doors.plan)}
    ${doorWithHandle(PART.book, bookIcon(), L.doors.book)}
    ${doorWithHandle(PART.exam, examIcon(), L.doors.exam)}
    ${doorWithHandle(PART.sim, simIcon(L.doors.scene), L.doors.sim)}
    ${doorWithHandle(PART.signs, signsIcon(), L.doors.signs)}
    ${doorWithHandle(PART.drive, driveIcon(), L.doors.drive)}</div></div>`;

// The foot: one white sheet on the bottom edge, with round corners only at its top and a soft shadow
// upwards, so that the doors pass under it. The next step lies on the sheet itself, over Börja.
const footSheet = (L, g) => `<div class="fsheet">
    <div class="nhead"><span class="nlabel" style="color:${g.ink}">Nästa steg</span><span class="nmeta">${L.next.meta}</span></div>
    <div class="nt">${L.next.title}</div><div class="nwhy">${L.next.why}</div>
    <div class="btn"><span>Börja</span></div></div>`;

// Home as WP-060 built it: the card within the margins, the doors, and the next step in a card over Börja.
const footToday = (L, g) => `<div class="tfade"></div><div class="tfoot">${nextCardBody(L.next, g)}<div class="btn"><span>Börja</span></div></div>`;
const nextCardBody = ({ title, meta, why }, g) => `<div class="hcard white nextcard">
    <div class="nhead"><span class="nlabel" style="color:${g.ink}">Nästa steg</span><span class="nmeta">${meta}</span></div>
    <div class="nt">${title}</div><div class="nwhy">${why}</div></div>`;

const DOORS_AT = { wave: 242, arc: 230, road: 236 };
const headScreen = (kind, L = ELIN_NOW) => {
  const g = greenOf(L);
  if (kind === 'today') {
    return `<div class="phone"><div class="layer">${homePage(L, 0, g)}</div>${footToday(L, g)}<div class="gb"></div>${statusBar}</div>`;
  }
  const head = { wave: headWave, arc: headArc, road: headRoad, arcBlue: (l, gg) => headArc(l, gg, HEAD_BLUE) }[kind];
  return `<div class="phone"><div class="layer">${head(L, g)}${headDoors(L, g, DOORS_AT[kind] ?? DOORS_AT.arc)}</div>
    ${footSheet(L, g)}<div class="gb"></div>${statusBar}</div>`;
};
const HEADS = {
  today: () => headScreen('today'),
  wave: () => headScreen('wave'),
  arc: () => headScreen('arc'),
  road: () => headScreen('road'),
  arcBlue: () => headScreen('arcBlue'),
};

// ---------------------------------------------------------------- B, the head that the PO chose

// The PO chose B on 2026-12-21, with the head in the blue of the brand's wave, and asked for a premium
// feel in everything, even the icons. The learners of the sheet: Noah at the first start, Elin a week in,
// and Amina ten days before her test, with the texts of the built app.
const NOAH_NOW = {
  ...NOAH, score: { ring: 0, mark: 52 / 65, first: 'Din första bild kommer efter 20 frågor.' },
  doors: { plan: `${MOMENT_COUNT} moment, ett i taget`, book: 'Teorin, med bilder och ljud', exam: '70 frågor på 50 minuter',
    sim: 'Trafiksituationer att lösa', signs: 'Alla skyltar och vad de betyder', drive: 'Inför nästa körlektion' },
  next: { title: PLAN[0].name, meta: '4 frågor · ca 3 min', why: 'Här börjar planen.' },
};
const ELIN_B = { ...ELIN_NOW, score: { ...ELIN_NOW.score, mark: 52 / 65 } };
const AMINA_NOW = {
  ...AMINA, share: 50 / MOMENT_COUNT,
  score: { ring: 56 / 65, mark: 52 / 65, value: 56, of: 'av 65', small: 'Trolig poäng 53–59 · gräns 52' },
  doors: { plan: `50 av ${MOMENT_COUNT} moment förstådda`, book: '44 förstådda, 2 att läsa igen', exam: '70 frågor på 50 minuter',
    sim: 'Trafiksituationer att lösa', signs: 'Alla skyltar och vad de betyder', drive: 'Inför nästa körlektion' },
  next: { title: 'Mörkerkörning', meta: '4 frågor · ca 5 min', why: 'Kontrollen visade en lucka. Läs igen.' },
};

// The ring round the learner's card, with the pass mark as a small dot on its track: the green fills
// towards the likely score, and passes the dot when the likely score passes the mark.
const ringWithMark = (card, size, done, track, mark, ink) => {
  const c = size / 2, r = c - RING_LINE / 2 - 1, a = mark * 2 * Math.PI - Math.PI / 2;
  const [x, y] = [c + r * Math.cos(a), c + r * Math.sin(a)];
  return ring(card, size, done, track).replace(/<\/svg>\s*$/, `<circle cx="${n(x)}" cy="${n(y)}" r="4.2" fill="${done >= mark ? '#16a34a' : ink}" stroke="#ffffff" stroke-width="1.8"/></svg>`);
};

// When Home scrolls, the head goes up with the doors, and its words, the ring and the gear fade out over
// the first 64 dp, so that only the blue edge stays at the top, under the status bar, and no half-faded
// word stays there when Home can scroll no further.
const headB = (L, scroll = 0) => {
  const c = HEAD_BLUE, [cx, cy] = ARC_RING, s = L.score, o = () => `opacity:${n(clamp(1 - scroll / 64))}`;
  const words = `<div class="hello" style="${o(34)}">Hej ${L.who.name}</div><div class="days" style="color:${c.ink};${o(70)}">${L.sub}</div>
    ${s.first ? `<div class="first" style="${o(100)}">${s.first}</div>` : `<div class="score" style="${o(98)}"><b>${s.value}</b><span style="color:${c.ink}">${s.of}</span></div>
    <div class="range" style="color:${c.ink};${o(148)}">${s.small}</div>`}`;
  return `<div class="hx" style="top:${-scroll}px">${headField(ARC_HEAD, c, 236)}${words}
    <div style="${o(cy - 51)}"><div class="collar" style="left:${cx - 51}px;top:${cy - 51}px"></div>
    <div class="ringat" style="left:${cx - 46}px;top:${cy - 46}px">${ringWithMark(cardOf(L.who), 92, s.ring, c.track, s.mark, c.ink)}</div></div>
    <div style="${o(32)}">${headGear}</div></div>`;
};
const doorB = (c, art, line) => `<div class="door hx-door" style="background:${c.tint}">
    <div class="art2">${art}</div>
    <div class="txt"><div class="name">${c.name}</div><div class="line">${line}</div></div>
    <span class="handle" style="background:${c.pill}">${icon('chevron-right', 18, c.ink, 2.4)}</span></div>`;
const DOORS_B = 240;
const doorsB = (L, g, scroll = 0) => `<div class="home" style="top:${DOORS_B - scroll}px"><div class="doors">
    ${doorB(g, planIcon2(L.share), L.doors.plan)}
    ${doorB(PART.book, bookIcon2(), L.doors.book)}
    ${doorB(PART.exam, examIcon2(), L.doors.exam)}
    ${doorB(PART.sim, simIcon2(), L.doors.sim)}
    ${doorB(PART.signs, signsIcon2(), L.doors.signs)}
    ${doorB(PART.drive, driveIcon2(), L.doors.drive)}</div></div>`;
// Home scrolled to its last door: the head goes up with the doors, and the status bar gets milk white
// under it once the head has gone.
const B_END = DOORS_B + 6 * 76 + 5 * 12 + 16 - (852 - 200);
const screenB = (L, scroll = 0) => {
  const g = greenAt(L.share);
  return `<div class="phone"><div class="layer">${headB(L, scroll)}${doorsB(L, g, scroll)}</div>
    ${footSheet(L, g)}<div class="gb"></div>${statusBar}</div>`;
};
const HOME_B = {
  elin: () => screenB(ELIN_B),
  elinEnd: () => screenB(ELIN_B, B_END),
  noah: () => screenB(NOAH_NOW),
  amina: () => screenB(AMINA_NOW),
};

// ---------------------------------------------------------------- the head as a slim bar

// The head pressed to a slim bar when Home scrolls, which the PO asked to try on 2026-12-21, so that the
// learner's card in its ring and the likely score stay in sight. Over the first 136 dp of the scroll the
// arc presses to a band of one line in the same blue, whose edge keeps a little of the arc's rise, and its
// left end goes up with the doors, so nothing jumps. The ring goes up into the band and shrinks to 36 dp,
// beside the settings button, and the likely score goes up and shrinks to the line of the band. The
// greeting, the days to the test and the range fade out over the first 54 dp, because the band has room
// for the standing only. The doors pass under the band, which casts a soft shadow on them. Scrolled to its
// end, Din plan stands 13 dp under the band, about as far as the cards stand from each other.
const ARC_BAR = [[PW, 78], [296, 79], [168, 81.5], [0, 82]];
const BAR_COLLAPSE = 136, BAR_RING = [305, 48], BAR_RING_SCALE = 40 / 102;
const headBar = (L, scroll = 0) => {
  const t = clamp(scroll / BAR_COLLAPSE), c = HEAD_BLUE, s = L.score, at = (a, b) => n(lerp(a, b, t));
  const edge = ARC_EDGE.map(([x, y], i) => [at(x, ARC_BAR[i][0]), at(y, ARC_BAR[i][1])]);
  const path = `M0 0 H${PW} V${edge[0][1]} C${edge[1]} ${edge[2]} ${edge[3]} Z`;
  const gone = `opacity:${n(clamp(1 - t * 2.5))}`, top = at(98, 30);
  const words = `<div class="hello" style="top:${n(34 - scroll)}px;${gone}">Hej ${L.who.name}</div>
    <div class="days" style="top:${n(70 - scroll)}px;color:${c.ink};${gone}">${L.sub}</div>
    ${s.first ? `<div class="first" style="top:${at(102, 28)}px;font-size:${at(18, 15)}px;line-height:${at(24, 20)}px;width:${at(236, 240)}px">${s.first}</div>`
    : `<div class="score" style="top:${top}px"><b style="font-size:${at(44, 26)}px;line-height:${at(50, 32)}px">${s.value}</b><span style="color:${c.ink};font-size:${at(17, 15)}px">${s.of}</span></div>
    <div class="range" style="top:${n(top + lerp(50, 32, t))}px;color:${c.ink};${gone}">${s.small}</div>`}`;
  const [rx, ry] = [lerp(ARC_RING[0], BAR_RING[0], t), lerp(ARC_RING[1], BAR_RING[1], t)];
  return `<div class="hx" style="filter:drop-shadow(0 6px 14px rgba(30, 42, 59, ${n(0.1 * t)}))">${headField(path, c, 236)}${words}
    <div style="position:absolute;left:${n(rx - 51)}px;top:${n(ry - 51)}px;width:102px;height:102px;transform:scale(${at(1, BAR_RING_SCALE)})">
      <div class="collar" style="left:0;top:0"></div>
      <div class="ringat" style="left:5px;top:5px">${ringWithMark(cardOf(L.who), 92, s.ring, c.track, s.mark, c.ink)}</div></div>
    <div style="position:absolute;left:0;top:${at(0, -4)}px;width:${PW}px">${headGear}</div></div>`;
};
