// Draws S31, getting to know a new learner: the steps right after the first sign-in of a new account,
// shown once. Each step asks one question that the learner may leave, and the learner's card, the
// licence card of the brand mark, fills in beside the title as the learner answers. Sizes are dp on an
// iPhone 15 (393 × 852), and the texts are the design's Swedish texts. The page loads ../ux/icons.js,
// ../ux/brand.js, ../sign-in/signin.js and ../welcome/packages.js first, and uses their pieces: the
// phone, the wave, the footer, the keyboard and the drawings of the packages.

const LEARNER = { name: 'Amina', exam: '14 mars 2027', examOnCard: 'Prov 14 mars', days: 86 };

// ---------------------------------------------------------------- the pictures

// The pictures that a learner can choose, drawn as the coach's avatar of the tour is drawn: a head and
// shoulders on a soft backdrop, friendly and plainly an illustration. They differ in skin, hair, scarf,
// glasses and beard, so that every learner can find one that fits. Each has a label for screen readers.
const SKIN = {
  light: ['#f7dcc6', '#ebbf9f', '#dba886'],
  fair: ['#eebf9b', '#dca27e', '#c98e6b'],
  medium: ['#d9a67f', '#c48a63', '#b07854'],
  brown: ['#b47c55', '#9c6642', '#8a5838'],
  dark: ['#8a5a3b', '#734a2f', '#653f27'],
  deep: ['#6a432d', '#573522', '#4a2c1c'],
};
const BACKDROP = {
  blue: ['#e2edf8', '#b3cfec'], rose: ['#f8e7e3', '#ebc6bf'], sand: ['#f5ecdd', '#e4cfab'],
  sage: ['#e4f0e7', '#bcd9c5'], lilac: ['#ece6f5', '#cfc3e6'], teal: ['#dff0ef', '#b0d8d5'],
};
const SHIRT = {
  teal: ['#2f7d74', '#28695f'], coral: ['#cf6b55', '#b65a45'], mustard: ['#d39b35', '#b9842a'],
  plum: ['#7d5486', '#684571'], green: ['#4f8452', '#416e44'], slate: ['#4e6688', '#41577a'],
};
const AVATARS = [
  { id: 'short', label: 'Kort mörkt hår', bg: BACKDROP.teal, skin: SKIN.medium, shirt: SHIRT.slate, hair: '#2b211d' },
  { id: 'long', label: 'Långt mörkt hår', bg: BACKDROP.rose, skin: SKIN.fair, shirt: SHIRT.teal, hair: '#3d2a22' },
  { id: 'scarf', label: 'Slöja', bg: BACKDROP.sand, skin: SKIN.brown, shirt: SHIRT.plum, scarf: ['#3f7f8c', '#326874'] },
  { id: 'curly', label: 'Lockigt hår', bg: BACKDROP.sage, skin: SKIN.dark, shirt: SHIRT.mustard, hair: '#1c1513' },
  { id: 'bun', label: 'Ljust hår i knut och glasögon', bg: BACKDROP.lilac, skin: SKIN.light, shirt: SHIRT.coral, hair: '#c49a58', glasses: true },
  { id: 'beard', label: 'Kort hår och skägg', bg: BACKDROP.blue, skin: SKIN.fair, shirt: SHIRT.green, hair: '#4a3226', beard: true },
  { id: 'ponytail', label: 'Rött hår i hästsvans', bg: BACKDROP.teal, skin: SKIN.light, shirt: SHIRT.plum, hair: '#94502e' },
  { id: 'fade', label: 'Kort lockigt hår', bg: BACKDROP.rose, skin: SKIN.deep, shirt: SHIRT.slate, hair: '#15100e' },
];
const CHOSEN = AVATARS[1];

const circles = (list, fill) => list.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`).join('');
const stroke = (d, colour, width = 1.2, extra = '') =>
  `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"${extra}/>`;

