// The drawings of the parts, a second version with more depth (the PO, 2026-12-21: premium in everything,
// even the icons). The same six things as the first version in home.js, so that a learner who knows the
// doors knows them again. Light falls from the top left: each thing is lighter at its top, darker at its
// foot, and has a soft shadow under it. Each lies on a tile that is white at its top and takes the part's
// tint at its foot, with a light edge along its top, and the tile floats over its door on a soft shadow.
// Drawn by hand on a grid of 48 in the part's own colours, and shown at 52 dp. Loads after home.js.

let ic2 = 0;
// On a white card the tile takes the part's tint all through (`solid`), so that the part's colour shows.
const tile2 = (c, body, size = 52, solid = false) => {
  const id = `t2_${ic2++}`;
  return `<svg width="${size}" height="${size}" viewBox="0 0 48 48" aria-hidden="true" style="display:block">
    <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset=".38" stop-color="${solid ? c.tint : '#ffffff'}"/><stop offset="1" stop-color="${solid ? c.pill : c.tint}"/></linearGradient>
      <radialGradient id="${id}s"><stop offset="0" stop-color="#1e2a3b" stop-opacity=".24"/><stop offset=".6" stop-color="#1e2a3b" stop-opacity=".08"/><stop offset="1" stop-color="#1e2a3b" stop-opacity="0"/></radialGradient>
      <linearGradient id="${id}e" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="#ffffff" stop-opacity="0"/></linearGradient></defs>
    <rect width="48" height="48" fill="url(#${id})"/>
    ${body(`url(#${id}s)`, id)}
    <rect x=".5" y=".5" width="47" height="47" rx="12.4" fill="none" stroke="url(#${id}e)" stroke-width="1"/></svg>`;
};
const lighter = (hex, k) => mixHex(hex, '#ffffff', k);
const darker = (hex, k) => mixHex(hex, '#000000', k);

// Din plan: the road to provklar, which sweeps up to the finish flag. The stretch driven is green, light where
// the plan begins and deeper up to the learner's car; the road ahead is white with dashes in the plan's
// green. The road has an edge and a shadow, so it lies on the ground, and the flag waves.
const PLAN2_ROAD = [[-2, 45], [22, 47.4], [11.6, 20.4], [31.4, 16.6]];
const planIcon2 = (share, size = 52, solid = false) => { const g = greenAt(share); return tile2(g, (shadow, id) => {
  const at = clamp(share, 0.2, 0.8), [x, y] = bend(PLAN2_ROAD, at);
  const d = `M${PLAN2_ROAD[0]} C${PLAN2_ROAD[1]} ${PLAN2_ROAD[2]} ${PLAN2_ROAD[3]}`;
  const driven = Array.from({ length: 41 }, (_, i) => i / 40).filter(t => t <= at)
    .map((t, i) => { const [px, py] = bend(PLAN2_ROAD, t); return `${i ? 'L' : 'M'}${n(px)} ${n(py)}`; }).join('') + ` L${n(x)} ${n(y)}`;
  return `<defs>
      <linearGradient id="${id}r" gradientUnits="userSpaceOnUse" x1="${PLAN2_ROAD[0][0]}" y1="${PLAN2_ROAD[0][1]}" x2="${n(x)}" y2="${n(y)}">
        <stop offset="0" stop-color="${ROAD_START}"/><stop offset="1" stop-color="${g.road}"/></linearGradient>
      <pattern id="${id}c" width="4.4" height="4.4" patternUnits="userSpaceOnUse" x="36" y="3"><rect width="4.4" height="4.4" fill="#ffffff"/>
        <rect width="2.2" height="2.2" fill="${g.ink}"/><rect x="2.2" y="2.2" width="2.2" height="2.2" fill="${g.ink}"/></pattern>
      <linearGradient id="${id}f" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffffff" stop-opacity="0"/><stop offset=".5" stop-color="#ffffff" stop-opacity=".28"/><stop offset="1" stop-color="#1e2a3b" stop-opacity=".12"/></linearGradient></defs>
    <path d="${d}" transform="translate(.6 1.6)" fill="none" stroke="#1e2a3b" stroke-opacity=".09" stroke-width="11"/>
    <path d="${d}" fill="none" stroke="${lighter(g.line, 0.45)}" stroke-width="11"/>
    <path d="${d}" fill="none" stroke="#ffffff" stroke-width="8.4"/>
    <path d="${driven}" fill="none" stroke="url(#${id}r)" stroke-width="8.4"/>
    <path d="${d}" fill="none" stroke="${lighter(g.line, 0.2)}" stroke-width="1" stroke-dasharray="2.4 2.4"/>
    <path d="${driven}" fill="none" stroke="#ffffff" stroke-width="1" stroke-dasharray="2.4 2.4"/>
    <ellipse cx="36" cy="18.2" rx="4.2" ry="1.3" fill="${shadow}"/>
    <path d="M36 18V3.4" stroke="${darker(g.ink, 0.1)}" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M36.7 3.8C39.1 2.5 41.6 4.8 45.2 3.4V10.6C41.6 12 39.1 9.7 36.7 11Z" fill="url(#${id}c)"/>
    <path d="M36.7 3.8C39.1 2.5 41.6 4.8 45.2 3.4V10.6C41.6 12 39.1 9.7 36.7 11Z" fill="url(#${id}f)" stroke="${g.ink}" stroke-width=".5" stroke-linejoin="round"/>
    ${car(x, y, angleAlong(PLAN2_ROAD, at), 0.5, SKY)}`;
}, size, solid); };

// Boken: an open book with its ribbon. The cover shows under the pages, and each page has the edges of the
// pages under it. The left page has lines of text, and the right page a small picture of a road, because
// each lesson explains with pictures of its own (D-152).
const bookIcon2 = (size = 52, solid = false, c = PART.book) => tile2(c, (shadow, id) => `<defs>
    <linearGradient id="${id}l" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#e4e2d4"/><stop offset=".32" stop-color="#ffffff"/></linearGradient>
    <linearGradient id="${id}r" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#e4e2d4"/><stop offset=".32" stop-color="#ffffff"/></linearGradient>
    <linearGradient id="${id}k" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${lighter(c.ink, 0.22)}"/><stop offset="1" stop-color="${darker(c.ink, 0.08)}"/></linearGradient>
    <linearGradient id="${id}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.line}"/><stop offset="1" stop-color="${mixHex(c.line, c.ink, 0.45)}"/></linearGradient></defs>
    <ellipse cx="24" cy="43.8" rx="19.4" ry="2.4" fill="${shadow}"/>
    <path d="M24 19.2C18.6 16 10.2 15.6 3 16.8V40C10.2 39 18.6 39.4 24 42.6C29.4 39.4 37.8 39 45 40V16.8C37.8 15.6 29.4 16 24 19.2Z" fill="url(#${id}k)"/>
    <path d="M24 17.6C18.8 14.4 11 13.9 4.6 14.9V38.4C11 37.5 18.8 37.9 24 41.1Z" fill="#e8e5d7"/>
    <path d="M24 17.6C29.2 14.4 37 13.9 43.4 14.9V38.4C37 37.5 29.2 37.9 24 41.1Z" fill="#e8e5d7"/>
    <path d="M24 16.6C18.9 13.3 11.3 12.8 5.3 13.8V37.4C11.3 36.6 18.9 37 24 40.2Z" fill="#f2f0e6"/>
    <path d="M24 16.6C29.1 13.3 36.7 12.8 42.7 13.8V37.4C36.7 36.6 29.1 37 24 40.2Z" fill="#f2f0e6"/>
    <path d="M24 16C19 12.6 11.6 12 6 13V36.6C11.6 35.8 19 36.4 24 39.6Z" fill="url(#${id}l)"/>
    <path d="M24 16C29 12.6 36.4 12 42 13V36.6C36.4 35.8 29 36.4 24 39.6Z" fill="url(#${id}r)"/>
    <path d="M24 16V39.6" stroke="${c.pill}" stroke-width="1"/>
    ${[0, 1, 2, 3].map(i => `<path d="M9.4 ${n(19 + i * 4.3)}C12.8 ${n(18.5 + i * 4.3)} 16.4 ${n(18.8 + i * 4.3)} ${[20.4, 20.4, 19.2, 15.4][i]} ${n(20.2 + i * 4.3)}" stroke="${c.line}" stroke-width="1.6" stroke-linecap="round" fill="none"/>`).join('')}
    <path d="M27.4 18.8C30.8 17.2 34.6 16.8 38.6 17.2V28C34.6 27.6 30.8 28 27.4 29.6Z" fill="${c.tint}" stroke="${c.pill}" stroke-width=".8"/>
    <path d="M29.2 29.2C31 26.2 33.6 22.8 36.6 17.2" stroke="#ffffff" stroke-width="3" fill="none"/>
    <path d="M29.2 29.2C31 26.2 33.6 22.8 36.6 17.2" stroke="${c.line}" stroke-width=".7" stroke-dasharray="1.4 1.4" fill="none"/>
    <path d="M27.6 33.4C31 32.1 34.6 31.7 38.4 32" stroke="${c.line}" stroke-width="1.6" stroke-linecap="round" fill="none"/>
    <path d="M31.2 8.8V22.8L33.1 21.1L35 22.8V8.8Z" fill="url(#${id}b)"/>
    <path d="M31.2 8.8H35" stroke="${darker(c.ink, 0.1)}" stroke-width=".8"/>`, size, solid);

// Prov: an answer sheet with two questions answered, and the stopwatch of the 50 minutes. The sheet lies a
// little turned on its own shadow, and the stopwatch has a rim that catches the light at its top.
const examIcon2 = (size = 52, solid = false) => { const c = PART.exam; return tile2(c, (shadow, id) => `<defs>
    <linearGradient id="${id}p" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#f3f0fb"/></linearGradient>
    <linearGradient id="${id}w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${lighter(c.ink, 0.28)}"/><stop offset="1" stop-color="${darker(c.ink, 0.06)}"/></linearGradient>
    <radialGradient id="${id}f" cx=".38" cy=".32" r=".85"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#ece6fa"/></radialGradient></defs>
    <ellipse cx="20" cy="43" rx="13.4" ry="2.2" fill="${shadow}"/>
    <g transform="rotate(-5 21 24)">
      <rect x="9.3" y="7.9" width="25" height="33" rx="3.5" fill="#1e2a3b" opacity=".08"/>
      <rect x="8.5" y="6.5" width="25" height="33" rx="3.5" fill="url(#${id}p)" stroke="${c.pill}" stroke-width="1"/>
      <rect x="12.5" y="10" width="11" height="2.2" rx="1.1" fill="${c.ink}"/>
      ${[0, 1, 2].map(i => `<circle cx="14.2" cy="${n(18.2 + i * 6.8)}" r="2.2" fill="${i < 2 ? c.ink : '#ffffff'}" stroke="${c.ink}" stroke-width="1.1"/>
        <rect x="18.6" y="${n(17.1 + i * 6.8)}" width="${[10, 8, 9][i]}" height="2.2" rx="1.1" fill="${c.line}"/>`).join('')}
    </g>
    <ellipse cx="35.6" cy="45" rx="8.2" ry="1.7" fill="${shadow}"/>
    <rect x="33.8" y="23.8" width="3.4" height="3.8" rx="1.1" fill="url(#${id}w)"/>
    <rect x="41" y="26.6" width="3" height="2.6" rx="1" fill="url(#${id}w)" transform="rotate(42 42.5 27.9)"/>
    <circle cx="35.5" cy="36" r="8.6" fill="url(#${id}f)" stroke="url(#${id}w)" stroke-width="2.4"/>
    <path d="M29.6 31.4A8.6 8.6 0 0 1 35.5 27.4" fill="none" stroke="#ffffff" stroke-opacity=".55" stroke-width=".9" stroke-linecap="round"/>
    <path d="M35.5 30.2A5.8 5.8 0 0 1 40.52 38.9" fill="none" stroke="${c.line}" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M35.5 36V31.9" stroke="${c.ink}" stroke-width="1.7" stroke-linecap="round"/>
    <circle cx="35.5" cy="36" r="1.5" fill="${c.ink}"/>`, size, solid); };

// Simulator: two cars meet at a crossroads, seen from above as the simulator shows it. The learner's car is
// coral and turns left, along its path as a soft ribbon, and the grey car from the right goes first. The
// roads have a soft edge, so they lie in the ground.
const simIcon2 = (size = 52, solid = false) => { const c = PART.sim; return tile2(c, (shadow, id) => `<defs>
    <linearGradient id="${id}a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fae4db"/><stop offset="1" stop-color="#f4d3c6"/></linearGradient></defs>
    <path d="M16 0H32V48H16ZM0 16H48V32H0Z" fill="url(#${id}a)"/>
    <path d="M16 0V16H0M32 0V16H48M16 48V32H0M32 48V32H48" fill="none" stroke="${lighter(c.line, 0.35)}" stroke-width=".8"/>
    <path d="M24 0V13M24 35V48M0 24H13M35 24H48" stroke="#ffffff" stroke-width="1.1" stroke-dasharray="2.6 2.6"/>
    <path d="M28 46V31.6C28 24.6 24.4 20 17.4 20H2" fill="none" stroke="${c.line}" stroke-opacity=".42" stroke-width="5.2" stroke-linecap="round" stroke-linejoin="round"/>
    ${car(28, 40.6, 180, 0.52, CORAL_CAR)}${car(41.2, 20, 90, 0.52, GREY_CAR)}`, size, solid); };

// Vägmärken: the sign of väjningsplikt on its post, in the colours of Swedish signs. The sign has a light edge
// along its top and its shadow on the tile, and the post is round, light in its middle.
const GIVE_WAY_OUTER = 'M3 5.5Q3 3 5.6 3H34.4Q37 3 35.6 5.3L21.6 34Q20 36.5 18.4 34L4.4 5.3Q3 3 3 5.5Z';
const GIVE_WAY_INNER = 'M10.4 8H29.6L20 28.4Z';
const signsIcon2 = (size = 52, solid = false) => tile2(PART.signs, (shadow, id) => `<defs>
    <linearGradient id="${id}p" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#a7afba"/><stop offset=".45" stop-color="#e9ecf0"/><stop offset="1" stop-color="#8f98a5"/></linearGradient>
    <linearGradient id="${id}r" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e4544e"/><stop offset="1" stop-color="#c8392f"/></linearGradient>
    <linearGradient id="${id}y" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fadb63"/><stop offset="1" stop-color="#f1c33a"/></linearGradient>
    <linearGradient id="${id}h" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff" stop-opacity=".55"/><stop offset=".35" stop-color="#ffffff" stop-opacity="0"/></linearGradient></defs>
    <ellipse cx="24" cy="44.6" rx="7.4" ry="1.7" fill="${shadow}"/>
    <rect x="22.8" y="22" width="2.4" height="22.6" rx="1.1" fill="url(#${id}p)"/>
    <g transform="translate(8 5.6) scale(.83)" opacity=".16"><path d="${GIVE_WAY_OUTER}" fill="#1e2a3b"/></g>
    <g transform="translate(7.4 3.4) scale(.83)">
      <path d="${GIVE_WAY_OUTER}" fill="url(#${id}r)"/><path d="${GIVE_WAY_INNER}" fill="url(#${id}y)"/>
      <path d="${GIVE_WAY_OUTER}" fill="url(#${id}h)"/></g>`, size, solid);

// Övning: a fan of question cards, the front one with a question mark, because Övning is where the learner
// practises many questions, sees their strong and weak test areas, and gets ready for an exam (the PO,
// 2026-12-21). The cards fan out from their foot, and the front card lies on the others with its shadow.
const practiceIcon2 = (size = 52, solid = false, c = PART.practice) => tile2(c, (shadow, id) => `<defs>
    <linearGradient id="${id}p" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="${lighter(c.tint, 0.35)}"/></linearGradient>
    <linearGradient id="${id}m" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${lighter(c.pill, 0.35)}"/><stop offset="1" stop-color="${c.pill}"/></linearGradient>
    <linearGradient id="${id}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${lighter(c.line, 0.3)}"/><stop offset="1" stop-color="${c.line}"/></linearGradient></defs>
    <ellipse cx="24.6" cy="43.4" rx="15.6" ry="2.3" fill="${shadow}"/>
    <g transform="rotate(-16 19 41)"><rect x="9.2" y="9.6" width="21.6" height="30" rx="3.6" fill="url(#${id}b)"/></g>
    <g transform="rotate(-6 22 41)"><rect x="12.4" y="8.4" width="21.6" height="30" rx="3.6" fill="url(#${id}m)" stroke="${lighter(c.line, 0.25)}" stroke-width=".8"/></g>
    <g transform="rotate(7 28 41)">
      <rect x="16.4" y="8.8" width="22" height="30.4" rx="3.6" fill="#1e2a3b" opacity=".09"/>
      <rect x="15.6" y="7.4" width="22" height="30.4" rx="3.6" fill="url(#${id}p)" stroke="${c.pill}" stroke-width="1"/>
      <path d="M22.6 17C22.6 14.1 24.5 12.4 26.7 12.4C29 12.4 30.8 14 30.8 16.2C30.8 18.4 29.2 19.3 28.1 20.2C27.1 21 26.7 21.8 26.7 23.3" fill="none" stroke="${c.ink}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="26.7" cy="27.3" r="1.65" fill="${c.ink}"/>
      <rect x="20.2" y="31.6" width="13" height="2.1" rx="1.05" fill="${c.line}"/></g>`, size, solid);

// Övningskörning: the steering wheel, with its rim, its three spokes and the hub. The rim is light at its
// top and deep at its foot, and catches the light along its upper edge.
const driveIcon2 = (size = 52, solid = false) => { const c = PART.drive; return tile2(c, (shadow, id) => `<defs>
    <linearGradient id="${id}r" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${lighter(c.ink, 0.3)}"/><stop offset=".55" stop-color="${c.ink}"/><stop offset="1" stop-color="${darker(c.ink, 0.12)}"/></linearGradient>
    <linearGradient id="${id}h" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${lighter(c.line, 0.35)}"/><stop offset="1" stop-color="${c.line}"/></linearGradient></defs>
    <ellipse cx="24" cy="44.2" rx="13.2" ry="2.1" fill="${shadow}"/>
    <circle cx="24" cy="23.4" r="15.2" fill="none" stroke="url(#${id}r)" stroke-width="4.6"/>
    <path d="M11.6 15.6A15.2 15.2 0 0 1 36.4 15.6" fill="none" stroke="#ffffff" stroke-opacity=".42" stroke-width="1.1" stroke-linecap="round"/>
    <circle cx="24" cy="23.4" r="12.2" fill="none" stroke="${c.pill}" stroke-width="1"/>
    <rect x="9.6" y="21.6" width="9.8" height="4.2" rx="2.1" fill="url(#${id}r)"/>
    <rect x="28.6" y="21.6" width="9.8" height="4.2" rx="2.1" fill="url(#${id}r)"/>
    <rect x="21.9" y="28" width="4.2" height="9.6" rx="2.1" fill="url(#${id}r)"/>
    <rect x="17" y="17.6" width="14" height="12.2" rx="4.6" fill="url(#${id}h)" stroke="${c.ink}" stroke-width="1.8"/>
    <rect x="20.6" y="21.4" width="6.8" height="4.4" rx="1.2" fill="#ffffff" opacity=".85"/>
    <rect x="21.6" y="22.4" width="2" height="2.4" rx=".5" fill="${c.line}"/>`, size, solid); };
