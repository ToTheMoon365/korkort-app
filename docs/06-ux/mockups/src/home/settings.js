// The settings for WP-076 to WP-079 (#206 to #209) and WP-166 (#349), in the flows that the PO approved on 2026-12-25
// (D-206): the page (S24), its choices in sheets, the new address (S25), the texts (S26, S27) and the page of a tester
// (S50). The gear stands in Home's head, so the page keeps that head: the blue, the arc and the learner's card in its
// ring stand still, and only the words and the white cards change. Every row has a drawing of its own and says what
// holds now. Loads after way.js and uses the pieces of Home, S31, the sign-in, Övning, Prov, Framsteg and Hela vägen.
// Sizes are dp on an iPhone 15 (393 × 852), and the learners are made up. Today is 25 December 2026 for all of them.

// ---------------------------------------------------------------- the drawings of the rows

// The settings belong to no part, so their tiles have no part's colour: soft linen, with the things on it in white and
// in the app's blue. Light falls from the top left, as on the parts (icons2.js).
const ST = { name: 'Inställningar', tint: '#f4efe6', pill: '#e7dfd1', line: '#c3b7a2', ink: '#574b39' };
const SB = { pale: '#d6e6f7', light: '#9cc3ec', mid: '#5f95d1', deep: '#2f659f', ink: '#1b3a60' };
const down = (id, key, from, to) => `<linearGradient id="${id}${key}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient>`;

// Körkort: the vehicle of the licence, as on the tour and on the learner's card.
const licenceArt = (size = 44, which = 0) => tile2(ST, (shadow, id) => { const v = PACKAGES[which].draw(`${id}v`), [, , vw, vh] = v.vb.split(/[ ,]+/).map(Number), w = 40, h = w * vh / vw;
  return `<ellipse cx="24" cy="34.6" rx="19" ry="2.2" fill="${shadow}"/><svg x="4" y="${n(35.4 - h)}" width="${w}" height="${n(h)}" viewBox="${v.vb}">${v.svg}</svg>`; }, size, true);

// Nivå: three steps of a stair, blue as far as the learner has come, with the learner's mark on the last blue one.
const levelArt = (size = 44, level = 1) => tile2(ST, (shadow, id) => { const w = 10.6, foot = 39.4, deep = 3.2, top = i => 32.2 - i * 7, x = i => 6.4 + i * w;
  return `<defs>${down(id, 'a', '#78abe0', '#3f78b8')}${down(id, 'b', '#ffffff', '#efe8dc')}</defs><ellipse cx="24.6" cy="40.4" rx="18.4" ry="2.3" fill="${shadow}"/>
    <path d="M${n(x(3))} ${n(top(2))}l${deep} ${-deep}V${n(foot - deep)}l${-deep} ${deep}z" fill="${level === 2 ? '#2c5c92' : '#d3c8b5'}"/>
    ${[0, 1, 2].map(i => { const on = i <= level; return `<path d="M${n(x(i))} ${n(top(i))}l${deep} ${-deep}h${w}l${-deep} ${deep}z" fill="${on ? '#b9d8f5' : '#ffffff'}"/><rect x="${n(x(i))}" y="${n(top(i))}" width="${w}" height="${n(foot - top(i))}" fill="url(#${id}${on ? 'a' : 'b'})"/>`; }).join('')}
    <ellipse cx="${n(x(level) + w / 2 + 1.6)}" cy="${n(top(level) - 1.5)}" rx="3.1" ry=".9" fill="#1e2a3b" opacity=".22"/>
    <circle cx="${n(x(level) + w / 2 + 1.6)}" cy="${n(top(level) - 5.6)}" r="4.3" fill="#ffffff"/><circle cx="${n(x(level) + w / 2 + 1.6)}" cy="${n(top(level) - 5.6)}" r="3.1" fill="${FLAG.good.mark}"/>`; }, size, true);

// Provdag: the leaf of a calendar with the learner's own day, or an empty month before the test is booked.
const dayArt = (size = 44, day = '') => tile2(ST, (shadow, id) => `<defs>${down(id, 'b', '#78abe0', '#3f78b8')}${down(id, 'p', '#ffffff', '#f1f5fb')}</defs>
    <ellipse cx="24.5" cy="41.8" rx="14.5" ry="2.2" fill="${shadow}"/><rect x="10.1" y="11.2" width="29.2" height="29.6" rx="5" fill="#1e2a3b" opacity=".09"/>
    <rect x="9.4" y="9.8" width="29.2" height="29.6" rx="5" fill="url(#${id}p)"/><path d="M9.4 14.8C9.4 12 11.6 9.8 14.4 9.8H33.6C36.4 9.8 38.6 12 38.6 14.8V18.4H9.4Z" fill="url(#${id}b)"/>
    <rect x="15.6" y="6.4" width="2.8" height="7.2" rx="1.4" fill="${SB.ink}"/><rect x="29.6" y="6.4" width="2.8" height="7.2" rx="1.4" fill="${SB.ink}"/>
    ${day ? `<text x="24" y="34.9" text-anchor="middle" font-family="Readex" font-weight="600" font-size="16.4" letter-spacing="-.4" fill="#1e2a3b">${day}</text>`
      : [0, 1, 2].map(r => [0, 1, 2, 3].map(c => `<rect x="${n(14 + c * 5.5)}" y="${n(22.4 + r * 5)}" width="3.5" height="3" rx=".9" fill="${ST.pill}"/>`).join('')).join('')}`, size, true);

// Appens språk: the globe, the sign for a language that a learner knows also when the words on the row are strange.
const globeArt = (size = 44) => tile2(ST, (shadow, id) => `<defs><radialGradient id="${id}g" cx=".36" cy=".28" r=".85"><stop offset="0" stop-color="#c6e0f8"/><stop offset=".5" stop-color="#7cafe3"/><stop offset="1" stop-color="#36699f"/></radialGradient>
      <clipPath id="${id}c"><circle cx="24" cy="23.4" r="15"/></clipPath></defs><ellipse cx="24" cy="41.6" rx="12" ry="2" fill="${shadow}"/><circle cx="24" cy="23.4" r="15" fill="url(#${id}g)"/>
    <g clip-path="url(#${id}c)" fill="none" stroke="#ffffff" stroke-opacity=".86" stroke-width="1.35"><ellipse cx="24" cy="23.4" rx="6.6" ry="15"/><path d="M24 8V39M8 23.4H40M10.4 15.2C17 18 31 18 37.6 15.2M10.4 31.6C17 28.8 31 28.8 37.6 31.6"/></g>`, size, true);

// Andra språk: the same words in two languages, one bubble over the other.
const bubblesArt = (size = 44) => tile2(ST, (shadow, id) => `<defs>${down(id, 'a', '#78abe0', '#3f78b8')}${down(id, 'b', '#ffffff', '#eef3fa')}</defs><ellipse cx="27" cy="42" rx="13" ry="2" fill="${shadow}"/>
    <path d="M12.6 7.6H25.4C28.8 7.6 31.4 10.2 31.4 13.6V19.6C31.4 23 28.8 25.6 25.4 25.6H15.4L9.2 30.4V24.6C7.6 23.5 6.6 21.7 6.6 19.6V13.6C6.6 10.2 9.2 7.6 12.6 7.6Z" fill="url(#${id}a)"/>
    <text x="19" y="21.4" text-anchor="middle" font-family="Readex" font-weight="600" font-size="13.4" fill="#ffffff">A</text>
    <path d="M23.4 20.2H35.6C39 20.2 41.6 22.8 41.6 26.2V31.6C41.6 33.7 40.6 35.5 39 36.6V42L33 37.6H23.4C20 37.6 17.4 35 17.4 31.6V26.2C17.4 22.8 20 20.2 23.4 20.2Z" fill="#1e2a3b" opacity=".1" transform="translate(.7 1.1)"/>
    <path d="M23.4 20.2H35.6C39 20.2 41.6 22.8 41.6 26.2V31.6C41.6 33.7 40.6 35.5 39 36.6V42L33 37.6H23.4C20 37.6 17.4 35 17.4 31.6V26.2C17.4 22.8 20 20.2 23.4 20.2Z" fill="url(#${id}b)"/>
    <text x="29.4" y="31.6" text-anchor="middle" font-family="Readex" font-weight="600" font-size="14" fill="${SB.deep}">ع</text>`, size, true);