// The hair behind the head, drawn before the neck and the face.
const HAIR_BEHIND = {
  long: a => `<path d="M17.2 30 C15.6 14 24 8.6 32 8.6 C40 8.6 48.4 14 46.8 30 C47.6 39 48.8 46.5 50.6 53 C45 55.5 39.5 54.5 37 51 L27 51 C24.5 54.5 19 55.5 13.4 53 C15.2 46.5 16.4 39 17.2 30 Z" fill="${a.hair}"/>`,
  curly: a => `<ellipse cx="32" cy="21" rx="14.5" ry="11.5" fill="${a.hair}"/>` + circles([[17, 30, 5], [16.4, 23, 5.6], [18.8, 16.4, 5.8], [23.8, 11.8, 6], [30.4, 9.6, 6.2], [37.4, 10.4, 6], [43.4, 13.8, 5.8], [47, 20.4, 5.6], [47.4, 27.6, 5], [46.6, 33, 4.4], [17.4, 34.6, 4.2]], a.hair)
    + stroke('M15.4 21 a3 3 0 0 1 3.6 -3.4 M21.6 11.4 a3 3 0 0 1 4.2 -1.6 M33.6 7.2 a3 3 0 0 1 4.4 0.6 M44.4 13.6 a3 3 0 0 1 2.6 3.8 M47.8 26 a3 3 0 0 1 0.4 4', mix(a.hair, '#ffffff', 0.2), 0.9),
  bun: a => `<circle cx="32" cy="8.6" r="6.6" fill="${a.hair}"/>` + stroke('M28.4 6.6 C30.4 4.2 34.6 4.4 36 7.4', mix(a.hair, '#ffffff', 0.3), 1.1),
  ponytail: a => `<path d="M42.6 15 C49.6 16.4 51.8 23.6 50.8 30.8 C50 37 48.2 42.6 45.4 46.6 C45 41 45.4 35.6 44.8 30.6 C44.2 25.6 43.2 20.6 40.6 17.4 Z" fill="${a.hair}"/>`
    + stroke('M47.4 22 C48.6 27 48.4 33 46.8 39', mix(a.hair, '#ffffff', 0.25), 1),
};

// The hair in front of the face.
const HAIR_FRONT = {
  short: a => `<path d="M19.3 28 C17.8 16.6 24 10 32.6 10 C41.4 10 46.8 16.4 45 27.6 L43.9 27 C43.4 23.2 42.2 20.2 39.8 18.6 C34.6 18.8 26.8 20 21.4 25 C20.4 25.9 19.8 26.9 19.3 28 Z" fill="${a.hair}"/>`
    + stroke('M25.6 14.6 C28.6 12.4 33.4 12 37.2 13.2', mix(a.hair, '#ffffff', 0.22), 1.4),
  long: a => `<path d="M19 31 C17.6 18 24 10.5 32.5 10.5 C41 10.5 47 18 45.2 31 C44.8 25 43.8 21.4 41.6 19 C37 19.8 31 18.6 27.5 16.6 C25.5 19.5 22.5 22 20.6 26 C20 27.6 19.4 29.2 19 31 Z" fill="${a.hair}"/>`
    + `<path d="M18.8 27 C17.9 34 18.5 40.5 20.2 45 L22.6 44.6 C21.4 39 21 33 21.6 28 Z M45.2 27 C46.1 34 45.5 40.5 43.8 45 L41.4 44.6 C42.6 39 43 33 42.4 28 Z" fill="${a.hair}"/>`
    + stroke('M27 13.8 C30 12.2 34.6 12 38 13.2', mix(a.hair, '#ffffff', 0.22), 1.4),
  curly: a => `<path d="M19.6 27 C19.6 19.5 25 15.6 32 15.6 C39 15.6 44.4 19.5 44.4 27 C42.6 22.6 38 20.4 32 20.4 C26 20.4 21.4 22.6 19.6 27 Z" fill="${a.hair}"/>`
    + circles([[21.2, 23.6, 2.4], [24.6, 20.2, 2.5], [28.6, 18.6, 2.5], [32.6, 18.2, 2.5], [36.6, 18.8, 2.5], [40.4, 20.6, 2.5], [43.2, 24, 2.4]], a.hair),
  bun: a => `<path d="M19.4 28 C18.2 17.5 24.5 11.2 32.4 11.2 C40.4 11.2 46.6 17.5 45 28 C44.6 23.4 43 19.6 40 17.6 C35 16 28.5 16.6 24.6 19.4 C22 21.4 20.2 24.4 19.4 28 Z" fill="${a.hair}"/>`
    + stroke('M24.4 16.2 C28.4 13.6 36 13.4 40.4 16.2', mix(a.hair, '#ffffff', 0.3), 1.2),
  beard: a => `<path d="M19.8 25.5 C19.4 17 25 12.2 32 12.2 C39 12.2 44.6 17 44.2 25.5 C43 21.4 38.6 18.4 32 18.4 C25.4 18.4 21 21.4 19.8 25.5 Z" fill="${a.hair}"/>`,
  ponytail: a => `<path d="M19.3 28 C17.9 16.8 24.4 10.4 32.4 10.4 C40.6 10.4 46.6 16.8 44.8 28 C44.1 24 42.6 20.6 40 18.6 C34 19.6 26.4 18.4 22.6 22.4 C21 24 20 26 19.3 28 Z" fill="${a.hair}"/>`
    + `<circle cx="43.6" cy="15.8" r="1.7" fill="#e2765f"/>` + stroke('M26 14 C29.4 12.2 34 12 37.6 13.4', mix(a.hair, '#ffffff', 0.25), 1.3),
  fade: a => `<path d="M20 25 C19.6 16.6 24.6 11.4 32 11.4 C39.4 11.4 44.4 16.6 44 25 C43.2 22.2 41.8 20.2 39.6 19.2 C35 18.6 29 18.6 24.4 19.2 C22.2 20.2 20.8 22.2 20 25 Z" fill="${a.hair}"/>`
    + circles([[23.4, 15.6, 2.6], [27.4, 12.8, 2.8], [32, 11.8, 2.9], [36.6, 12.8, 2.8], [40.6, 15.6, 2.6], [25.6, 17.8, 2.2], [30, 16.2, 2.4], [34.4, 16.2, 2.4], [38.6, 17.8, 2.2]], a.hair)
    + stroke('M26 12 a2.2 2.2 0 0 1 3 -1 M31 10.4 a2.2 2.2 0 0 1 3 0 M36 11.2 a2.2 2.2 0 0 1 3 1', mix(a.hair, '#ffffff', 0.2), 0.8),
};

// A picture's drawing in a box of 64 by 64: its gradients, and the shapes that use them.
function avatarArt(a, id) {
  const [skinTop, skinFoot, skinShade] = a.skin;
  const dark = a.skin === SKIN.dark || a.skin === SKIN.deep;
  const defs = `<linearGradient id="${id}bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a.bg[0]}"/><stop offset="1" stop-color="${a.bg[1]}"/></linearGradient>
    <linearGradient id="${id}sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${skinTop}"/><stop offset="1" stop-color="${skinFoot}"/></linearGradient>`;
  let s = `<rect width="64" height="64" fill="url(#${id}bg)"/>`;
  s += `<path d="M2 68 C3 55 15 49 32 49 C49 49 61 55 62 68 Z" fill="${a.shirt[0]}"/><path d="M47.5 51.2 C55 54 60.6 59.4 62 68 H50 C50.6 62 49.8 56 47.5 51.2 Z" fill="${a.shirt[1]}"/>`;
  if (HAIR_BEHIND[a.id]) s += HAIR_BEHIND[a.id](a);
  if (a.scarf) {
    const [scarf, fold] = a.scarf;
    s += `<path d="M7 68 C8 57 16 50.5 24.5 48.6 C29 51.4 35 51.4 39.5 48.6 C48 50.5 56 57 57 68 Z" fill="${scarf}"/>`;
    s += `<path d="M44 52 C50 55 55.5 60.5 57 68 H50.5 C50.5 62 48 56.5 44 52 Z" fill="${fold}"/>`;
    s += `<path d="M32 8 C19.5 8 14.6 18 15.4 30.5 C16 40 19.5 46.5 24.5 50.5 C29 53 35 53 39.5 50.5 C44.5 46.5 48 40 48.6 30.5 C49.4 18 44.5 8 32 8 Z" fill="${scarf}"/>`;
    s += stroke('M21.6 44.6 C24.6 49 28.6 51 32 51.2 M42.4 44.6 C39.4 49 35.4 51 32 51.2 M20 14.6 C23 11.4 27 10 31 9.8', fold, 1, ' opacity=".7"');
    s += `<ellipse cx="32" cy="29" rx="12.6" ry="14.3" fill="${fold}"/>`;
    s += `<ellipse cx="32" cy="29" rx="11.6" ry="13.4" fill="url(#${id}sk)"/>`;
  } else {
    s += `<path d="M27 39 h10 v10.6 c-3 2.6 -7 2.6 -10 0 z" fill="${skinShade}"/>`;
    s += stroke('M25.4 49.3 C27.6 53.9 36.4 53.9 38.6 49.3', mix(a.shirt[0], '#ffffff', 0.28), 1.8);
    s += `<ellipse cx="19.4" cy="29.6" rx="2.6" ry="3.6" fill="${skinShade}"/><ellipse cx="44.6" cy="29.6" rx="2.6" ry="3.6" fill="${skinShade}"/>`;
    s += `<ellipse cx="32" cy="28.4" rx="12.8" ry="14.4" fill="url(#${id}sk)"/>`;
  }
  if (HAIR_FRONT[a.id]) s += HAIR_FRONT[a.id](a);
  const brow = a.hair ? mix(a.hair, '#000000', a.hair === '#c49a58' || a.hair === '#94502e' ? 0.3 : 0) : '#2a1d18';
  s += stroke('M24.6 24.1 Q26.9 22.9 29.2 23.7 M34.8 23.7 Q37.1 22.9 39.4 24.1', brow, 1.3);
  s += `<ellipse cx="27" cy="28" rx="1.35" ry="1.6" fill="#1e2a3b"/><ellipse cx="37" cy="28" rx="1.35" ry="1.6" fill="#1e2a3b"/>
    <circle cx="27.5" cy="27.4" r=".45" fill="#ffffff"/><circle cx="37.5" cy="27.4" r=".45" fill="#ffffff"/>`;
  s += stroke('M30.5 32.3 Q32 33.5 33.5 32.3', mix(skinShade, '#000000', 0.12), 1.2, ' opacity=".8"');
  s += `<circle cx="24.8" cy="33.4" r="2.4" fill="#e2765f" opacity="${dark ? 0.12 : 0.16}"/><circle cx="39.2" cy="33.4" r="2.4" fill="#e2765f" opacity="${dark ? 0.12 : 0.16}"/>`;
  if (a.beard) {
    s += `<path d="M19.6 29 C19.6 38.5 24.5 43.6 32 43.6 C39.5 43.6 44.4 38.5 44.4 29 C43.6 32 42.4 34.4 40.4 35.4 C38.4 34.2 35.6 33.6 32 33.6 C28.4 33.6 25.6 34.2 23.6 35.4 C21.6 34.4 20.4 32 19.6 29 Z" fill="${a.hair}"/>`;
    s += stroke('M29 37.4 Q32 39.4 35 37.4', '#c98c7a', 1.4);
  } else {
    s += stroke('M28.4 35.6 Q32 38.7 35.6 35.6', dark ? '#3b1a10' : '#7a3f2c', 1.4);
  }
  if (a.glasses) {
    s += `<g fill="none" stroke="#2b3a4f" stroke-width="1.1"><circle cx="27" cy="28" r="3.7"/><circle cx="37" cy="28" r="3.7"/><path d="M30.7 27.6 Q32 26.9 33.3 27.6"/></g>`;
  }
  return { defs, svg: s };
}