// Uppläsning: a loudspeaker that speaks.
const speakerArt = (size = 44) => tile2(ST, (shadow, id) => `<defs>${down(id, 'a', '#6fa3da', '#2b5c93')}${down(id, 'b', '#ffffff', '#dbe6f3')}<linearGradient id="${id}c" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#d3dfee"/></linearGradient></defs>
    <ellipse cx="21" cy="41" rx="13" ry="2" fill="${shadow}"/><rect x="6.6" y="17.6" width="10.4" height="12.4" rx="3" fill="url(#${id}a)"/>
    <path d="M14.6 17.6L25.4 9.2C26.8 8.1 28.8 9.1 28.8 10.9V36.7C28.8 38.5 26.8 39.5 25.4 38.4L14.6 30Z" fill="url(#${id}b)"/><path d="M14.6 17.6L25.4 9.2C26.8 8.1 28.8 9.1 28.8 10.9V14.4L14.6 23Z" fill="#ffffff"/>
    <ellipse cx="28.4" cy="23.8" rx="2.5" ry="14.6" fill="url(#${id}a)"/><ellipse cx="28.5" cy="23.8" rx="1" ry="5.2" fill="${SB.pale}"/>
    <path d="M34 17.6C36.6 21 36.6 26.6 34 30M38.6 13.4C43 19.4 43 28.2 38.6 34.2" fill="none" stroke="${SB.mid}" stroke-width="2.5" stroke-linecap="round"/>`, size, true);

// Vibrationer: a phone that shakes in the hand.
const buzzArt = (size = 44) => tile2(ST, (shadow, id) => `<defs>${down(id, 'a', '#4d6f97', '#1f3a5c')}${down(id, 'b', '#e6f1fc', '#a5c8ec')}</defs><ellipse cx="24" cy="42" rx="10.6" ry="2" fill="${shadow}"/>
    <g transform="rotate(9 24 24)"><rect x="15.6" y="7.6" width="16.8" height="31.6" rx="4.2" fill="url(#${id}a)"/><rect x="17.4" y="10" width="13.2" height="26.8" rx="2.4" fill="url(#${id}b)"/><path d="M17.4 12.4C17.4 11 18.5 10 19.8 10H28.2C29.5 10 30.6 11 30.6 12.4V17.6C26 16 22 21.6 17.4 19Z" fill="#7cafe3"/>
      <rect x="20" y="31.6" width="8" height="2.4" rx="1.2" fill="${SB.deep}"/></g>
    <path d="M10.6 17.8C8.8 21.6 8.8 26.4 10.6 30.2M5.8 15C3.4 20.6 3.4 27.4 5.8 33M37.4 17.8C39.2 21.6 39.2 26.4 37.4 30.2M42.2 15C44.6 20.6 44.6 27.4 42.2 33" fill="none" stroke="${SB.mid}" stroke-width="2.2" stroke-linecap="round"/>`, size, true);

// E-postadress: the envelope of the sign-in, a little askew as there.
const mailArt = (size = 44) => tile2(ST, (shadow, id) => `<defs>${down(id, 'p', '#ffffff', '#e9f0f9')}${down(id, 'f', '#8dbbe9', '#4c83c0')}</defs><ellipse cx="24.4" cy="39.6" rx="16" ry="2.2" fill="${shadow}"/>
    <g transform="rotate(-8 24 24)"><rect x="7.4" y="12.6" width="34" height="24.4" rx="4.4" fill="#1e2a3b" opacity=".09"/><rect x="6.8" y="11.4" width="34" height="24.4" rx="4.4" fill="url(#${id}p)"/>
      <path d="M8.4 34.2L20.4 23.4M39.2 34.2L27.2 23.4" stroke="#c4d6ea" stroke-width="1.3" stroke-linecap="round"/>
      <path d="M7.4 14.6C7.9 12.7 9.4 11.4 11.2 11.4H36.4C38.2 11.4 39.7 12.7 40.2 14.6L26.4 26.4C24.9 27.7 22.7 27.7 21.2 26.4Z" fill="#1e2a3b" opacity=".1" transform="translate(0 1.3)"/>
      <path d="M7.4 14.6C7.9 12.7 9.4 11.4 11.2 11.4H36.4C38.2 11.4 39.7 12.7 40.2 14.6L26.4 26.4C24.9 27.7 22.7 27.7 21.2 26.4Z" fill="url(#${id}f)"/></g>`, size, true);

// Version: the app's own picture, as on the phone's home screen.
const appArt = (size = 44) => `<svg width="${size}" height="${size}" viewBox="0 0 48 48" aria-hidden="true" style="display:block"><rect width="48" height="48" fill="#ffffff"/>
    <svg x="-2.6" y="-3" width="53.2" height="53.2" viewBox="0 0 52 52">${logoTile(52).replace(/^[\s\S]*?<rect[^>]*>/, '').replace(/<\/svg>$/, '')}</svg><rect x=".55" y=".55" width="46.9" height="46.9" rx="12.4" fill="none" stroke="#e7dfd1" stroke-width="1.1"/></svg>`;

// Se touren igen: two pages of the tour, one after the other, with the dots under them.
const tourArt = (size = 44) => tile2(ST, (shadow, id) => { const page = (x, y, k, on) => `<g transform="translate(${x} ${y}) rotate(${k})"><rect x=".8" y="1.2" width="17.6" height="27" rx="3.6" fill="#1e2a3b" opacity=".1"/><rect width="17.6" height="27" rx="3.6" fill="${on ? '#ffffff' : '#eef3fa'}"/>
      <path d="M0 3.6C0 1.6 1.6 0 3.6 0H14C16 0 17.6 1.6 17.6 3.6V7.2C13.6 4.6 11 12.4 6 11.6C3.4 11.2 1.6 9.8 0 8.6Z" fill="${on ? '#6fa3da' : '#b4d0ee'}"/>
      ${on ? `<rect x="3" y="14.6" width="9.6" height="1.9" rx=".95" fill="${SB.ink}"/><rect x="3" y="18" width="11.4" height="1.6" rx=".8" fill="#c9d6e6"/><rect x="3" y="21.8" width="11.6" height="2.8" rx="1.2" fill="${SB.deep}"/>` : ''}</g>`;
  return `<ellipse cx="24" cy="37.4" rx="15" ry="2" fill="${shadow}"/>${page(23.6, 8.4, 9, false)}${page(9.4, 9.6, -5, true)}
    ${[17.4, 24, 30.6].map((x, i) => `<circle cx="${x}" cy="42.6" r="1.6" fill="${i ? ST.line : SB.deep}"/>`).join('')}`; }, size, true);

// Köp och kvitton: a paper receipt, torn off at its lower edge.
const receiptArt = (size = 44) => tile2(ST, (shadow, id) => { const teeth = Array.from({ length: 6 }, (_, i) => `L${n(34.4 - i * 4 - 2)} 36.4L${n(34.4 - i * 4 - 4)} 39.6`).join(''), paper = `M10.4 10.4C10.4 8.4 11.8 7 13.8 7H31C33 7 34.4 8.4 34.4 10.4V39.6${teeth}Z`;
  return `<defs>${down(id, 'p', '#ffffff', '#eef3fa')}</defs><ellipse cx="24.6" cy="42.2" rx="13" ry="1.9" fill="${shadow}"/><g transform="rotate(5 24 24) translate(1.4 0)"><path d="${paper}" fill="#1e2a3b" opacity=".1" transform="translate(.8 1.2)"/><path d="${paper}" fill="url(#${id}p)"/>
    <rect x="14.4" y="11.4" width="10" height="3" rx="1.5" fill="${SB.ink}"/><rect x="14.4" y="18" width="9" height="2" rx="1" fill="#b9cbe0"/><rect x="26.4" y="18" width="4" height="2" rx="1" fill="#b9cbe0"/><rect x="14.4" y="22.4" width="7" height="2" rx="1" fill="#b9cbe0"/><rect x="26.4" y="22.4" width="4" height="2" rx="1" fill="#b9cbe0"/>
    <path d="M14.4 27.4H30.4" stroke="#b9cbe0" stroke-width="1.1" stroke-dasharray="1.9 1.5"/><rect x="14.4" y="30" width="6" height="2.8" rx="1.4" fill="${SB.ink}"/><rect x="23.4" y="30" width="7" height="2.8" rx="1.4" fill="${SB.mid}"/></g>`; }, size, true);

// Test och utveckling: a road cone. Work is going on here.
const coneArt = (size = 44) => tile2(ST, (shadow, id) => `<defs><linearGradient id="${id}a" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#f7a25c"/><stop offset=".45" stop-color="#ee7f36"/><stop offset="1" stop-color="#cc5a17"/></linearGradient>
      <clipPath id="${id}c"><path d="M21.6 8.6C21.9 7.4 22.8 6.8 24 6.8C25.2 6.8 26.1 7.4 26.4 8.6L34 36.4H14Z"/></clipPath></defs><ellipse cx="24" cy="41.6" rx="18" ry="2.4" fill="${shadow}"/>
    <rect x="7.6" y="35" width="32.8" height="5.6" rx="2.6" fill="#a94712"/><rect x="7.6" y="34" width="32.8" height="5" rx="2.5" fill="url(#${id}a)"/>
    <g clip-path="url(#${id}c)"><rect x="10" y="6" width="28" height="31" fill="url(#${id}a)"/><path d="M10 14.6C18 17.4 30 17.4 38 14.6V20.2C30 23 18 23 10 20.2ZM10 25.4C18 28.4 30 28.4 38 25.4V31.4C30 34.4 18 34.4 10 31.4Z" fill="#fffaf2"/><path d="M27 6H38V37H31.4Z" fill="#7c2f07" opacity=".12"/></g>`, size, true);

// ---------------------------------------------------------------- S24 the page

// Each learner's settings, as they hold today: 42 days before Elin's test, with Hela vägen to 20 March, and Noah in the
// free version, who has just begun and has not booked a test.
const TODAY_SET = '25 december 2026';
const SET_ELIN = { ...PG_ELIN, way: ['Till och med 20 mars 2027', 1], bought: '349 kr, 20 december 2026', licence: 0, level: 1, day: ['5', '5 februari, om 42 dagar'], app: 'Svenska', other: 'English', speed: 'Normal fart', buzz: true,
  mail: 'elin@exempel.se', waiting: 0, version: 'Senaste versionen' };
const SET_NOAH = { ...PG_FREE, way: ['Se vad som ingår i Hela vägen', 0], licence: 0, level: 0, day: ['', 'Inget prov bokat än'], app: 'Svenska', other: 'Inget', speed: 'Normal fart', buzz: true,
  mail: 'noah@exempel.se', waiting: 0, version: 'Senaste versionen' };
const SET_NOBODY = { nobody: true, way: SET_NOAH.way, app: 'Svenska', other: 'Inget', speed: 'Normal fart', buzz: true, version: 'Senaste versionen' };
const LEVEL_NAMES = LEVELS.map(([name]) => name);

// The head: Home's, standing still, with the learner's name and the way to the card. Without an account it says what an
// account is for, and the way in stands at the same place.
const SET_BODY = 240;
const setRing = L => { const [cx, cy] = ARC_RING; return `<div class="collar" style="left:${cx - 51}px;top:${cy - 51}px"></div><div class="ringat" style="left:${cx - 46}px;top:${cy - 46}px">${L.nobody
  ? ring({}, 92, 0, HEAD_BLUE.track) : L.exact === undefined ? ring(cardOf(L.who), 92, 0, HEAD_BLUE.track) : ringWithMark(cardOf(L.who), 92, L.exact / WHOLE.scored, HEAD_BLUE.track, passShare, HEAD_BLUE.ink)}</div>`; };
const headAsk = (name, label, tap = false) => `<i class="hvask stask${tap ? ' tap' : ''}">${icon(name, 16, 'var(--accent)', 2.2)}${label}</i>`;
const setWords = (L, { tap = false, style = '' } = {}) => `<div class="stwords"${style ? ` style="${style}"` : ''}><div class="ptitle"${!L.nobody && L.who.name.length > 14 ? ' style="font-size:20px"' : ''}>${L.nobody ? 'Spara det du gör' : L.who.name}</div>
    ${L.nobody ? headAsk('user-round', 'Logga in', tap) : headAsk('pencil', 'Ändra namn och bild', tap)}</div>`;
const setHead = (L, opts) => `<div class="pghead sthead">${headField(ARC_HEAD, HEAD_BLUE, 236)}${setWords(L, opts)}${setRing(L)}</div>`;
// Once the page has scrolled, the head is the slim bar of Home, with the card in it.
const setSlim = L => `<div class="pgslim">${headField(`M0 0 H${PW} V84 C296 85 168 87.5 0 88 Z`, HEAD_BLUE, 90)}<div class="collar slim"></div><div class="ringat" style="left:331px;top:36px">${L.nobody
  ? ring({}, 36, 0, HEAD_BLUE.track) : L.exact === undefined ? ring(cardOf(L.who), 36, 0, HEAD_BLUE.track) : ringWithMark(cardOf(L.who), 36, L.exact / WHOLE.scored, HEAD_BLUE.track, passShare, HEAD_BLUE.ink)}</div></div>`;

// A row: its drawing, its name, what holds now, and the way on, or a switch where the row itself is the choice.
const switchOf = (on, tap = false) => `<span class="stswitch${on ? ' on' : ''}${tap ? ' tap' : ''}"><i></i></span>`;
const setRow = (art, name, line, { end = wayChev(), tap = false, fresh = false } = {}) => `<div class="mrow2${tap ? ' tap" data-tx=".62' : ''}"><div class="mart">${art}</div><div class="txt"><div class="name">${name}</div><div class="line">${fresh ? `<b class="stnew">${line}</b>` : quiet(line)}</div></div>${end}</div>`;
const setCard = (title, rows, { end = '', foot = '', cls = '' } = {}) => `<div class="hcard white prmore ${title ? '' : 'one '}${foot ? 'stfoot ' : ''}${cls}">${title ? `<div class="chead2"><span>${title}</span>${end}</div>` : ''}${rows.join('<div class="hair2"></div>')}${foot}</div>`;
// What the account holds: everything saved, or how many answers wait for a connection.
const savedMark = L => L.waiting ? `<span class="stsaved">${icon('refresh-cw', 15, 'var(--muted)', 2.2)}${L.waiting} svar väntar</span>` : `<span class="stsaved">${markOf(16)}Allt är sparat</span>`;
const newMark = (size = 44) => cornerMark('var(--accent)', '<path d="M12 7v9.2M8 12.6l4 4 4-4" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>', size);
// The first row says which version the learner has (D-208). What the learner has bought stands right under what it opens,
// and a learner who has bought nothing has no such row.
const wayCard = (L, tap) => setCard('', [setRow(wayArt(44, L.way[1]), L.way[1] ? 'Du har Hela vägen' : 'Du har gratisversionen', L.way[0], { tap: tap === 'way' }), ...(L.bought ? [setRow(receiptArt(), 'Köp och kvitton', L.bought, { tap: tap === 'bought' }).replace('data-tx=".62"', 'data-tx=".86"')] : [])]);
const studyCard = (L, tap) => setCard('Ditt plugg', [
  setRow(licenceArt(44, L.licence), 'Körkort', `${PACKAGES[L.licence].name}, ${PACKAGES[L.licence].licence.toLowerCase().replace(/ (\w+)$/, (_, c) => ` ${c.toUpperCase()}`)}`, { tap: tap === 'licence' }),
  setRow(levelArt(44, L.level), 'Nivå', LEVEL_NAMES[L.level], { tap: tap === 'level' }),
  setRow(dayArt(44, L.day[0]), 'Provdag', L.day[1], { tap: tap === 'day' })]);
const soundCard = (L, tap) => setCard('Språk och ljud', [
  setRow(globeArt(), 'Appens språk', L.app, { tap: tap === 'app' }), setRow(bubblesArt(), 'Andra språk', L.other, { tap: tap === 'other' }),
  setRow(speakerArt(), 'Uppläsning', L.speed, { tap: tap === 'speed' }), setRow(buzzArt(), 'Vibrationer', 'När du svarar och sparar', { end: switchOf(L.buzz, tap === 'buzz') })]);
const signOutRow = (tap = false) => `<div class="stout${tap ? ' tap" data-tx=".3' : ''}">Logga ut</div>`;
const accountCard = (L, tap) => setCard('Konto', [setRow(mailArt() + (L.changed ? doneMark() : ''), 'E-postadress', L.mail, { tap: tap === 'mail' })], { end: savedMark(L), foot: signOutRow(tap === 'out') });
const appCard = (L, tap) => setCard('Appen', [
  setRow(appArt() + (L.newer ? newMark() : ''), 'Version 1.0.0', L.newer ? 'Ny version finns' : L.version, { tap: tap === 'version', fresh: L.newer }),
  setRow(tourArt(), 'Se touren igen', 'Vad du kan göra i appen', { tap: tap === 'tour' })]);
const testerCard = tap => setCard('', [setRow(coneArt(), 'Test och utveckling', 'Hoppa i tiden och ändra åtkomst', { tap: tap === 'tester' })]).replace('data-tx=".62"', 'data-tx=".86"');
const textLinks = (tap = '') => `<div class="hvsmall stlinks">${[['privacy', 'Integritet'], ['terms', 'Användarvillkor'], ['code', 'Öppen källkod']].map(([id, name]) => `<span${tap === id ? ' class="tap"' : ''}>${name}</span>`).join('')}</div>`;
const setCards = (L, tap) => `${wayCard(L, tap)}${L.nobody ? '' : studyCard(L, tap)}${soundCard(L, tap)}${L.nobody ? '' : accountCard(L, tap)}${appCard(L, tap)}${L.tester ? testerCard(tap) : ''}${textLinks(tap)}`;