let avatarIds = 0;
// A picture in a circle, with a thin white ring as the coach's avatar has. Screen readers pass over it;
// its option carries its label.
function avatar(a, size) {
  const id = `av${avatarIds++}`, art = avatarArt(a, id);
  return `<svg width="${size}" height="${size}" viewBox="0 0 64 64" style="display:block;flex:none" aria-hidden="true">
    <defs><clipPath id="${id}c"><circle cx="32" cy="32" r="32"/></clipPath>${art.defs}</defs>
    <g clip-path="url(#${id}c)">${art.svg}</g><circle cx="32" cy="32" r="31.2" fill="none" stroke="#ffffff" stroke-width="1.6"/></svg>`;
}
// The first choice, and the picture that a learner who chooses none keeps: the initial of the name, or
// a person when the learner has given no name.
const initial = (name, size) => `<div class="letter" style="width:${size}px;height:${size}px;border-radius:${size / 2}px;font-size:${n(size * 0.42)}px">${name ? name[0] : icon('user-round', size * 0.5, 'var(--accent)')}</div>`;

// ---------------------------------------------------------------- the learner's card

// The licence card of the brand mark (BrandMark.tsx), in its box of 1024 by 1024, cut to the card and
// its check. It stands for the learner: the photo takes the chosen picture, the first line the name,
// the second the licence and the third the day of the test. Its green check comes on when the learner
// is through, as the brand mark says that the card is ready.
const CARD_VIEW = [130, 195, 770, 570];
const CARD_RATIO = CARD_VIEW[2] / CARD_VIEW[3];
let cardIds = 0;
// The licence's vehicle under the lines, as the built card draws it (LearnerCard.tsx, D-141): the
// tour's car, 150 units wide, from the place 483, 568 of the card.
function carOnCard(id) {
  const v = PACKAGES[0].draw(`${id}v`), [, , vw, vh] = v.vb.split(/[ ,]+/).map(Number);
  return `<svg x="483" y="568" width="150" height="${n(150 * vh / vw)}" viewBox="${v.vb}">${v.svg}</svg>`;
}
function learnerCard({ width, photo = null, name = '', licence = false, exam = '', check = 0, vehicle = false }) {
  const id = `card${cardIds++}`, height = width / CARD_RATIO;
  let defs = `<linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#eaf1fb"/></linearGradient>
    <clipPath id="${id}p"><rect transform="translate(221 317)" width="196" height="246" rx="28"/></clipPath>`;
  let face;
  if (photo && photo.letter !== undefined) {
    face = `<rect transform="translate(221 317)" width="196" height="246" rx="28" fill="#d6e5f8"/>`
      + (photo.letter ? `<text x="319" y="486" text-anchor="middle" font-family="Readex" font-weight="600" font-size="130" fill="#29588e">${photo.letter}</text>`
        : `<circle cx="319" cy="409" r="50" fill="#7faeeb"/><path d="M241 563 C251 489 387 489 397 563 Z" fill="#7faeeb"/>`);
  } else if (photo) {
    const art = avatarArt(photo, `${id}a`);
    defs += art.defs;
    face = `<g clip-path="url(#${id}p)"><g transform="translate(196 317) scale(3.844)">${art.svg}</g></g>`;
  } else {
    face = `<rect transform="translate(221 317)" width="196" height="246" rx="28" fill="#d6e5f8"/>
      <circle cx="319" cy="409" r="50" fill="#7faeeb"/><path d="M241 563 C251 489 387 489 397 563 Z" fill="#7faeeb"/>`;
  }
  const bar = (y, to) => `<path d="M483 ${y} H${to}" stroke="#d9e3f0" stroke-width="36" stroke-linecap="round"/>`;
  const line1 = name ? `<text x="483" y="381" font-family="Readex" font-weight="600" font-size="66" fill="#1e2a3b">${name}</text>` : bar(357, 747);
  const line2 = licence ? `<rect transform="translate(483 397)" width="84" height="52" rx="14" fill="#29588e"/>
      <text x="525" y="438" text-anchor="middle" font-family="Readex" font-weight="600" font-size="42" fill="#ffffff">B</text>
      <text x="589" y="440" font-family="Readex" font-weight="600" font-size="48" fill="#1e2a3b">Bil</text>` : bar(423, 667);
  const line3 = exam ? `<text x="483" y="506" font-family="Readex" font-size="46" fill="#4a5568">${exam}</text>` : bar(489, 707);
  const badge = check > 0 ? `<g transform="translate(780 646) scale(${n(check)}) translate(-780 -646)">
      <circle cx="780" cy="646" r="109" fill="#ffffff"/><circle cx="780" cy="646" r="100" fill="#16a34a"/>
      <path d="M734 647 L767 681 L830 614" fill="none" stroke="#ffffff" stroke-width="29" stroke-linecap="round" stroke-linejoin="round"/></g>` : '';
  return `<svg width="${n(width)}" height="${n(height)}" viewBox="${CARD_VIEW.join(' ')}" style="display:block" aria-hidden="true">
    <defs>${defs}</defs>
    <g transform="rotate(-10 501 459)">
      <rect transform="translate(169 259)" width="664" height="418" rx="52" fill="url(#${id}g)" stroke="#e3e9f2" stroke-width="4"/>
      ${face}${line1}${line2}${line3}${vehicle ? carOnCard(id) : ''}
    </g>${badge}</svg>`;
}