// The page, at its top or at its end, where the head is the slim bar.
const settingsPage = (L, { end = false, tap = '', sheet = '' } = {}) => `<div class="phone"><div class="layer hvlayer">${end ? '' : setHead(L, { tap: tap === 'head' })}
      <div class="part prpage stpage"${end ? ' data-to="end" data-end="838"' : ''} style="top:${SET_BODY}px">${setCards(L, tap)}</div></div>
    ${end ? setSlim(L) : ''}<div class="footfade stfade"></div><div class="round">${icon('arrow-left', 24, 'var(--text)')}</div><div class="crumb">${partPill(PG).replace('Framsteg', 'Inställningar')}</div>
    <div class="gb"></div>${sheet}${statusBar}</div>`;

// The rows in their other states, beside the phones.
const SET_LONG = { ...SET_ELIN, who: { ...ELIN_WHO, name: 'Maximiliana-Alexandra' }, mail: 'maximiliana.alexandra.lindstrom@exempel.se' };
const SET_BUSY = { ...SET_ELIN, waiting: 12, newer: true };
const setState = (id, text, card) => `<div class="cap2"><b>${id}</b> ${text}</div>${card}`;
const wayIs = (line, open) => wayCard({ way: [line, open] });
const boughtIs = line => setCard('', [setRow(receiptArt(), 'Köp och kvitton', line)]);
const dayIs = (day, line) => setCard('', [setRow(dayArt(44, day), 'Provdag', line)]);
const versionIs = (line, newer = false) => setCard('', [setRow(appArt() + (newer ? newMark() : ''), 'Version 1.0.0', line, { fresh: newer })]);
const SET_STATES = [
  [['Hela vägen', 'with access', wayIs('Till och med 20 mars 2027', 1)], ['Hela vägen', 'in the last week', wayIs('7 dagar kvar, till och med 1 januari', 1)], ['Hela vägen', 'when it has ended', wayIs('Hela vägen tog slut 20 mars 2027', 0)], ['Hela vägen', 'in the free version', wayIs('Se vad som ingår i Hela vägen', 0)]],
  [['Provdag', 'booked', dayIs('5', '5 februari, om 42 dagar')], ['Provdag', 'on the day', dayIs('5', 'Idag, 5 februari')], ['Provdag', 'after the test', dayIs('5', 'Var 5 februari')], ['Provdag', 'without a day', dayIs('', 'Inget prov bokat än')]],
  [['Version', 'the newest', versionIs('Senaste versionen')], ['Version', 'when there is a newer one', versionIs('Ny version finns', true)], ['Konto', 'when answers wait, and with a long address', accountCard({ ...SET_LONG, waiting: 12 })]],
];

// ---------------------------------------------------------------- the choices, each in a sheet over the page

// Ditt kort: the name and the picture of S31, with the card beside the title, which changes with every letter and press.
// The name stands so high that the keyboard never covers it, and nothing moves when it opens.
const cardSheet = ({ who = ELIN_WHO, typing = false } = {}) => sheetOf(`<div class="stcardtop"><div><h3>Ditt kort</h3><p>Bara du ser det.</p></div>${learnerCard({ width: 146, ...cardOf(who) })}</div>
    <div class="label">Förnamn eller smeknamn</div><div class="field${typing ? ' focus' : ''}"><span>${who.name}</span>${typing ? caret : ''}</div>
    <div class="faces">${[{ letter: who.name[0] }, ...AVATARS].map(a => `<div class="face">${a.letter ? initial(a.letter, 70) : avatar(a, 70)}${a === who.photo ? `<div class="ring"></div><div class="chk">${icon('check', 15, '#ffffff', 3)}</div>` : ''}</div>`).join('')}</div>
    <div class="btn2">Klar</div>`, 'stsheet stcard');

// One choice of a few, in the shape of S31: the chosen one has the blue edge and the check. It holds at once.
const choiceOf = (on, name, line = '', end = '') => `<div class="choice${on ? ' on' : ''}"><div class="what"><b>${name}</b>${line ? `<span>${line}</span>` : ''}</div>${end}<i class="stcheck">${on ? icon('check', 24, 'var(--accent)') : ''}</i></div>`;
const choiceSheet = (title, line, choices, { note = '', cls = '' } = {}) => sheetOf(`<h3>${title}</h3><p>${line}</p>${note}<div class="choices">${choices.join('')}</div><div class="btn2">Klar</div>`, `stsheet ${cls}`);
const LEVEL_DOES = ['Varje moment börjar med texten.', 'Varje moment börjar med frågor.', 'Nästa steg blir ett helt prov.'];
const levelSheet = (chosen = 1) => choiceSheet('Din nivå', 'Din plan ändras direkt.', LEVEL_NAMES.map((name, i) => choiceOf(i === chosen, name, LEVEL_DOES[i])));
const licenceSheet = () => sheetOf(`<h3>Ditt körkort</h3><p>Fler körkort kommer efter hand.</p>${licenceStep().match(/<div class="cards">[\s\S]*<\/div>\s*<\/div>\s*$/)[0].replace(/<\/div>\s*$/, '')}<div class="btn2">Klar</div>`, 'stsheet stlicence');
const SPOKEN = ['Svenska', 'English', 'العربية', 'Soomaali'];
const appLanguage = () => choiceSheet('Appens språk', 'Appens texter byts direkt.', SPOKEN.map((name, i) => choiceOf(i === 0, name)));
const otherLanguage = () => choiceSheet('Andra språk', 'Byt språk på en fråga med ett tryck.', ['Inget', ...SPOKEN.slice(1)].map((name, i) => choiceOf(i === 1, name)));
// Uppläsning: each speed reads the sentence as it is chosen. The sentence stands there too, for a learner who has the
// sound off.
const speedSheet = (chosen = 1) => choiceSheet('Uppläsning', 'Tryck på en fart så hör du den.', [['Långsam', '0,75×'], ['Normal', '1×'], ['Snabb', '1,25×'], ['Snabbast', '1,5×']].map(([name, times], i) => choiceOf(i === chosen, name, '', `<span class="sttimes">${times}</span>`)),
  { note: payNote('Håll alltid ett säkert avstånd.', 'volume-2') });
const testDaySheet = () => calendarSheet({ month: 'Februari 2027', first: 0, days: 28, chosen: 5 });

// ---------------------------------------------------------------- the app and the account