// How the questions show how far the learner has come. The first version has dots in the row under the
// button (new-learner-flow-v1.png). The second, drawn with ?progress=ring, has a thin ring round the card
// beside the title that fills a fifth for each question and is full on the last, and the row under the
// button says which question it is.
const RING = new URLSearchParams(location.search).get('progress') === 'ring';

// The card's drawing without its own svg element, to place it in another drawing.
const cardShapes = card => learnerCard({ width: 1, ...card }).replace(/^<svg[^>]*>|<\/svg>$/g, '');

// The card beside the title, as large as the sign-in's pictures on this screen (stepLayout.ts), with its
// foot level with the title's foot. `at` is the question, from 1 to 5.
const PIC_W = 104, PIC_H = PIC_W / CARD_RATIO;
const pictureBeside = (card, at) => (RING ? ringBeside(card, at)
  : `<div class="pic" style="top:${n(40 - PIC_H)}px">${learnerCard({ width: PIC_W, ...card })}</div>`);

// The ring: as wide as the card was, a soft disc inside it, and the card turned inside the disc. The
// track is the colour of the lines that only separate, and the share done is the accent, which stands
// out from the page by more than 3 to 1. The ring starts at the top and runs clockwise.
const RING_SIZE = 104, RING_LINE = 4;
// A box round the middle of the turned card, and how far its corners reach from that middle, in the
// units of the brand mark.
const CARD_MIDDLE = [112, 147, 780, 640], CARD_REACH = 392;
function ringBeside(card, at) {
  const c = RING_SIZE / 2, r = c - RING_LINE / 2 - 1, disc = r - RING_LINE / 2 - 3, length = 2 * Math.PI * r;
  const scale = (disc - 1) / CARD_REACH, w = CARD_MIDDLE[2] * scale, h = CARD_MIDDLE[3] * scale;
  const done = at / QUESTIONS;
  return `<div class="pic" style="top:${n(40 - RING_SIZE)}px"><svg width="${RING_SIZE}" height="${RING_SIZE}" viewBox="0 0 ${RING_SIZE} ${RING_SIZE}" style="display:block" aria-hidden="true">
    <circle cx="${c}" cy="${c}" r="${n(disc)}" fill="#eaf1fb"/>
    <circle cx="${c}" cy="${c}" r="${n(r)}" fill="none" stroke="#e6dfd3" stroke-width="${RING_LINE}"/>
    <circle cx="${c}" cy="${c}" r="${n(r)}" fill="none" stroke="#29588e" stroke-width="${RING_LINE}" stroke-linecap="round"
      stroke-dasharray="${n(length)}" stroke-dashoffset="${n(length * (1 - done))}" transform="rotate(-90 ${c} ${c})"/>
    <svg x="${n(c - w / 2)}" y="${n(c - h / 2)}" width="${n(w)}" height="${n(h)}" viewBox="${CARD_MIDDLE.join(' ')}">${cardShapes(card)}</svg>
  </svg></div>`;
}

// The large card of the welcome and the end: on a soft hill with contour lines as on the wave, and with
// a few pieces of confetti in the colours of the brand.
const CONFETTI = [
  ['ring', 34, 44, 5, '#a9c7e8'], ['dot', 322, 34, 4, '#7faeeb'], ['strip', 302, 112, 30, '#e9a8fb'],
  ['strip', 46, 128, -25, '#f2c46b'], ['dot', 334, 176, 3, '#7fd3e0'], ['ring', 20, 206, 4, '#e9a8fb'],
  ['strip', 196, 14, 60, '#a9c7e8'], ['dot', 112, 20, 3, '#f2c46b'], ['ring', 268, 18, 3.5, '#7fd3e0'],
];
const MORE_CONFETTI = [
  ['strip', 150, 8, -40, '#7faeeb'], ['dot', 236, 30, 3.5, '#e9a8fb'], ['ring', 336, 92, 4, '#f2c46b'],
  ['strip', 18, 86, 70, '#7fd3e0'], ['dot', 70, 64, 2.5, '#a9c7e8'], ['strip', 340, 214, -15, '#a9c7e8'],
];
const confettiPiece = ([kind, x, y, a, colour]) => kind === 'ring'
  ? `<circle cx="${x}" cy="${y}" r="${a}" fill="none" stroke="${colour}" stroke-width="2"/>`
  : kind === 'dot' ? `<circle cx="${x}" cy="${y}" r="${a}" fill="${colour}"/>`
    : `<rect x="${x - 6}" y="${y - 1.6}" width="12" height="3.2" rx="1.6" fill="${colour}" transform="rotate(${a} ${x} ${y})"/>`;