// The version, in the same places whatever the answer is: what the app knows, the switch, the button and the other way.
const turning = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="9" stroke="#c9dcf2" stroke-width="3"/><path d="M12 3a9 9 0 0 1 9 9" stroke="var(--accent)" stroke-width="3" stroke-linecap="round"/></svg>`;
const newDisc = '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="var(--accent)"/><path d="M12 6.6v10M7.6 12.4l4.4 4.4 4.4-4.4" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const VERSIONS = {
  asking: [turning, 'Letar efter en ny version', 'Klar', ''],
  latest: [markOf(20), 'Du har den senaste versionen', 'Klar', 'Leta igen'],
  newer: [newDisc, 'Det finns en ny version', 'Uppdatera nu', 'Inte nu'],
  offline: [icon('wifi-off', 20, 'var(--muted)', 2.2), 'Ingen uppkoppling', 'Försök igen', 'Stäng'],
};
const versionSheet = (kind, { auto = false, tap = '' } = {}) => { const [mark, says, button, other] = VERSIONS[kind];
  return sheetOf(`<div class="bart pgart">${appArt(56)}</div><h3>Version 1.0.0</h3><p>${kind === 'newer' ? 'Appen startar om, och allt finns kvar.' : 'Uppdaterad 24 december 2026.'}</p>
    <div class="facts stfacts"><div class="stsays">${mark}<b>${says}</b></div><div>Uppdatera automatiskt${switchOf(auto, tap === 'auto')}</div></div>
    <div class="btn2${tap === 'button' ? ' tap" data-tx=".78' : ''}">${button}</div><div class="quiet2">${other}</div>`, 'stsheet'); };
// The sign-out asks once, and says what stays and what waits.
const signOutSheet = ({ waiting = 0, tap = false } = {}) => sheetOf(`<div class="stout2">${learnerCard({ width: 112, ...cardOf(ELIN_WHO) })}</div><h3>Vill du logga ut?</h3><p>Allt du har gjort finns kvar på ditt konto.</p>
    ${waiting ? payNote(`${waiting} svar skickas när du loggar in här.`, 'refresh-cw') : ''}<div class="btn2${tap ? ' tap" data-tx=".78' : ''}">Logga ut</div><div class="quiet2">Avbryt</div>`, 'stsheet');

// ---------------------------------------------------------------- S25 the new address

// The two envelopes of the sign-in as the app draws them (SentMail.tsx and OpenMail.tsx), beside the title.
let mailIds = 0;
const mailBeside = open => { const id = `ml${mailIds++}`, ink = '#1e2a3b', stars = Array.from({ length: 6 }, (_, i) => [90, 30, 150].map(deg => { const a = deg * Math.PI / 180, dx = 2.7 * Math.cos(a), dy = 2.7 * Math.sin(a), x = 96.5 + i * 10.2; return `M${n(x - dx)} ${n(57 - dy)}L${n(x + dx)} ${n(57 + dy)}`; }).join('')).join('');
  return `<div class="pic" style="top:${n(40 - 96 * 130 / 160)}px"><svg width="96" height="78" viewBox="40 14 160 130" style="display:block" aria-hidden="true"><defs><clipPath id="${id}"><path d="M50 86C44 50 78 20 120 20C162 20 196 46 194 86C192 122 160 142 120 140C80 138 56 120 50 86Z"/></clipPath></defs>
    <path d="M50 86C44 50 78 20 120 20C162 20 196 46 194 86C192 122 160 142 120 140C80 138 56 120 50 86Z" fill="#eaf1fb"/><g clip-path="url(#${id})" fill="none" stroke="#d9e3f0" stroke-width="1.5"><path d="M30 120C70 102 100 124 140 112C170 104 190 118 210 110"/><path d="M30 134C72 116 104 140 142 128C172 120 192 134 212 126"/></g>
    <circle cx="184" cy="26" r="4.5" fill="none" stroke="#a9c7e8" stroke-width="2"/><circle cx="192" cy="112" r="3" fill="#7faeeb"/>
    ${open ? `<ellipse cx="122" cy="127" rx="44" ry="3.5" fill="${ink}" opacity=".08"/><g transform="rotate(-10 122 96)"><path d="M77 70L122 34L167 70Z" fill="#d6e5f8" stroke="${ink}" stroke-width="2.5" stroke-linejoin="round"/><rect x="76" y="66" width="92" height="58" rx="8" fill="#d6e5f8" stroke="${ink}" stroke-width="2.5"/>
        <rect x="87" y="32" width="70" height="80" rx="6" fill="#ffffff" stroke="${ink}" stroke-width="2.5"/><path d="M98 42H122" stroke="#a9c7e8" stroke-width="3" stroke-linecap="round"/><path d="${stars}" stroke="#29588e" stroke-width="2" stroke-linecap="round"/>
        <path d="M76 70L122 98L168 70V116Q168 124 160 124H84Q76 124 76 116Z" fill="#ffffff" stroke="${ink}" stroke-width="2.5" stroke-linejoin="round"/><g stroke="#a9c7e8" stroke-width="2" stroke-linecap="round"><path d="M81 119L110 102"/><path d="M163 119L134 102"/></g></g>`
      : `<ellipse cx="124" cy="134" rx="34" ry="4" fill="${ink}" opacity=".08"/><g transform="rotate(-10 122 72)"><rect x="76" y="42" width="92" height="62" rx="8" fill="#ffffff" stroke="${ink}" stroke-width="2.5"/><g stroke="#a9c7e8" stroke-width="2" stroke-linecap="round"><path d="M80 101L111 74"/><path d="M164 101L133 74"/></g><path d="M80 46L122 78L164 46" fill="none" stroke="${ink}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></g>`}</svg></div>`; };
const NEW_MAIL = 'elin.berg@exempel.se';
// The address and the code stand where S02 and S03 have them, so that a learner who has signed in knows the way.
const addressStep = ({ typed = '', problem = '' } = {}) => `<div class="content"><div class="display">Byt e-post</div>${mailBeside(false)}
    <p class="body intro">${rowsOf('Vi skickar en kod till din nya adress.', `Nu har du ${SET_ELIN.mail}.`)}</p><div class="label">Ny e-postadress</div>
    <div class="field${problem ? ' bad' : ''}">${typed ? `<span>${typed}</span>` : '<span class="ph">namn@exempel.se</span>'}</div>${problem ? err('circle-x', problem)('') : ''}</div>`;
const codeStep = ({ digits = '', right = false } = {}) => `<div class="content"><div class="display">Kolla din e-post</div>${mailBeside(true)}
    <p class="body intro">${rowsOf('Om ingen annan använder adressen har', `vi skickat en kod till <span class="addr">${NEW_MAIL}</span>.`)}</p>
    <div class="codes">${Array.from({ length: 6 }, (_, i) => `${i === 3 ? '<div class="split"></div>' : ''}<div class="cell${right ? ' ok' : i === digits.length ? ' active' : ''}">${digits[i] ? `<span>${digits[i]}</span>` : i === digits.length ? caret : ''}</div>`).join('')}</div>
    ${right ? `<div class="done" style="margin-top:14px">${badge}<span>Din adress är bytt.</span></div>`
      : `<div class="stclock"><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.4" fill="none" stroke="var(--accent)" stroke-width="2"/></svg>Koden går ut om <b>9:57</b></div>`}</div>`;
const s25 = kind => ({
  address: () => phone({ pages: [[addressStep(), 0]], foot: { labels: [['Skicka kod', 1]] } }),
  typed: () => phone({ pages: [[addressStep({ typed: NEW_MAIL }), 0]], foot: { labels: [['Skicka kod', 1]] } }).replace('class="btn"', 'class="btn tap" data-tx=".78"'),
  same: () => phone({ pages: [[addressStep({ typed: SET_ELIN.mail, problem: 'Det är redan din adress.' }), 0]], foot: { labels: [['Skicka kod', 1]] } }),
  code: () => phone({ pages: [[codeStep(), 0]], foot: { top: 450, labels: [['Byt adress', 1]] }, keyboard: numberPad(1).replace(CODE, '482 913') }).replace('<div class="quiet"></div>', `<div class="stspam">${icon('mail', 16, 'var(--accent)', 2)}Hittar du den inte? Titta i skräpposten.</div>`),
  right: () => phone({ pages: [[codeStep({ digits: '482913', right: true }), 0]], back: 0 }),
}[kind]());

// ---------------------------------------------------------------- S26 and S27, something to read

// The slim bar stands still when a text opens from the foot of the page, and the text has the type of a lesson.
const readScreen = (body, foot = '') => `<div class="phone"><div class="layer">${body}</div><div class="pgslim stread">${headField(`M0 0 H${PW} V84 C296 85 168 87.5 0 88 Z`, HEAD_BLUE, 90)}</div><div class="footfade stfade"></div>
    <div class="round">${icon('arrow-left', 24, 'var(--text)')}</div><div class="crumb">${partPill(PG).replace('Framsteg', 'Inställningar')}</div><div class="gb"></div>${foot}${statusBar}</div>`;
const TERMS = [['Om tjänsten', ['Teoriproffs är en app som hjälper dig att plugga till kunskapsprovet för körkort&nbsp;B. Appen finns just nu som en sluten pilot för inbjudna testare, och piloten kostar ingenting.', 'Namn driver piloten som privatperson. Du når Namn på namn@exempel.se.']],
  ['Vem som kan vara testare', ['Du behöver en inbjudan till din e‑postadress, och du måste vara minst 15&nbsp;år. Är du under 18 år måste din vårdnadshavare godkänna de här villkoren innan du blir inbjuden.', 'Kontot är personligt. Låt ingen annan använda dina inloggningskoder eller ditt konto.']]];
const textPage = () => readScreen(`<div class="part sttext"><div class="llabel">Version 1.1, gäller från 24 december 2026</div><div class="ltitle">Användarvillkor</div>
    ${TERMS.map(([heading, paragraphs]) => `<h4>${heading}</h4>${paragraphs.map(p => `<p>${p}</p>`).join('')}`).join('')}</div>`);
// Each package with its version and licence. A press opens the whole licence under the row, as today.
const OPEN_SOURCE = [['@babel/runtime', '7.29.16', 'MIT'], ['@expo-google-fonts/readex-pro', '0.4.1', 'MIT och OFL-1.1'], ['@expo/dom-webview', '58.0.2', 'MIT'], ['expo', '58.1.0', 'MIT'], ['i18next', '27.2.12', 'MIT'], ['lucide-react-native', '1.91.0', 'ISC'], ['react', '19.3.0', 'MIT'], ['react-native', '0.88.1', 'MIT'], ['zod', '4.6.7', 'MIT']];
const codePage = (open = 0) => readScreen(`<div class="part sttext"><div class="llabel">77 paket och 189 bibliotek</div><div class="ltitle">Öppen källkod</div><p class="stintro">${rowsOf('Appen är byggd med det här.', 'Licenserna står på originalspråk.')}</p>
    <div class="hcard white prmore stcode">${OPEN_SOURCE.map(([name, version, licence], i) => `<div class="stpack"><div><b>${name}</b><span>${version} · ${licence}</span></div>${icon(i === open ? 'chevron-down' : 'chevron-right', 20, HV_INK, 2.2)}</div>${i === open ? '<div class="stlic">MIT License<br><br>Copyright (c) 2014-present Sebastian McKenzie and other contributors<br><br>Permission is hereby granted, free of charge, to any person obtaining a copy of this software …</div>' : ''}`).join('')}</div></div>`);

// ---------------------------------------------------------------- S51 the purchases and their receipts

// The newest purchase stands open as a paper receipt, so that one press on the row and one on the button give the file.
// Earlier purchases stand under it, and a press on one changes the paper. The numbers are those of the order.
const kr = (value, whole = false) => `${value.toLocaleString('sv-SE', { minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: whole ? 0 : 2 })}&nbsp;kr`;
const BOUGHT_ELIN = { months: '3 månader', price: 349, day: '20 december 2026', time: '14:32', until: '20 mars 2027', by: 'App Store', id: '7F3A 21C9' };
const BOUGHT_AMINA = { months: '1 månad', price: 199, day: '21 december 2026', time: '08:15', until: '21 januari 2027', by: 'Google Play', id: '58D0 E4B7' };
const paid = chip('good', 'Betalt', true);
const paper = (B, { mark = paid, lasts, note = '' } = {}) => `<div class="rcwrap"><div class="rcpaper"><div class="rchead">${appArt(40)}<div><b>Teoriproffs</b><span>Kvitto</span></div>${mark}</div>
    <div class="rcitem"><b>Hela vägen, ${B.months}</b><span>${lasts ?? `Gäller till och med ${B.until}`}</span></div>
    <div class="rcrows">${[['Köpt', `${B.day}, ${B.time}`], ['Betalsätt', B.by], ['Köpnummer', B.id]].map(([k, v]) => `<div>${k}<b>${v}</b></div>`).join('')}</div>
    <div class="rctotal">Totalt<b>${kr(B.price, true)}</b></div><div class="rcvat">${note || `Varav moms 25&nbsp;%: ${kr(B.price * 0.2)}`}</div></div></div>`;
const receiptPage = (B, { title = 'Ditt köp', earlier = [], tap = false, sheet = '', store = `Se köpet i ${B.by}`, ...how } = {}) => readScreen(`<div class="part sttext"><div class="llabel">Betalt en gång, inget förnyas</div><div class="ltitle">${title}</div>${paper(B, how)}
    ${earlier.length ? setCard('Tidigare köp', earlier.map(E => setRow(receiptArt(), E.months, `${kr(E.price, true)}, ${E.day}`))) : ''}</div>`, `${footOf('Ladda ner kvitto', { tap, quiet: store })}${sheet}`);
// The phone's own sheet for a file, drawn simply. Apple or Google draws the real one.
const fileSheet = `<div class="dim"></div><div class="hvstore rcfile"><div class="rcdoc"><i>PDF</i><div><b>Kvitto Teoriproffs 2026-12-20</b><span>PDF, 1 sida</span></div></div>
    ${[['folder', 'Spara i Filer'], ['mail', 'Skicka med mejl'], ['printer', 'Skriv ut']].map(([name, label]) => `<div class="rcway">${label}${icon(name, 22, '#111318', 1.8)}</div>`).join('')}<div class="pad2"></div></div>`;
// The file itself: the receipt, and the confirmation of the agreement that the buyer has to get in a form that lasts
// (lag 2005:59, 2 kap. 4 §).
const receiptFile = B => `<div class="rca4"><div class="rcatop">${appArt(38)}<b>Teoriproffs</b><h1>Kvitto</h1></div>
    <div class="rcacols"><div><small>Säljare</small>Företagets namn<br>Organisationsnummer<br>Adress och e-post</div><div><small>Köpare</small>${SET_ELIN.mail}</div><div><small>Köpnummer</small>${B.id}<br>${B.day}<br>kl. ${B.time}</div></div>
    <div class="rcatable"><div class="on"><b>Hela vägen, bil, ${B.months}</b><b>${kr(B.price * 0.8)}</b></div><div><span>Till och med ${B.until}</span></div><div><span>Moms 25&nbsp;%</span><span>${kr(B.price * 0.2)}</span></div><div class="sum"><b>Totalt</b><b>${kr(B.price)}</b></div></div>
    <p>Betalt med ${B.by} den ${B.day} kl. ${B.time}.</p><h2>Det här gäller</h2><p>Köpet betalas en gång och förnyas inte.</p><p>Du ville börja direkt och vet att ångerrätten på 14 dagar då inte gäller.</p><p>Garantin ger 60 dagar gratis om du var provklar men inte klarade provet.</p></div>`;

// ---------------------------------------------------------------- from Home to the settings

// The head on its way, at `at` of the motion. The blue, the arc, the ring and the card stand still. Home's words and its
// gear are gone after the first third, and the name, the way to the card and the way back come where they were. The two
// white cards of Home become the first two of the page, the third comes from below, and Home's sheet goes down, so that
// no frame is empty.
const SET_HOME = { ...ELIN_NEXT, sub: '42 dagar till provet' };
const settingsHome = () => homeSays(screenNext(SET_HOME, { minutes: 7, goal: 30 })).replace('<div class="round gear">', '<div class="round gear tap">');
const SET_TOPS = [[240, 143], [395, 256], [663, 322]];
const settingsGrowing = (at, L = SET_ELIN) => { const into = clamp((at - 0.3) / 0.45), gone = clamp(1 - at / 0.33), soft = k => `opacity:${n(k)}`, cards = [wayCard(L), studyCard(L), soundCard(L)];
  const card = (html, i) => { const [top, height] = [0, 1].map(k => lerp((HOME_CARDS[i] ?? [852, SET_TOPS[i][1]])[k], SET_TOPS[i][k], at)); return `<div class="pgmove stmove" style="top:${n(top)}px;height:${n(height)}px"><div style="${soft(into)}">${html}</div></div>`; };
  return `<div class="phone"><div class="layer"><div class="pghead sthead">${headField(ARC_HEAD, HEAD_BLUE, 236)}${setWords(L, { style: soft(into) })}${setRing(L)}</div>${cards.map(card).join('')}</div><div class="footfade stfade"></div>
    <div class="hx" style="${soft(gone)}">${headGear}</div><div class="round" style="${soft(into)}">${icon('arrow-left', 24, 'var(--text)')}</div><div class="crumb" style="${soft(into)}">${partPill(PG).replace('Framsteg', 'Inställningar')}</div>
    <div style="position:absolute;inset:0;transform:translateY(${n(at * 220)}px)">${footNext(SET_HOME, greenAt(SET_HOME.share))}</div><div class="gb"></div>${statusBar}</div>`; };

// ---------------------------------------------------------------- S50 the page of a tester

// The page has the shape of the settings, in their linen, with the cone in the place of the learner's card. Its title is
// the moment that holds now, and the pill leads to the app as it is with that. Orange, the colour of the cone, says what
// is changed, here and in the tag on Home.
const TEST_HEAD = { top: '#ebe2d2', bottom: '#e9dfcd', line: '#f6efe3', ink: ST.ink, track: '#f4efe6' };
const TEST = { tint: '#fde8d6', ink: '#7d3a10', now: '#bd5212' };
const MOMENTS_TEST = [['Första starten', 'Som på en ny telefon'], ['Dag 1', 'Ett konto, och inget är gjort än'], ['Två veckor in', 'Två prov gjorda, under gränsen'], ['Provklar', 'Fem dagar kvar till provet'],
  ['Provdagen', 'Uppvärmning, och sedan provet'], ['Dagen efter', 'Hur gick provet?']];
const TESTER = { ...SET_ELIN, who: { name: 'Testare', photo: avatarOf('beard'), exam: 'Prov 5 februari' }, mail: 'haidar@test.se', tester: true };
const TEST_ASIS = { moment: -1, bought: true, left: ['Till och med 25 mars 2027'], day: ['25', 'Idag, 25 december'], update: ['Senaste versionen'], answers: ['0', 'Allt är skickat'] };
const TEST_FREE = { ...TEST_ASIS, bought: false };
const TEST_TWO = { moment: 2, bought: true, left: ['Till och med 25 mars 2027'], day: ['25', 'Idag, 25 december'], update: ['Senaste versionen'], answers: ['214', 'Allt är skickat'] };
const TEST_CHANGED = { ...TEST_TWO, day: ['5', '5 februari, inte idag', true], update: ['Ny version', true] };
// What the tester chooses: a box with the content, and the server as a cloud.
const boxArt = (size = 44) => tile2(ST, (shadow, id) => `<defs>${down(id, 'a', '#78abe0', '#3f78b8')}${down(id, 'b', '#ffffff', '#e9f0f9')}</defs><ellipse cx="24" cy="41.4" rx="16.4" ry="2.2" fill="${shadow}"/>
    <path d="M8.6 17.4L24 24.4V41L10.4 34.6C9.3 34.1 8.6 33 8.6 31.8Z" fill="url(#${id}a)"/><path d="M39.4 17.4L24 24.4V41L37.6 34.6C38.7 34.1 39.4 33 39.4 31.8Z" fill="#2f659f"/><path d="M8.6 17.4L24 10.4L39.4 17.4L24 24.4Z" fill="#1b3a60"/>
    <path d="M13 17.2L22.6 5.6L36.2 13.4L26.6 22.6Z" fill="url(#${id}b)"/><path d="M18.4 15L23.4 9M21.6 17L28 10.4M25 18.8L31.6 12.6" stroke="#9cc3ec" stroke-width="1.5" stroke-linecap="round"/>
    <path d="M8.6 17.4L24 24.4L19.4 29L4.6 21.8Z" fill="#b9d8f5"/><path d="M39.4 17.4L24 24.4L28.6 29L43.4 21.8Z" fill="#9cc3ec"/>`, size, true);
const cloudArt = (size = 44) => tile2(ST, (shadow, id) => `<defs>${down(id, 'a', '#ffffff', '#dbe7f5')}${down(id, 'b', '#6fa3da', '#2b5c93')}</defs><ellipse cx="24" cy="41.6" rx="13" ry="2" fill="${shadow}"/>
    <path d="M14.4 31.4C9.6 31.4 6 27.9 6 23.4C6 19.2 9.1 15.9 13.2 15.4C14.6 10.6 18.9 7.4 24.2 7.4C30.1 7.4 34.7 11.3 35.7 16.7C39.6 17.2 42.4 20.2 42.4 24C42.4 28.2 39.1 31.4 34.8 31.4Z" fill="#1e2a3b" opacity=".08" transform="translate(.6 1.5)"/>
    <path d="M14.4 31.4C9.6 31.4 6 27.9 6 23.4C6 19.2 9.1 15.9 13.2 15.4C14.6 10.6 18.9 7.4 24.2 7.4C30.1 7.4 34.7 11.3 35.7 16.7C39.6 17.2 42.4 20.2 42.4 24C42.4 28.2 39.1 31.4 34.8 31.4Z" fill="url(#${id}a)"/>
    <path d="M24 18.6V37M17.4 31L24 37.6L30.6 31" fill="none" stroke="url(#${id}b)" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"/>`, size, true);