let heroIds = 0;
function hero({ top, card, confetti = CONFETTI }) {
  const id = `hill${heroIds++}`, w = 290, h = w / CARD_RATIO, x = (353 - w) / 2;
  const hill = 'M24 236 C20 172 90 122 176 122 C264 122 334 170 330 236 C326 288 262 302 176 302 C92 302 28 288 24 236 Z';
  return `<div class="hero" style="top:${top}px"><svg width="353" height="310" viewBox="0 0 353 310" style="display:block" aria-hidden="true">
    <defs><clipPath id="${id}"><path d="${hill}"/></clipPath></defs>
    <path d="${hill}" fill="#eaf1fb"/>
    <g clip-path="url(#${id})" fill="none" stroke="#d9e3f0" stroke-width="1.5">
      <path d="M0 254 C70 230 120 262 190 244 C240 232 290 256 353 240"/><path d="M0 280 C70 256 126 290 196 270 C246 258 296 282 353 266"/></g>
    <ellipse cx="176" cy="262" rx="118" ry="7" fill="#1e2a3b" opacity=".07"/>
    ${confetti.map(confettiPiece).join('')}
    <svg x="${n(x)}" y="36" width="${w}" height="${n(h)}" viewBox="${CARD_VIEW.join(' ')}">${learnerCard({ width: w, ...card }).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</svg>
  </svg></div>`;
}

// ---------------------------------------------------------------- the pieces of a step

const QUESTIONS = 5;
const stepDots = at => `<span class="steps" aria-label="Fråga ${at} av ${QUESTIONS}">${Array.from({ length: QUESTIONS }, (_, i) => `<i${i + 1 === at ? ' class="on"' : ''}></i>`).join('')}</span>`;
// Under the button: Hoppa över, which goes home as the tour's Hoppa över does, and the step counter: the
// dots, or with the ring the question's number, where S03 shows the wait for a new code.
const skipRow = at => ['pair', 1, 0, 'Hoppa över', RING ? `<span class="wait">Fråga ${at} av ${QUESTIONS}</span>` : stepDots(at)];
const step = (at, button = 'Fortsätt') => ({ labels: [[button, 1]], quiet: [skipRow(at)] });

const nameKeyboard = () => `<div class="kb"><div class="strip"><span class="word">Amin</span><span class="word mid">Amina</span><span class="word">Amira</span></div>
  ${keys([['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p', 'å'], ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', 'ö', 'ä'], ['⇧', 'z', 'x', 'c', 'v', 'b', 'n', 'm', '⌫'], ['?123', ',', ' ', '.', '→']])}
  <div class="gb"></div></div>`;

const ME = { name: LEARNER.name, photo: CHOSEN };

// ---------------------------------------------------------------- the steps

const welcome = () => `<div class="content">
    <div class="display">Kul att ha dig här.</div>
    <p class="body intro">Ditt konto är klart. Svara på fem korta frågor, så gör vi appen till din.</p>
    ${hero({ top: 112, card: {} })}
  </div>`;

const nameStep = ({ typed = LEARNER.name, focus = true } = {}) => `<div class="content">
    <div class="display">Ditt namn</div>${pictureBeside({ name: typed, photo: { letter: typed ? typed[0] : '' } }, 1)}
    <p class="body intro">Vad vill du att vi kallar dig? Bara du ser namnet.</p>
    <div class="label">Förnamn eller smeknamn</div>
    <div class="field${focus ? ' focus' : ''}">${typed ? `<span>${typed}</span>${focus ? caret : ''}` : `${focus ? caret : ''}<span class="ph">Till exempel Sam</span>`}</div>
  </div>`;

const pictureStep = ({ chosen = CHOSEN } = {}) => {
  const cells = [{ letter: LEARNER.name[0] }, ...AVATARS].map(a => {
    const on = a === chosen;
    return `<div class="face">${a.letter ? initial(a.letter, 80) : avatar(a, 80)}${on ? `<div class="ring"></div><div class="chk">${icon('check', 16, '#ffffff', 3)}</div>` : ''}</div>`;
  }).join('');
  return `<div class="content">
    <div class="display">Din bild</div>${pictureBeside({ name: LEARNER.name, photo: chosen }, 2)}
    <p class="body intro">Välj en bild som står för dig. Du kan byta den när du vill.</p>
    <div class="faces">${cells}</div>
  </div>`;
};

const licenceStep = () => {
  const cards = PACKAGES.map((p, i) => `<div class="card${p.now ? ' on' : ' later'}">
      <div class="art">${pkSvg(p, `lic${i}`, 96, 46)}</div>
      <div class="row"><b>${p.name}</b>${p.now ? '<span class="tag now">Finns nu</span>' : '<span class="tag">Kommer</span>'}</div>
      <div class="lic">${p.licence}</div>
      ${p.now ? `<div class="chk" style="position:absolute;right:8px;top:8px;width:24px;height:24px;border-radius:12px;background:var(--accent);display:flex;align-items:center;justify-content:center">${icon('check', 14, '#ffffff', 3)}</div>` : ''}
    </div>`).join('');
  return `<div class="content">
    <div class="display">Ditt körkort</div>${pictureBeside({ ...ME, licence: true }, 3)}
    <p class="body intro">Vilket körkort pluggar du för? Bil finns nu, och fler kommer efter hand.</p>
    <div class="cards">${cards}</div>
  </div>`;
};