const planeArt = (size = 44) => tile2(ST, (shadow, id) => `<defs>${down(id, 'a', '#ffffff', '#dbe7f5')}${down(id, 'b', '#8bb8e6', '#4a83c2')}</defs><ellipse cx="24" cy="42" rx="12.5" ry="1.9" fill="${shadow}"/>
    ${[['translate(.8 1.9)', '#1e2a3b', '#1e2a3b', '#1e2a3b', ' opacity=".1"'], ['', `url(#${id}b)`, '#2f659f', `url(#${id}a)`, '']].map(([move, left, right, body, soft]) => `<g transform="${move} translate(1.2 -2.2) rotate(45 24 24) translate(24 24) scale(.86) translate(-24 -24)"${soft}>
      <path d="M22 17.6L5 29.8C4.4 30.3 4 31 4 31.8V34.4L22 30.2Z" fill="${left}"/><path d="M26 17.6L43 29.8C43.6 30.3 44 31 44 31.8V34.4L26 30.2Z" fill="${right}"/>
      <path d="M22.4 35.4L16.2 40.2C15.8 40.5 15.6 41 15.6 41.5V43.2L22.4 41.4Z" fill="${left}"/><path d="M25.6 35.4L31.8 40.2C32.2 40.5 32.4 41 32.4 41.5V43.2L25.6 41.4Z" fill="${right}"/>
      <path d="M24 3.6C26.6 3.6 28.2 7.6 28.2 12V33.6C28.2 38.4 26 44.4 24 44.4C22 44.4 19.8 38.4 19.8 33.6V12C19.8 7.6 21.4 3.6 24 3.6Z" fill="${body}"/>${soft === '' ? '<path d="M21.6 11.4C22 9.6 22.8 8.6 24 8.6C25.2 8.6 26 9.6 26.4 11.4C24.9 12.2 23.1 12.2 21.6 11.4Z" fill="#1b3a60"/>' : ''}</g>`).join('')}`, size, true);
const testLine = ([text, changed]) => changed ? `<b class="ttnew">${text}</b>` : quiet(text);
const testerRow = (art, name, value, opts) => setRow(art, name, '', opts).replace(quiet(''), testLine(value));
const testSteps = (now, tap = -1) => setCard('Hoppa till', [`<div class="esteps ttsteps">${MOMENTS_TEST.map(([name, line], i) => `<div class="estep${i === tap ? ' tap" data-tx=".66' : ''}"><i class="enum${i === now ? ' on' : ''}">${i + 1}</i><div class="ttwhat"><div class="name">${name}${i === now ? '<span class="ttnow">Nu</span>' : ''}</div><div class="line">${line}</div></div>${wayChev()}</div>`).join('')}</div>`]);
// The account: one press goes between the free version and a bought account, and each keeps what it had. A purchase can
// be made up here, so that its receipt can be seen without the whole way through the offer.
const testAccount = (T, tap) => setCard('Kontot', [`<div class="ttseg">${[['Gratis', !T.bought], ['Köpt', T.bought]].map(([name, on], i) => `<span class="${on ? 'on' : ''}${tap === (i ? 'paid' : 'free') ? ' tap' : ''}">${on ? icon('check', 18, 'var(--accent)', 2.6) : ''}${name}</span>`).join('')}</div>${
  testerRow(wayArt(44, T.bought ? 1 : 0), 'Tid kvar', T.bought ? T.left : ['Bara för ett köpt konto'], { tap: tap === 'left', end: T.bought ? wayChev() : '' }).replace('mrow2', T.bought ? 'mrow2' : 'mrow2 off')}`,
  testerRow(receiptArt(), 'Simulera ett köp', ['Kvitto direkt, utan pengar'], { tap: tap === 'buy' })]);
const testChange = (T, tap) => setCard('Ändra en sak', [testerRow(dayArt(44, T.day[0]), 'Dag', T.day.slice(1), { tap: tap === 'day' }), testerRow(boxArt(), 'Innehåll', ['Testpaketet'], { tap: tap === 'content' }), testerRow(cloudArt(), 'Uppdatering', T.update, { tap: tap === 'update' }),
  testerRow(planeArt(), 'Utan uppkoppling', ['Som i flygplansläge'], { end: switchOf(false) })]);
const testAbout = (T, tap) => setCard('Om bygget', [`<div class="ttfacts">${[['Version', '1.0.0, utveckling'], ['Innehåll', 'Testpaketet, 24 december'], ['Svar på telefonen', T.answers[0]], ['Synk', T.answers[1]]].map(([k, v]) => `<div>${k}<b>${v}</b></div>`).join('')}</div>`],
  { foot: `<div class="stout${tap === 'share' ? ' tap" data-tx=".3' : ''}">Dela</div>` });
const testHead = (T, tap) => { const [cx, cy] = ARC_RING; return `<div class="pghead sthead tthead">${headField(ARC_HEAD, TEST_HEAD, 236)}<div class="stwords"><div class="ptitle">${T.moment < 0 ? 'Appen idag' : MOMENTS_TEST[T.moment][0]}</div>${headAsk('house', 'Se appen', tap === 'see')}</div>
    <div class="collar" style="left:${cx - 51}px;top:${cy - 51}px"></div><div class="ttcone" style="left:${cx - 41}px;top:${cy - 43}px">${coneBig}</div></div>`; };
const coneBig = coneArt(82).replace(/<rect[^>]*\/>/, '');
const testPill = '<span class="tagpill ttpill">Test och utveckling</span>';
const testSlim = `<div class="pgslim">${headField(`M0 0 H${PW} V84 C296 85 168 87.5 0 88 Z`, TEST_HEAD, 90)}<div class="collar slim"></div><div class="ttcone slim">${coneArt(34).replace(/<rect[^>]*\/>/, '')}</div></div>`;
const testerPage = (T, { end = false, tap = '', step = -1, sheet = '' } = {}) => `<div class="phone"><div class="layer hvlayer">${end ? '' : testHead(T, tap)}
      <div class="part prpage stpage"${end ? ' data-to="end" data-end="838"' : ''} style="top:${SET_BODY}px">${testAccount(T, tap)}${testSteps(T.moment, step)}${testChange(T, tap)}${testAbout(T, tap)}<div class="hvsmall stlinks"><span${tap === 'reset' ? ' class="tap"' : ''}>Nollställ appen</span></div></div></div>
    ${end ? testSlim : ''}<div class="footfade stfade"></div><div class="round">${icon('arrow-left', 24, 'var(--text)')}</div><div class="crumb">${testPill}</div><div class="gb"></div>${sheet}${statusBar}</div>`;
// A moment asks first, and says what the app will hold, so that the tester knows what to look for.
const jumpSheet = (i, facts) => sheetOf(`<div class="bart pgart">${coneArt(56)}</div><h3>Hoppa till ${MOMENTS_TEST[i][0]}?</h3><p>Ersätter det haidar@test.se har gjort här.</p>
    <div class="facts stfacts">${facts.map(([k, v]) => `<div>${k}<b>${v}</b></div>`).join('')}</div><div class="btn2">Hoppa</div><div class="quiet2">Avbryt</div>`, 'stsheet');
// The numbers are those of the test package, with its 9 moments and 90 questions.
const JUMP_TWO = [['Moment förstådda', '5 av 9'], ['Svar', '214, och 12 i Dina fel'], ['Hela prov', '2, bäst 49 av 65'], ['Trolig poäng', '46, gränsen är 52'], ['Riktiga provet', 'Om 42 dagar']];
const leftSheetOf = () => choiceSheet('Tid kvar', 'Så länge gäller Hela vägen.', [['Hela tiden', 'Till och med 25 mars 2027'], ['7 dagar kvar', 'Till och med 1 januari 2027'], ['Har tagit slut', 'Tog slut 24 december 2026']].map(([name, line], i) => choiceOf(i === 0, name, line)));
// A purchase on the test server: the package, and what the store answers. The answers that stop a purchase are still
// chosen in the purchase itself (SWR-APP-315), because they leave no receipt.
const fakeBuySheet = () => sheetOf(`<h3>Simulera ett köp</h3><p>Inga pengar dras.</p><div class="ttseg packs">${[['1 månad', '199 kr'], ['3 månader', '349 kr'], ['12 månader', '599 kr']].map(([name, price], i) => `<span${i === 1 ? ' class="on"' : ''}><b>${name}</b>${price}</span>`).join('')}</div>
    <div class="choices">${[['Betalt', 'Kvittot kommer direkt'], ['Väntar på godkännande', 'Godkänns av sig självt efter 20 sekunder'], ['Återbetalt', 'Åtkomsten tar slut']].map(([name, line], i) => choiceOf(i === 0, name, line)).join('')}</div>
    <div class="btn2 tap" data-tx=".78">Simulera köpet</div><div class="quiet2">Avbryt</div>`, 'stsheet');
const BOUGHT_TEST = { months: '3 månader', price: 349, day: '25 december 2026', time: '14:32', until: '25 mars 2027', by: 'Testservern', id: 'TEST 0001' };
const daySheet = () => choiceSheet('Dag', 'Dagen går bara framåt.', [['Idag', '25 december'], ['Imorgon', '26 december'], ['Om en vecka', '1 januari']].map(([name, line], i) => choiceOf(i === 0, name, line)).concat(choiceOf(false, 'En annan dag', 'Välj i kalendern').replace(/<i class="stcheck"><\/i>/, `<i class="stcheck">${wayChev()}</i>`)));
const contentSheet = () => choiceSheet('Innehåll', 'Hela appen byter direkt.', [['Bil B', 'Utkasten till det riktiga innehållet'], ['Testpaketet', '90 frågor och 9 moment']].map(([name, line], i) => choiceOf(i === 1, name, line)));
const updateSheet = () => choiceSheet('Uppdatering', 'Så svarar servern när appen letar.', ['Senaste versionen', 'Ny version', 'Ingen uppkoppling'].map((name, i) => choiceOf(i === 0, name)));
const resetSheet = () => sheetOf(`<div class="bart pgart">${coneArt(56)}</div><h3>Nollställa appen?</h3><p>Allt på telefonen raderas, för alla konton.</p><div class="btn2">Nollställ</div><div class="quiet2">Avbryt</div>`, 'stsheet');
// Home, as long as something is changed: a small tag beside the gear, which leads back to the page.
const testHome = (tag, L = {}, { tap = false, today = { minutes: 7, goal: 30 }, foot = {} } = {}) => (L.score ? html => html : homeSays)(screenNext({ ...SET_HOME, who: TESTER.who, share: 5 / 9, doors: { ...SET_HOME.doors, book: '5 förstådda, 1 att läsa igen' }, ...L }, today, foot)).replace('<div class="round gear">', `<div class="tttag${tap ? ' tap' : ''}">Test: ${tag}</div><div class="round gear">`);

const SETTINGS_VIEW = {
  elin: () => settingsPage(SET_ELIN), elinend: () => settingsPage(SET_ELIN, { end: true }), busyend: () => settingsPage(SET_BUSY, { end: true }),
  noah: () => settingsPage(SET_NOAH), nobody: () => settingsPage(SET_NOBODY), long: () => settingsPage(SET_LONG), longend: () => settingsPage(SET_LONG, { end: true }),
  
  card: () => settingsPage(SET_ELIN, { sheet: cardSheet() }), cardname: () => settingsPage(SET_ELIN, { sheet: cardSheet({ typing: true }) + nameKeyboard().replace('Amin<', 'Eli<').replace('Amina', 'Elin').replace('Amira', 'Elina') }),
  licence: () => settingsPage(SET_ELIN, { sheet: licenceSheet() }), level: () => settingsPage(SET_ELIN, { sheet: levelSheet() }), day: () => settingsPage(SET_ELIN, { sheet: testDaySheet() }),
  app: () => settingsPage(SET_ELIN, { sheet: appLanguage() }), other: () => settingsPage(SET_ELIN, { sheet: otherLanguage() }), speed: () => settingsPage(SET_ELIN, { sheet: speedSheet() }),
  asking: () => settingsPage(SET_ELIN, { end: true, sheet: versionSheet('asking') }), latest: () => settingsPage(SET_ELIN, { end: true, sheet: versionSheet('latest') }),
  newer: () => settingsPage(SET_BUSY, { end: true, sheet: versionSheet('newer', { tap: 'button' }) }), offline: () => settingsPage(SET_ELIN, { end: true, sheet: versionSheet('offline') }),
  out: () => settingsPage(SET_ELIN, { end: true, sheet: signOutSheet() }), outwaiting: () => settingsPage(SET_BUSY, { end: true, sheet: signOutSheet({ waiting: 12 }) }),
  address: () => s25('address'), typed: () => s25('typed'), same: () => s25('same'), code: () => s25('code'), right: () => s25('right'),
  changed: () => settingsPage({ ...SET_ELIN, mail: NEW_MAIL, changed: true }, { end: true }), text: () => textPage(), source: () => codePage(),
  // The page behind the row "Hela vägen", as the app has it since WP-080.
  bought: () => settingsPage(SET_ELIN, { tap: 'bought' }), receipt: () => receiptPage(BOUGHT_ELIN, { tap: true }), file: () => receiptPage(BOUGHT_ELIN, { sheet: fileSheet }),
  several: () => receiptPage(BOUGHT_AMINA, { title: 'Dina köp', earlier: [{ months: '1 månad', price: 199, day: '20 november 2026' }] }),
  refunded: () => receiptPage(BOUGHT_ELIN, { mark: chip('quiet', 'Återbetalt', true), lasts: 'Gällde till och med 22 december 2026', note: 'Återbetalt 22 december 2026' }),
  tested: () => receiptPage(BOUGHT_TEST, { mark: '<span class="fchip lg rctest">Test</span>', note: 'Inga pengar drogs', store: '' }),
  receiptfile: () => receiptFile(BOUGHT_ELIN), way: () => WAY_VIEW.already(), home: settingsHome, growing: () => settingsGrowing(0.55),
};
const TESTER_VIEW = {
  account: () => testerPage(TEST_ASIS, { tap: 'free' }), free: () => testerPage(TEST_FREE, { tap: 'buy' }), buy: () => testerPage(TEST_FREE, { sheet: fakeBuySheet() }), left: () => testerPage(TEST_ASIS, { sheet: leftSheetOf() }), bought: () => SETTINGS_VIEW.tested(),
  homefree: () => testHome('gratis', { ...GUEST, who: { ...TESTER.who, exam: '' }, share: 1 / 9, doors: { ...GUEST.doors } }, { today: { minutes: 3, goal: 15 } }),
  asis: () => testerPage(TEST_ASIS), page: () => testerPage(TEST_TWO), pageend: () => testerPage(TEST_TWO, { end: true }), changed: () => testerPage(TEST_CHANGED, { end: true }),
  row: () => settingsPage(TESTER, { end: true, tap: 'tester' }), tapstep: () => testerPage(TEST_ASIS, { step: 2 }), jump: () => testerPage(TEST_ASIS, { sheet: jumpSheet(2, JUMP_TWO) }),
  day: () => testerPage(TEST_TWO, { end: true, sheet: daySheet() }), content: () => testerPage(TEST_TWO, { end: true, sheet: contentSheet() }),
  update: () => testerPage(TEST_TWO, { end: true, sheet: updateSheet() }), reset: () => testerPage(TEST_TWO, { end: true, sheet: resetSheet() }),
  home: () => testHome('dag 14', {}, { tap: true }), homeday: () => testHome('5 februari', { sub: 'Provet idag', next: AMINA_TESTDAY.next }, { today: { testDay: true }, foot: { bring: 'Ta med giltig legitimation till provet.' } }),
};