const LEVELS = [
  ['Jag har precis börjat', 'Vi börjar med grunderna.'],
  ['Jag har pluggat en del', 'Vi blandar frågor från alla områden.'],
  ['Jag gör provet snart', 'Vi börjar med hela prov.'],
];
const levelStep = ({ chosen = 1 } = {}) => `<div class="content">
    <div class="display">Din nivå</div>${pictureBeside({ ...ME, licence: true }, 4)}
    <p class="body intro">Hur långt har du kommit med teorin? Då vet vi var vi ska börja.</p>
    <div class="choices">${LEVELS.map(([what, then], i) => `<div class="choice${i === chosen ? ' on' : ''}">
      <div class="what"><b>${what}</b><span>${then}</span></div>${i === chosen ? icon('check', 24, 'var(--accent)') : ''}</div>`).join('')}</div>
  </div>`;

const examStep = ({ booked = true } = {}) => `<div class="content">
    <div class="display">Ditt prov</div>${pictureBeside({ ...ME, licence: true, exam: booked ? LEARNER.examOnCard : '' }, 5)}
    <p class="body intro">Har du bokat provet hos Trafikverket? Välj dagen, så räknar vi ner till den.</p>
    <div class="label">Provdag</div>
    <div class="field${booked ? '' : ' off'}">${booked ? `<span>${LEARNER.exam}</span>` : '<span>Välj en dag</span>'}<span class="end">${icon('calendar', 22, booked ? 'var(--accent)' : 'var(--muted)')}</span></div>
    <div class="accept">
      <div class="box">${booked ? '' : `<div class="fill">${tick(1)}</div>`}</div>
      <p class="body">Jag har inte bokat provet än</p>
    </div>
  </div>`;

const done = ({ booked = true } = {}) => `<div class="content">
    <div class="display">Nu kör vi, ${LEARNER.name}.</div>
    <p class="body intro">${booked ? `Körkort B, och provet är om ${LEARNER.days} dagar.` : 'Körkort B. Boka provet när du känner dig redo.'} Du kan ändra dina svar i Inställningar.</p>
    ${hero({ top: 112, card: { ...ME, licence: true, exam: booked ? LEARNER.examOnCard : '', check: 1 }, confetti: [...CONFETTI, ...MORE_CONFETTI] })}
  </div>`;

const S31 = {
  welcome: () => phone({ pages: [[welcome(), 0]], back: 0, foot: { labels: [['Börja', 1]], quiet: [['centre', 1, 0, 'Svara senare']] } }),
  name: () => phone({ pages: [[nameStep(), 0]], foot: { top: RIDE_S02, labels: [['Fortsätt', 1]] }, keyboard: nameKeyboard() }),
  picture: () => phone({ pages: [[pictureStep(), 0]], foot: step(2) }),
  licence: () => phone({ pages: [[licenceStep(), 0]], foot: step(3) }),
  level: () => phone({ pages: [[levelStep(), 0]], foot: step(4) }),
  exam: () => phone({ pages: [[examStep(), 0]], foot: step(5) }),
  examNotBooked: () => phone({ pages: [[examStep({ booked: false }), 0]], foot: step(5) }),
  done: () => phone({ pages: [[done(), 0]], back: 0, foot: { labels: [['Till hemskärmen', 1]] } }),
};

// S03 as built, from its screenshot of 2026-12-18 (sign-in-code-states.png, its fifth phone), so that the
// sheet starts from the app as it is. For an account that exists, the line under the cells greets the
// learner by name instead.
const S03_SHOT = 'background:url(../../sign-in-code-states.png) -1700px -32px / 2125px 916px no-repeat';
const s03Shot = ({ existing = false } = {}) => `<div class="phone" style="${S03_SHOT}">${existing
  ? `<div style="position:absolute;left:18px;top:372px;width:352px;height:32px;background:var(--bg)"></div>
     <div class="done" style="position:absolute;left:20px;top:376px">${badge}<span>Välkommen tillbaka, ${LEARNER.name}.</span></div>` : ''}</div>`;
