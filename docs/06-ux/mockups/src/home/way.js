// Hela vägen for WP-080 (#210), in the flow that the PO approved on 2026-12-24 (D-203): the offer (S28), what the
// learner buys, the opened road, and the way after the real test. The name is the picture: the edge of the page's
// head is the learner's own road. The car stands where the free version ends, at a closed barrier, the flag stands on
// the test day, and the road goes as far as the chosen package does. The offer is at night, in the navy of the app's
// locks, with the headlights on the barrier. With the purchase the barrier opens and it turns day, in the blue of
// Home's head. Loads after progress.js and uses the pieces of Home, Övning, Prov, Din plan and Framsteg. Sizes are dp
// on an iPhone 15 (393 × 852), and the learners and their numbers are made up. Today is 20 December 2026 for Elin
// and Noah, 21 December for Amina, nine days before her test, and 6 February 2027 after Elin's test.

// The two lights of the page: `ink` writes the lines under the title, `line` draws the contour lines.
const NIGHT = { top: '#173354', bottom: '#2c5b92', line: '#4674ab', title: '#ffffff', ink: '#d9e6f5', pill: '#33608f', pillInk: '#ffffff', pole: '#f1f4f8', night: 1 };
const DAY = { ...HEAD_BLUE, title: '#1e2a3b', ink: '#1b3a60', pill: '#c9dcf2', pillInk: '#1b3a60', pole: FLAG_INK, night: 0 };
// Between them the field, its lines and the tag's pill go over, while the words change at once in the middle, so that
// they never stand grey on grey.
const lightAt = day => { const c = {}; for (const key of Object.keys(NIGHT)) c[key] = key === 'night' ? 1 - day : ['title', 'ink', 'pillInk', 'pole'].includes(key) ? (day < 0.5 ? NIGHT : DAY)[key] : mixHex(NIGHT[key], DAY[key], day); return c; };

// ---------------------------------------------------------------- the road

// A road along the lower edge of the head: tall with room for the scene, or low on the pages where the learner has
// something to do.
const roadOf = (curve, height, body) => {
  const t = x => { let lo = 0, hi = 1; for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (bend(curve, mid)[0] < x) lo = mid; else hi = mid; } return (lo + hi) / 2; };
  const y = x => bend(curve, t(x))[1];
  const turn = x => { const at = t(x), [ax, ay] = bend(curve, Math.max(0, at - 0.01)), [bx, by] = bend(curve, Math.min(1, at + 0.01)); return Math.atan2(by - ay, bx - ax) * 180 / Math.PI; };
  const points = (from, to, dy = 0) => { const a = t(from), b = t(to); return Array.from({ length: 61 }, (_, i) => { const [px, py] = bend(curve, a + (b - a) * i / 60); return `${n(px)} ${n(py + dy)}`; }); };
  return { height, body, y, turn, path: (from, to, dy) => `M${points(from, to, dy).join('L')}`, field: `M0 0H${PW}L${points(0, PW).reverse().join('L')}Z` };
};
const TALL = roadOf([[-24, 305], [146, 310], [258, 247], [PW + 24, 235]], 350, 346);
const LOW = roadOf([[-24, 234], [140, 238], [262, 214], [PW + 24, 207]], 270, 266);
const ROAD_W = 27;
let wayIds = 0;

// The barrier at the end of the free version, seen from above as the road is: a striped arm on its housing at the
// near side of the road. `open` turns it from across the road, 0, to along its side, 1.
const barrier = (road, x, open) => { const id = `wb${wayIds++}`, foot = ROAD_W / 2 + 9, len = ROAD_W + 15;
  return `<g transform="translate(${x} ${n(road.y(x))}) rotate(${n(road.turn(x))})">
    <defs><clipPath id="${id}"><rect x="-3.2" y="${-len}" width="6.4" height="${len}" rx="3.2"/></clipPath>
      <linearGradient id="${id}g" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffffff" stop-opacity=".5"/><stop offset=".5" stop-color="#ffffff" stop-opacity="0"/><stop offset="1" stop-color="#1e2a3b" stop-opacity=".22"/></linearGradient>
      <linearGradient id="${id}h" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#707782"/><stop offset="1" stop-color="#3a4048"/></linearGradient></defs>
    <g transform="translate(0 ${foot}) rotate(${n(open * 84)})"><rect x="-1.2" y="${-len + 2.4}" width="6.4" height="${len}" rx="3.2" fill="#0f1b2c" opacity=".26"/>
      <g clip-path="url(#${id})"><rect x="-3.2" y="${-len}" width="6.4" height="${len}" fill="#fffdf6"/>${[0, 1, 2, 3].map(i => `<path d="M-3.4 ${n(-len + 3.6 + i * 11.6)}l6.8 -2.4v6l-6.8 2.4z" fill="#eaa81c"/>`).join('')}
        <rect x="-3.2" y="${-len}" width="6.4" height="${len}" fill="url(#${id}g)"/></g></g>
    <rect x="-6" y="${foot - 6}" width="13.4" height="13.4" rx="4" fill="#0f1b2c" opacity=".24"/>
    <rect x="-6.6" y="${foot - 7}" width="13.2" height="13.2" rx="4" fill="url(#${id}h)"/><circle cx="0" cy="${foot - 0.4}" r="2.5" fill="#c9ced5"/></g>`; };
// The flag of Din plan on the test day, with the finish line across the road.
const wayFlag = (road, x, c) => { const id = `wf${wayIds++}`, y = road.y(x) - ROAD_W / 2 - 1.5, k = 3.2;
  const squares = (px, py) => `x="${n(px)}" y="${n(py)}" width="${2 * k}" height="${2 * k}" patternUnits="userSpaceOnUse"`;
  const checks = `<rect width="${2 * k}" height="${2 * k}" fill="#ffffff"/><rect width="${k}" height="${k}" fill="${FLAG_INK}"/><rect x="${k}" y="${k}" width="${k}" height="${k}" fill="${FLAG_INK}"/>`;
  return `<defs><pattern id="${id}" ${squares(0, 0)}>${checks}</pattern><pattern id="${id}l" ${squares(-k, -ROAD_W / 2)}>${checks}</pattern></defs>
    <g transform="translate(${x} ${n(road.y(x))}) rotate(${n(road.turn(x))})"><rect x="${-k}" y="${-ROAD_W / 2}" width="${2 * k}" height="${ROAD_W}" fill="url(#${id}l)"/></g>
    <ellipse cx="${x + 1}" cy="${n(y + 0.6)}" rx="8" ry="2.3" fill="#0f1b2c" opacity=".24"/><path d="M${x} ${n(y)}V${n(y - 42)}" stroke="${c.pole}" stroke-width="2.4" stroke-linecap="round"/>
    <path transform="translate(${x + 1.2} ${n(y - 41.4)})" d="M0 .8C6 -2 11 3 19.2 0V16C11 19 6 14 0 16.8Z" fill="url(#${id})" stroke="${c.pole}" stroke-width="1" stroke-linejoin="round"/>`; };
// The headlights at night: two soft beams from the car's lamps, which end at the barrier.
const beams = (road, x, reach, light) => { if (light <= 0) return ''; const id = `wl${wayIds++}`;
  return `<g transform="translate(${n(x)} ${n(road.y(x))}) rotate(${n(road.turn(x))})" opacity="${n(light)}"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff3c9" stop-opacity=".78"/><stop offset=".55" stop-color="#fff0c0" stop-opacity=".3"/><stop offset="1" stop-color="#ffefc0" stop-opacity="0"/></linearGradient></defs>
    ${[-5.4, 5.4].map(y => `<path d="M17 ${y - 2}L${n(reach)} ${n(y * 1.6 - 8)}V${n(y * 1.6 + 8)}L17 ${y + 2}Z" fill="url(#${id})"/>`).join('')}</g>`; };

// The head: its field, the road along its edge and what stands on the road. `end` is where the chosen package ends:
// past the page's edge when it lasts, and else the road stops there and only its marks go on to the flag.
const WAY_CAR = 58, WAY_GATE = 104, WAY_TEST = 322;
const wayHead = ({ road = TALL, day = 0, at = WAY_CAR, open = 0, end = PW + 24, flag = WAY_TEST, date = '', gate = WAY_GATE, more = '' } = {}) => {
  const c = lightAt(day), id = `wr${wayIds++}`, stop = Math.min(end, PW + 24), h = road.height;
  const topo = `<svg class="hvtopo" width="${PW}" height="${h}" viewBox="0 0 ${PW} ${h}" aria-hidden="true"><defs><clipPath id="${id}c"><path d="${road.field}"/></clipPath>
      <radialGradient id="${id}m" gradientUnits="userSpaceOnUse" cx="${PW}" cy="250" r="250" gradientTransform="translate(0 100) scale(1 .6)"><stop offset="0" stop-color="#fff"/><stop offset=".42" stop-color="#fff" stop-opacity=".8"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
      <mask id="${id}k"><rect width="${PW}" height="${h}" fill="url(#${id}m)"/></mask></defs><g clip-path="url(#${id}c)"><path d="${TOPO}" transform="translate(-6 40)" fill="none" stroke="${c.line}" stroke-width="1.2" mask="url(#${id}k)"/></g></svg>`;
  return `<div class="hvhead" style="height:${h}px">${headField(road.field, c, h, false)}${topo}
    <svg class="hvroad" width="${PW}" height="${h}" viewBox="0 0 ${PW} ${h}" aria-hidden="true"><defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${n(at)}" y2="0"><stop offset="0" stop-color="${ROAD_GREEN[0]}"/><stop offset="1" stop-color="${ROAD_GREEN[1]}"/></linearGradient></defs>
      ${stop < PW ? `<path d="${road.path(stop - 4, PW + 20)}" fill="none" stroke="${mixHex('#ffffff', c.bottom, 0.12)}" stroke-width="${ROAD_W}"/><path d="${road.path(stop, PW + 20, 0.8 - ROAD_W / 2)}${road.path(stop, PW + 20, ROAD_W / 2 - 0.8)}" fill="none" stroke="#8c9cb0" stroke-width="1.6" stroke-dasharray="4 5" stroke-linecap="round"/>` : ''}
      <path d="${road.path(-22, stop, 3)}" fill="none" stroke="#0f1b2c" stroke-opacity=".15" stroke-width="${ROAD_W}"/>
      <path d="${road.path(-22, stop)}" fill="none" stroke="${ROAD_EDGE}" stroke-width="${ROAD_W}"/><path d="${road.path(-22, stop)}" fill="none" stroke="${ROAD_ASPHALT}" stroke-width="${ROAD_W - 5}"/>
      <path d="${road.path(-22, at)}" fill="none" stroke="${ROAD_GREEN_EDGE}" stroke-width="${ROAD_W}"/><path d="${road.path(-22, at)}" fill="none" stroke="url(#${id})" stroke-width="${ROAD_W - 5}"/>
      <path d="${road.path(-22, stop)}" fill="none" stroke="#ffffff" stroke-width="1.8" stroke-dasharray="8 7"/>
      ${flag ? wayFlag(road, flag, c) : ''}${more}${beams(road, at, (gate || at + 60) - at + 22, c.night)}${gate ? barrier(road, gate, open) : ''}${car(at, road.y(at), road.turn(at) - 90, 1.24, SKY)}</svg>
    ${flag && date ? `<div class="hvdate" style="right:${PW - flag + 11}px;top:${n(road.y(flag) - 56)}px;color:${c.title}">${date}</div>` : ''}</div>`;
};
const theTest = (day, label = 'Ditt prov') => `<span>${label}</span><b>${day}</b>`;
// Without a test day the flag asks for it, and the answer is saved in Din plan too.
const askDay = (label = 'Välj provdag', tap = false) => `<i class="hvask${tap ? ' tap' : ''}">${icon('calendar', 17, 'var(--accent)')}${label}</i>`;

// The tile of Hela vägen, for Inställningar and the popups about it: the road ahead at night, with the barrier across
// it, 0, or open, 1.
const wayArt = (size = 56, open = 1) => tile2({ tint: NIGHT.top, pill: NIGHT.bottom }, (shadow, id) => `<defs><linearGradient id="${id}r" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7b838f"/><stop offset="1" stop-color="#4c535d"/></linearGradient>
      <linearGradient id="${id}h" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#eef1f5"/><stop offset="1" stop-color="#b4bcc7"/></linearGradient><clipPath id="${id}a"><rect x="0" y="-2.3" width="31" height="4.6" rx="2.3"/></clipPath></defs>
    <path d="M12.6 48C17.6 37 22.4 27 24.4 15.4H28.8C30.4 27 35.6 37 41.4 48Z" fill="url(#${id}r)"/><path d="M12.6 48C17.6 37 22.4 27 24.4 15.4M28.8 15.4C30.4 27 35.6 37 41.4 48" fill="none" stroke="#dfe5ec" stroke-width="1.1"/>
    ${[[17.6, 20, 0.9], [23.4, 27, 1.3], [31, 36, 1.8], [40.6, 47, 2.4]].map(([from, to, w], i) => `<path d="M26.7 ${from}V${to}" stroke="#ffffff" stroke-width="${w}"/>`).join('')}
    <ellipse cx="9.6" cy="42" rx="6.4" ry="1.6" fill="#0a1626" opacity=".45"/>
    <g transform="translate(9.4 30.4) rotate(${n(-open * 52)})"><g clip-path="url(#${id}a)"><rect x="0" y="-2.3" width="31" height="4.6" fill="#fffdf6"/>${[0, 1, 2, 3].map(i => `<path d="M${n(5.4 + i * 7.4)} -2.4h3.8l-1.6 4.8h-3.8z" fill="#eaa81c"/>`).join('')}</g></g>
    <rect x="6.2" y="27.4" width="6.4" height="14.6" rx="1.9" fill="url(#${id}h)"/><circle cx="9.4" cy="30.8" r="1.3" fill="#5d6673"/>`, size, true);

// ---------------------------------------------------------------- the packages

const PACKS = [{ name: '1 månad', price: 199 }, { name: '3 månader', price: 349 }, { name: '12 månader', price: 599 }];
const packCards = (chosen, fits, tap = -1) => `<div class="hvpacks">${PACKS.map(({ name, price }, i) => `<div class="hvpack${i === chosen ? ' on' : ''}${tap === i ? ' tap' : ''}">${i === fits ? '<i class="hvfit">Passar dig</i>' : ''}
    <b>${name}</b><div class="hvprice">${price}<small>kr</small></div></div>`).join('')}</div>`;
// How far the package goes: against the test day in words, with the colour of meaning, and its last day.
const markOf = (size = 18) => passedMark.replace('width="16" height="16"', `width="${size}" height="${size}"`);
const shortMark = `<svg class="pmark" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="${FLAG.gap.mark}"/><path d="M12 6.4v7" stroke="#fff" stroke-width="2.8" stroke-linecap="round"/><circle cx="12" cy="17.4" r="1.7" fill="#fff"/></svg>`;
const lasts = (says, until, kind = 'good') => `<div class="hvsays"><b>${kind === 'good' ? markOf() : kind === 'gap' ? shortMark : ''}${says}</b><span>Gäller till och med ${until}.</span></div>`;

// ---------------------------------------------------------------- the cards under them

const HV_INK = '#1b3a60';
const wayChev = (size = 20) => icon('chevron-right', size, HV_INK, 2.2);
// What opens: the parts as Home has them, each with its drawing, what it gives and its number in the release.
const coachTile = size => `<div class="hvcoach" style="width:${size}px;height:${size}px">${coachFace(size, `hc${wayIds++}`)}</div>`;
const OPENS = [
  [s => bookIcon2(s, true, THEORY), 'Teorikunskap', 'Läs eller lyssna på teorin', '60', 'moment'],
  [s => signsIcon2(s, true), 'Vägmärken', 'Vad varje skylt betyder', '324', 'skyltar'],
  [s => practiceIcon2(s, true), 'Övning', 'Förklaring till varje svar', '2&nbsp;140', 'frågor'],
  [s => examIcon2(s, true), 'Prov', 'Precis som det riktiga', '70', 'frågor'],
  [coachTile, 'AI-coachen', 'Svarar när du undrar', '20', 'om dagen'],
];
const wayRow = (art, name, line, end = '') => `<div class="mrow2"><div class="mart">${art}</div><div class="txt"><div class="name">${name}</div><div class="line">${quiet(line)}</div></div>${end}</div>`;
const wayRows = (title, rows, cls = '') => `<div class="hcard white prmore ${cls}">${title ? cardHead(title) : ''}${rows.join('<div class="hair2"></div>')}</div>`;
const opensCard = (title = 'Det här öppnas', { first = false, mark = () => '' } = {}) => wayRows(title, OPENS.map(([art, name, line, figure, unit], i) => wayRow(art(44) + mark(i), name, line, `<div class="hvfig"><b>${figure}</b><span>${unit}</span></div>`)), `hvopens${first ? ' first' : ''}`);
// Provklar: what the learner does each day, how close a pass is, and where the app says provklar, as in Framsteg.
const planLine = ['Din plan', 'Säger vad du gör idag'], ringLine = ['Framsteg', 'Visar din chans att klara provet'];
const readyCard = wayRows('Du vet när du är redo', [wayRow(planIcon2(0.5, 44, true), ...planLine), wayRow(progressArt(44), ...ringLine)
  + `<div class="hvten">${Array.from({ length: 10 }, (_, i) => `<i${i < 9 ? ` style="background:${fillOf(FLAG.good)}"` : ''}></i>`).join('')}<s></s><span>Provklar</span></div>`], 'hvready');
// The guarantee, with the learner's own card and its check, and the way to its terms.
const wayLink = (label, tap = false) => `<div class="hvlink${tap ? ' tap' : ''}"><span>${label}</span>${wayChev(18)}</div>`;
const sureCard = (who, { tap = false } = {}) => `<div class="hcard white prchart hvsure">${cardHead('Provklar men inte godkänd?')}
    <div class="hvpromise">${learnerCard({ width: 96, ...cardOf(who), check: 1 })}<p>${rowsOf('Då får du 60 dagar till, gratis.', 'Det gäller tills du klarar det.')}</p></div>${wayLink('Så fungerar garantin', tap)}</div>`;
const knowCard = `<div class="hcard white prchart hvknow">${cardHead('Bra att veta')}${[['Dina framsteg är kvar', 'Också när tiden har tagit slut.'], ['Mobil och surfplatta', 'Du kan logga in på 3 enheter.'], ['Under 18 år?', 'Fråga en förälder innan du köper.']]
  .map(([name, line]) => `<div><b>${name}</b><span>${line}</span></div>`).join('')}</div>`;
const smallLinks = '<div class="hvsmall"><span>Villkor</span><span>Integritet</span><span>Återställ köp</span></div>';

// ---------------------------------------------------------------- the page

const wayTag = c => `<span class="tagpill" style="background:${c.pill};color:${c.pillInk}">Hela vägen</span>`;
const wayStatus = (day, time = '14:32') => (day < 0.5 ? statusBar.replace('class="sb"', 'class="sb" style="color:#ffffff"') : statusBar).replace('14:32', time);
// `scroll` moves the page: the head and the cards go up together, under a slim bar in the head's light.
const wayPage = ({ road = TALL, day = 0, title, sub, head = {}, body, foot = '', scroll = 0, sheet = '', time }) => { const c = lightAt(day);
  return `<div class="phone"><div class="layer hvlayer" style="transform:translateY(${-scroll}px)">${wayHead({ road, day, ...head })}
      <div class="part" style="top:88px"><div class="ptitle" style="color:${c.title}">${title}</div><div class="psub hvsub" style="color:${c.ink}">${sub}</div></div>
      <div class="part prpage" style="top:${road.body}px">${body}</div></div>
    ${scroll > 60 ? `<div class="hvslim">${headField(`M0 0H${PW}V84C296 85 168 87.5 0 88Z`, c, 90, false)}</div>` : ''}<div class="footfade ${foot.includes(`top:${BUTTON_TOP - 56}px`) || foot.includes('hvsoon') ? 'over' : 'low'}"></div>
    <div class="round">${icon('arrow-left', 24, 'var(--text)')}</div><div class="crumb">${wayTag(c)}</div>
    <div class="gb"></div>${foot}${sheet}${wayStatus(day, time)}</div>`; };

// ---------------------------------------------------------------- S28 the offer

const ELIN_WHO = LEARNERS.elin, NOAH_WHO = LEARNERS.noah, AMINA_WHO = LEARNERS.amina;
const PAY_ONCE = rowsOf('Alla frågor, hela prov och din egen plan.', 'Du betalar en gång och inget förnyas.');
const chooseFoot = (i, opts) => footOf(`Köp ${PACKS[i].name} för ${PACKS[i].price}&nbsp;kr`, opts);
const offer = ({ who = ELIN_WHO, chosen = 1, fits = 1, says, until, kind, head, title = `${who.name}s väg till godkänt`, sub = PAY_ONCE, scroll, tap, foot, sheet, sure }) => wayPage({ title, sub, head, scroll, sheet,
  body: `${packCards(chosen, fits, tap)}${lasts(says, until, kind)}${opensCard()}${readyCard}${sureCard(who, { tap: sure })}${knowCard}${smallLinks}`, foot: foot ?? chooseFoot(chosen, { tap: tap === 'button' }) });
const ELIN_OFFER = { says: 'Räcker till provet och 43 dagar till', until: '20 mars 2027', head: { date: theTest('5 februari') } };
const SURE_STEPS = [['Appen säger provklar', 'Inom 7 dagar före provet.'], ['Du laddar upp ditt resultat', 'En bild från Trafikverket räcker.'], ['Du får 60 dagar till', 'Direkt, och igen vid nästa prov.']];
const sureSheet = sheetOf(`<h3>Så fungerar garantin</h3><div class="hcard white prchart hvsteps"><div class="esteps">${SURE_STEPS.map(howRow).join('')}</div></div>
    <p class="pgnote">Garantin gäller alla tre paketen.</p><div class="btn2">Stäng</div>`, 'hvsheet');

// A page without a button of its own has its other way at the button's place.
const quietFoot = label => `<div class="foot" style="top:${BUTTON_TOP}px"><div class="quiet" style="margin:0"><div class="centre">${label}</div></div></div>`;

// ---------------------------------------------------------------- the purchase

// What the learner buys, on one sheet: the facts, the guarantee, a box that is never ticked beforehand (SYS-092), and
// a button that says what it costs.
const payNote = (text, name = 'info') => `<div class="hvnote">${icon(name, 18, HV_INK, 2.2)}<span>${text}</span></div>`;
const buySheet = ({ ticked = false, missed = false, note = '', tap = '' } = {}) => sheetOf(`<h3>Det här köper du</h3>${note}
    <div class="facts hvfacts"><div>Hela vägen<b>3 månader</b></div><div>Gäller till och med<b>20 mars 2027</b></div><div>Förnyas<b>Aldrig</b></div><div>Garanti<b class="hvgo">60 dagar till${icon('chevron-right', 16, 'var(--accent)', 2.2)}</b></div>
      <div class="hvtotal">Att betala, med moms<b>349&nbsp;kr</b></div></div>
    <div class="hvaccept${tap === 'box' ? ' tap" data-tx=".034' : ''}"><div class="box${missed ? ' bad' : ''}">${ticked ? `<div class="fill">${tick(1)}</div>` : ''}</div><p>Jag vill börja direkt och vet att ångerrätten på 14 dagar då inte gäller.</p></div>
    ${missed ? err('circle-x', 'Kryssa i rutan för att gå vidare.')('margin:8px 0 0 36px') : ''}
    <div class="btn2${tap === 'button' ? ' tap" data-tx=".78' : ''}">Betala 349&nbsp;kr</div><div class="quiet2">Inte nu</div>`, 'hvsheet hvbuy');
// The logo's check on a white tile, as the app's own picture in the phone's payment box.
const cubic2 = p => `C${p[2]} ${p[3]} ${p[4]} ${p[5]} ${p[6]} ${p[7]}`, back2 = p => `L${p[6]} ${p[7]}C${p[4]} ${p[5]} ${p[2]} ${p[3]} ${p[0]} ${p[1]}Z`;
const MARK = { wing: [[88.94, 105.14, 147.77, 137.9, 182.37, 188.41, 197.59, 253.31], [88.94, 105.14, 139.89, 105.79, 184.01, 123.91, 219.71, 160.89]],
  left: [[197.59, 253.31, 237.51, 144.28, 315.72, 55.48, 423.58, 9.43], [219.71, 160.89, 269.3, 92.71, 342.78, 35.02, 423.58, 9.43]],
  road: [[208.4, 253, 252.25, 134.15, 345.94, 36.07, 469.5, 0], [310.6, 253, 328.57, 140.64, 392.92, 42.27, 502.98, 0]],
  right: [[320.41, 253, 336.22, 154.23, 390.28, 60.18, 484.61, 15.33], [345.43, 253, 352.93, 157.8, 398.55, 64.88, 484.61, 15.33]] };
const logoTile = size => `<svg class="hvlogo" width="${size}" height="${size}" viewBox="0 0 52 52" aria-hidden="true"><rect width="52" height="52" rx="12" fill="#ffffff"/><g transform="translate(-1.6 13.4) scale(.098)">
    ${[['wing', '#0f2340'], ['left', '#0f2340'], ['road', '#10b07c'], ['right', '#0f2340']].map(([part, fill]) => { const [a, b] = MARK[part]; return `<path d="M${a[0]} ${a[1]}${cubic2(a)}${back2(b)}" fill="${fill}"/>`; }).join('')}
    <path d="M259 254C290 141 357 54 466 7" fill="none" stroke="#ffffff" stroke-width="9" stroke-dasharray="40 26"/></g></svg>`;
// The phone's own payment box, drawn simply. Apple or Google draws the real one.
const storeSheet = (tap = false) => `<div class="dim"></div><div class="hvstore"><div class="hvshead"><b>App Store</b><span>${icon('x', 18, '#6b7280', 2.4)}</span></div>
    <div class="hvsitem">${logoTile(56)}<div><b>Hela vägen, 3 månader</b><span>Teoriproffs</span><span>Engångsköp</span></div></div>
    <div class="hvsrow"><span>Pris</span><b>349,00 kr</b></div><div class="hvspay${tap ? ' tap" data-tx=".78' : ''}">Betala</div><div class="pad2"></div></div>`;

// ---------------------------------------------------------------- S49 the opened road

// What the offer listed is what the learner has now: the same card, at the packages' place, with a check on each part.
const doneMark = (k = 1) => k <= 0 ? '' : cornerMark(FLAG.good.mark, '<path d="M7.6 12.4l3 3 5.8-6.2" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>', 44).replace('style="', `style="transform:scale(${n(k)});`);
const WAY_ON = { day: 1, open: 1, at: 168, date: theTest('5 februari') };
const ELIN_TITLE = 'Elins väg till godkänt', OPENED = ['Vägen är öppen, Elin', rowsOf('Allt är upplåst till och med 20 mars 2027.', 'Du får kvittot på mejl.')];
const YOURS_NOW = 'Det här är ditt nu', YOURS = 'Det här är ditt';
const opened = () => wayPage({ day: 1, head: WAY_ON, title: OPENED[0], sub: OPENED[1], body: opensCard(YOURS_NOW, { first: true, mark: () => doneMark() }), foot: footOf('Fortsätt öva') });
// The motion between them, at `k` from 0 to 1: the barrier opens, the night turns to day, and the car drives on. The
// packages fade, and the list of what opens goes up to their place with its rows in view all the way. There each part
// gets its check, one after the other. The words of the offer are gone before those of S49 come.
const OPENS_TOP = 511;
const opening = k => { const day = smooth(clamp((k - 0.06) / 0.52)), c = lightAt(day), gone = (from, ms) => 1 - clamp((k - from) / ms), come = (from, ms) => clamp((k - from) / ms), rise = smooth(clamp((k - 0.08) / 0.36));
  const words = (title, sub, soft) => soft <= 0 ? '' : `<div class="part" style="top:88px;opacity:${n(soft)}"><div class="ptitle" style="color:${c.title}">${title}</div><div class="psub hvsub" style="color:${c.ink}">${sub}</div></div>`;
  const both = (before, after) => `<span style="opacity:${n(gone(0.06, 0.13))}">${before}</span><span style="opacity:${n(come(0.19, 0.15))}">${after}</span>`;
  return `<div class="phone"><div class="layer hvlayer">${wayHead({ day, open: EASE_OUT(clamp(k / 0.3)), at: lerp(WAY_CAR, WAY_ON.at, smooth(clamp((k - 0.2) / 0.8))), date: theTest('5 februari') })}
      ${words(ELIN_TITLE, PAY_ONCE, gone(0.08, 0.21))}${words(OPENED[0], OPENED[1], come(0.32, 0.17))}
      <div class="part prpage" style="top:${TALL.body}px;opacity:${n(gone(0.02, 0.17))}">${packCards(1, 1)}${lasts(ELIN_OFFER.says, ELIN_OFFER.until)}</div>
      <div class="part prpage" style="top:${n(lerp(OPENS_TOP, TALL.body, rise))}px">${opensCard(`<span class="hvover">${both('Det här öppnas', YOURS_NOW)}</span>`, { first: true, mark: i => doneMark(EASE_OUT(clamp((k - 0.5 - i * 0.06) / 0.16))) })}</div></div>
    <div class="footfade low"></div><div class="round">${icon('arrow-left', 24, 'var(--text)')}</div><div class="crumb">${wayTag(c)}</div><div class="gb"></div>
    <div class="foot" style="top:${BUTTON_TOP}px"><div class="btn">${both('Köp 3 månader för 349&nbsp;kr', 'Fortsätt öva')}</div></div>${wayStatus(day)}</div>`; };
const waiting = wayPage({ day: 0.28, title: 'Köpet är på väg', sub: rowsOf('En förälder behöver godkänna det.', 'Sedan öppnas allt av sig självt.'), head: { date: theTest('5 februari') },
  body: `<div class="hcard white prchart hvwait"><div class="hvwrow"><div><b>3 månader</b><span>349&nbsp;kr</span></div>${chip('gap', 'Väntar på godkännande')}</div></div>${opensCard()}`, foot: footOf('Fortsätt med det som är gratis') });
const already = ({ scroll = 0 } = {}) => wayPage({ day: 1, scroll, title: ELIN_TITLE, sub: rowsOf('Allt är öppet till och med 20 mars 2027.', 'Det är 43 dagar efter ditt prov.'), head: WAY_ON,
  body: `${opensCard(YOURS, { first: true })}${readyCard}${sureCard(ELIN_WHO)}${knowCard}${smallLinks}`, foot: quietFoot('Lägg till mer tid') });
const pilot = offer({ ...ELIN_OFFER, foot: `<div class="hvsoon quiet">Köpet öppnar när Teoriproffs lanseras.</div>${footOf('Fortsätt med det som är gratis')}` });

// ---------------------------------------------------------------- the lock (C52) with the new name

const wayLockSheet = ({ art, title, text, free, all, unit, look = PC, tap = false, button = 'Se Hela vägen', other = 'Inte nu' }) => sheetOf(`<div class="bart pgart">${art}</div><h3>${title}</h3><p>${text}</p>
    ${free === undefined ? '' : `<div class="pgheld"><div><small>Gratis</small><b>${free}</b> ${unit}</div><div style="background:${look.tint};color:${look.ink}"><small>Hela vägen</small><b>${all}</b> ${unit}</div></div>`}
    <div class="btn2${tap ? ' tap" data-tx=".78' : ''}">${button}</div><div class="quiet2">${other}</div>`, 'hvlock');
// Övning as the app has it in the free version, with the row of its lock, and a sheet over a page.
const FREE_HERO = prHero({ label: 'Börja här', title: 'Gratisfrågorna', meter: progressBar(0), figure: '0 av 5', line: rowsOf('En fråga från varje område.', 'Du ser förklaringen efter varje svar.'), art: practiceIcon2(56, true) });
const UNLOCK_ROW = SIGN_IN_ROW.replace(/Logga in för alla [^<]*/, `Lås upp alla ${BANK} frågor`).replace(/50 frågor är fria[^<]*/, '5 frågor är fria att öva på');
const overPage = (page, sheet) => page.replace(/<\/div>\s*$/, `${sheet}</div>`);
const locked56 = (art, ink) => art + cornerMark(ink, '<path d="M8.4 11.2h7.2v5.2H8.4z" fill="#fff" stroke="#fff" stroke-width="1" stroke-linejoin="round"/><path d="M9.9 11V9.2a2.1 2.1 0 0 1 4.2 0V11" fill="none" stroke="#fff" stroke-width="1.6"/>', 56);
const LOCKS = {
  practice: { art: locked56(practiceIcon2(56, true), PC.ink), title: 'Alla 2 140 frågor', text: 'Du får förklaringen till varje svar.', free: 5, all: '2 140', unit: 'frågor', look: PC },
  exam: { art: locked56(examIcon2(56, true), PART.exam.ink), title: 'Hela provet', text: '70 frågor på 50 minuter, som det riktiga.', free: 10, all: 70, unit: 'frågor', look: PART.exam },
  book: { art: locked56(bookIcon2(56, true, THEORY), THEORY.ink), title: 'Alla 60 moment', text: 'Läs eller lyssna på allt som provet tar upp.', free: 3, all: 60, unit: 'moment', look: THEORY },
  signs: { art: locked56(signsIcon2(56, true), PART.signs.ink), title: 'Alla 324 vägmärken', text: 'Du ser vad varje skylt betyder.', free: 41, all: 324, unit: 'skyltar', look: PART.signs },
  coach: { art: coachTile(56), title: 'Dagens frågor är slut', text: 'Du får nya imorgon, eller fler redan nu.', free: 3, all: 20, unit: 'om dagen', look: PC },
  score: { art: progressArt(56, true), title: 'Din troliga poäng', text: 'Den kräver fler svar än gratisfrågorna ger.', free: 15, all: '2 140', unit: 'frågor', look: PG },
};

// What only needs an account, what is free and used up, and the popup of the free version (C53).
LOCKS.progressAccount = { art: progressArt(56, true), title: 'Framsteg kräver ett konto', text: 'Med ett gratis konto ser du hur det går.', button: 'Logga in' };
LOCKS.coachAccount = { ...LOCKS.coach, art: locked56(coachTile(56), PC.ink), title: 'AI-coachen kräver ett konto', text: 'Med ett gratis konto kan du fråga direkt.', button: 'Logga in' };
LOCKS.practiceUsedUp = { ...LOCKS.practice, art: practiceIcon2(56, true), title: 'Gratisfrågorna är slut', text: 'Med Hela vägen får du många fler.' };
LOCKS.examUsedUp = { ...LOCKS.exam, art: examIcon2(56, true), title: 'Gratisprovet är gjort', text: 'Med Hela vägen får du nya frågor varje gång.', other: 'Gör om gratisprovet' };
const freeSheet = account => sheetOf(`<h3>${account ? 'Du har gratisversionen' : 'Du provar Teoriproffs gratis'}</h3><p>Du får en provsmak av varje del:</p>
    <div class="hcard white hvfree">${[[practiceIcon2(40, true), '5 övningsfrågor'], [examIcon2(40, true), 'Ett prov med 10 frågor'], [bookIcon2(40, true, THEORY), '3 moment i Teorikunskap'], [signsIcon2(40, true), '41 vägmärken'],
      ...(account ? [[practiceIcon2(40, true), '3 frågor om dagen till AI-coachen', cornerMark(PC.ink, [7.9, 12, 16.1].map(x => `<circle cx="${x}" cy="12" r="1.65" fill="#fff"/>`).join(''), 40)]] : [])].map(([art, text, mark = '']) => `<div><div class="mart">${art}${mark}</div><span>${text}</span></div>`).join('')}</div>
    <p class="hvmore">${account ? 'Med Hela vägen öppnas alla delar helt.' : 'Med ett konto får du framsteg och AI-coachen.'}</p>
    <div class="btn2">Fortsätt</div><div class="quiet2">${account ? 'Se Hela vägen' : 'Logga in'}</div>`, 'hvlock');

// ---------------------------------------------------------------- after the real test

// A sheet of paper with the result, as the phone keeps it: the personal identity number is covered.
const paperArt = (size = 44) => tile2(PG, (shadow, id) => `<defs><linearGradient id="${id}p" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#eef4fb"/></linearGradient></defs>
    <ellipse cx="24.4" cy="43" rx="12.6" ry="2" fill="${shadow}"/><rect x="12.4" y="8" width="24" height="32" rx="3.4" fill="#1e2a3b" opacity=".09"/>
    <rect x="11.6" y="6.6" width="24" height="32" rx="3.4" fill="url(#${id}p)" stroke="${PG.pill}" stroke-width="1"/><rect x="15" y="10.4" width="11" height="2.4" rx="1.2" fill="${PG.ink}"/>
    <rect x="15" y="15.2" width="17.2" height="4" rx="1.2" fill="#1b1f24"/>${[0, 1, 2, 3].map(i => `<rect x="15" y="${n(22.6 + i * 3.7)}" width="${[8, 10, 7, 9][i]}" height="1.7" rx=".85" fill="${PG.pill}"/><rect x="28.6" y="${n(22.6 + i * 3.7)}" width="3.6" height="1.7" rx=".85" fill="${PG.line}"/>`).join('')}`, size, true);
const howHalf = (art, name, line, tap = false) => `<div class="hcard white hvhalf"><div class="hvart">${art}${tap ? '<i class="tap"></i>' : ''}</div><b>${name}</b><span>${line}</span></div>`;
const TEST_DONE = { day: 1, at: 281, gate: 0, date: theTest('5 februari') };
const askResult = (tap = '') => wayPage({ day: 1, time: '09:12', head: TEST_DONE, title: 'Hur gick provet, Elin?', sub: rowsOf('Du gjorde kunskapsprovet igår.', 'Vi hjälper dig vidare, hur det än gick.'),
  body: `<div class="hvhalves">${howHalf(learnerCard({ width: 136, ...cardOf(ELIN_WHO), check: 1 }), 'Jag klarade det', 'Då är det bara<br>körprovet kvar.', tap === 'yes')}${howHalf(bigPaper(78, 109), 'Inte den här gången', 'Då tar vi det<br>härifrån tillsammans.', tap === 'no')}</div>`,
  foot: quietFoot('Jag har inte gjort provet') });
const passedPage = wayPage({ day: 1, time: '09:12', title: 'Grattis, Elin!', sub: rowsOf('Du gick hela vägen till godkänt.', 'Nu är det bara körprovet kvar.'), head: { ...TEST_DONE, at: 356, flag: 292, date: theTest('Godkänt', '5 februari') },
  body: `<div class="hvhero">${hero({ top: 0, card: { ...cardOf(ELIN_WHO), check: 1 }, confetti: [...CONFETTI, ...MORE_CONFETTI] })}</div>`, foot: footOf('Klar', { quiet: 'Berätta hur det var' }) });

// The result of the test: what Trafikverket shows, with the right answers in each area. The numbers are made up.
const REAL = [['rules', 7, 13], ['safety', 9, 13], ['vehicle', 10, 13], ['environment', 11, 13], ['personal', 12, 13]];
const realRight = REAL.reduce((sum, [, right]) => sum + right, 0);
const uploadSteps = [['Logga in hos Trafikverket', 'I samma tjänst som du bokade provet i.'], ['Ta en skärmbild av resultatet', 'Antal rätt i varje område ska synas.'], ['Välj bilden här', 'Appen läser av den åt dig.']];
const uploadPage = ({ sure = true, note = '', tap = '' } = {}) => wayPage({ road: LOW, day: 1, time: '09:13', head: { ...TEST_DONE, date: '' }, title: 'Ladda upp ditt resultat', sub: sure ? rowsOf('Du var provklar, så du får 60 dagar till.', 'Och vi ser vad du ska öva på.') : rowsOf('Då ser vi vad du ska öva på.', 'Det ger mest inför nästa prov.'),
  body: `${note}<div class="hcard white prchart hvsteps"${note ? '' : ' style="margin-top:0"'}>${cardHead('Så gör du')}<div class="esteps">${uploadSteps.map(howRow).join('')}</div>${wayLink('Öppna Trafikverkets bokning').replace(/<svg[\s\S]*<\/svg>/, icon('external-link', 18, HV_INK, 2.2))}</div>
    ${wayRows('', [wayRow(paperArt(44), 'Ditt personnummer täcks över', 'Och bilden raderas när den är granskad')], 'one')}`,
  foot: footOf('Välj bild', { quiet: 'Fyll i själv', tap: tap === 'button' }) });
// The picture as the phone reads it, small, with the number covered.
const bigPaper = (w = 66, h = 92) => `<svg class="hvshot" width="${w}" height="${h}" viewBox="0 0 74 104" aria-hidden="true"><rect x=".5" y=".5" width="73" height="103" rx="9" fill="#ffffff" stroke="#d3deec"/><rect x="9" y="10" width="34" height="5" rx="2.5" fill="${HV_INK}"/>
    <rect x="9" y="21" width="56" height="10" rx="2.5" fill="#1b1f24"/><rect x="9" y="37" width="26" height="4" rx="2" fill="#c9dcf2"/>${[26, 30, 34, 18, 32].map((width, i) => `<rect x="9" y="${49 + i * 9.6}" width="${width}" height="3.6" rx="1.8" fill="#c9dcf2"/><rect x="53" y="${49 + i * 9.6}" width="12" height="3.6" rx="1.8" fill="#6f9bcf"/>`).join('')}</svg>`;
const readRow = ([area, right, of]) => `<div class="hvread"><span>${AREA[area].name}</span><b>${right} <small>av ${of}</small></b>${icon('pencil', 17, 'var(--accent)', 2.1)}</div>`;
const readPage = (tap = false) => wayPage({ road: LOW, day: 1, time: '09:14', head: { ...TEST_DONE, date: '' }, title: 'Stämmer det här?', sub: rowsOf('Appen har läst av din bild.', 'Tryck på en rad för att ändra den.'),
  body: `<div class="hcard white hvresult">${bigPaper()}<div><div>Provdag<b>5 februari 2027</b></div><div>Rätt svar<b>${realRight} av 65</b></div></div></div>
    <div class="hcard white prchart hvreads">${cardHead('Rätt i varje område')}${REAL.map(readRow).join('')}</div>`, foot: footOf('Ja, det stämmer', { quiet: 'Välj en annan bild', tap }) });
const stepper = (right, of) => `<div class="hvstep"><i>${icon('minus', 18, 'var(--accent)', 2.4)}</i><b>${right}<small>av ${of}</small></b><i>${icon('plus', 18, 'var(--accent)', 2.4)}</i></div>`;
const byHandPage = wayPage({ road: LOW, day: 1, time: '09:14', head: { ...TEST_DONE, date: '' }, title: 'Fyll i ditt resultat', sub: rowsOf('Antal rätt står i Trafikverkets bokning.', 'För garantin behövs bilden.'),
  body: `<div class="hcard white prchart hvreads" style="margin-top:0">${cardHead('Rätt i varje område')}${REAL.map(([area, right, of], i) => `<div class="hvread"><span>${AREA[area].name}</span>${stepper(i < 3 ? right : 0, of)}</div>`).join('')}</div>`, foot: footOf('Klar', { quiet: 'Välj bild i stället' }) });

// The way on: the three areas that went worst come first, with the figures of the real test.
const firstCard = `<div class="hcard white prchart hvfirst">${cardHead('Det här övar vi på först')}${REAL.slice(0, 3).map(([area, right, of]) => { const share = right / of; return `<div class="srow"><div class="sline"><span class="sn">${AREA[area].name}</span></div>
    <div class="smeter">${goalBar(share, PASS, { track: '#efe9df', h: 8 })}<b style="color:${meaningOf(share).ink}">${right} av ${of}</b></div></div>`; }).join('')}</div>`;
const bookCard = wayRows('', [wayRow(calendarArt(greenAt(0.7)), 'Boka ett nytt prov', 'Välj en dag när du känner dig redo', icon('external-link', 18, HV_INK, 2.2))], 'one');
const NEXT_HEAD = { day: 1, at: 206, gate: 0, flag: 330, date: theTest('Inget datum än', 'Nästa prov') };
const moreTime = (tap = false) => wayPage({ day: 1, time: '09:15', head: NEXT_HEAD, title: '60 dagar till, gratis', sub: rowsOf('Hela vägen gäller till och med 19 maj 2027.', 'Garantin gäller igen vid nästa prov.'),
  body: `${firstCard}${bookCard}`, foot: footOf('Se din nya plan', { tap }) });
const timeLeft = wayPage({ day: 1, time: '09:15', head: NEXT_HEAD, title: 'Nu vet vi vad som saknas', sub: rowsOf('Du har 42 dagar kvar av Hela vägen.', 'Garantin gäller när appen sagt provklar.'), body: `${firstCard}${bookCard}`, foot: footOf('Se din nya plan') });
// Din plan the day after: the areas of the real test first, each with its figure from the test.
const PLAN_AFTER = { ...PLAN_ELIN, share: 0.62, title: 'Inget nytt provdatum än', line: 'Planen utgår från ditt prov 5 februari.', phase: 1, phaseShare: 0.62,
  session: { done: 0, goal: 20, note: 'Imorgon fortsätter vi med Trafiksäkerhet.', steps: [
    { part: 'practice', name: 'Trafikregler', flag: ['gap', '7 av 13 på provet'], what: '', mins: 10, state: 'now' },
    { part: 'book', name: momentOf('roundabouts').name, what: CHECK, mins: 7 }] },
  week: { range: '31 januari–6 februari', back: true, goal: 20, days: [['sön', { practice: 18 }], ['mån', { book: 12, practice: 13 }], ['tis', { exam: 50 }], ['ons', { practice: 22 }], ['tor', { practice: 10 }], ['fre', {}], ['Idag', {}]] } };
// Two popups on Home, each once: the picture showed no result, and the last week of the access.
const waySheet = ({ art, title, text, facts, yes, no }) => sheetOf(`<div class="bart pgart">${art}</div><h3>${title}</h3><p>${text}</p><div class="facts">${facts.map(([name, value]) => `<div>${name}<b>${value}</b></div>`).join('')}</div><div class="btn2">${yes}</div><div class="quiet2">${no}</div>`);
const newPicture = waySheet({ art: paperArt(56), title: 'Vi behöver en ny bild', text: 'Den förra visade inget resultat.', facts: [['Ladda upp senast', '13 februari'], ['Då behåller du', '60 dagar']], yes: 'Välj bild', no: 'Senare' });
const lastWeek = waySheet({ art: wayArt(56), title: '7 dagar kvar av Hela vägen', text: 'Dina framsteg är kvar också efteråt.', facts: [['Sista dagen', '20 mars'], ['Förnyas', 'Aldrig']], yes: 'Lägg till mer tid', no: 'Inte nu' });
const homeLater = () => swap(homeSays(NEXT_VIEW.elin()), '47 dagar till provet', 'Inget nytt prov bokat än');

const WAY_VIEW = {
  // S28 in its states.
  elin: () => offer(ELIN_OFFER), mid: () => offer({ ...ELIN_OFFER, scroll: 408 }), end: () => offer({ ...ELIN_OFFER, scroll: 904 }),
  month: () => offer({ ...ELIN_OFFER, chosen: 0, says: 'Tar slut 16 dagar före ditt prov', until: '20 januari 2027', kind: 'gap', head: { date: theTest('5 februari'), end: 236 } }),
  noah: () => offer({ who: NOAH_WHO, says: 'Välj provdag, så ser du vad som räcker', until: '20 mars 2027', kind: 'none', head: { date: askDay() } }),
  amina: () => offer({ who: AMINA_WHO, chosen: 0, fits: 0, says: 'Räcker till provet och 22 dagar till', until: '21 januari 2027', head: { date: theTest('30 december') } }),
  sure: () => offer({ ...ELIN_OFFER, scroll: 904, sheet: sureSheet }), already: () => already(), pilot: () => pilot, waiting: () => waiting,
  // The way from a lock to the opened road.
  lock: () => overPage(practiceScreen(`${FREE_HERO}${UNLOCK_ROW}${areasByOrder(FREE_COUNT)}${moreWays()}`, { button: 'Öva på gratisfrågorna' }), wayLockSheet({ ...LOCKS.practice, tap: true })),
  choose: () => offer({ ...ELIN_OFFER, tap: 'button' }), confirm: () => offer({ ...ELIN_OFFER, sheet: buySheet({ tap: 'box' }) }), ticked: () => offer({ ...ELIN_OFFER, sheet: buySheet({ ticked: true, tap: 'button' }) }),
  missed: () => offer({ ...ELIN_OFFER, sheet: buySheet({ missed: true }) }), stopped: () => offer({ ...ELIN_OFFER, sheet: buySheet({ ticked: true, note: payNote('Köpet avbröts. Inget har dragits.') }) }),
  offline: () => offer({ ...ELIN_OFFER, sheet: buySheet({ ticked: true, note: payNote('Ingen uppkoppling. Inget har dragits.', 'wifi-off') }) }),
  store: () => offer({ ...ELIN_OFFER, sheet: buySheet({ ticked: true }) + storeSheet(true) }), opening: () => opening(0.6), opened: () => opened(),
  // After the test.
  ask: () => askResult('no'), passed: () => passedPage, upload: () => uploadPage({ tap: 'button' }), read: () => readPage(true), more: () => moreTime(true), left: () => timeLeft, plan: () => planScreen(PLAN_AFTER, { time: '09:16' }),
  hand: () => byHandPage, noresult: () => uploadPage({ note: payNote('Bilden visar inget resultat.') }), uploadleft: () => uploadPage({ sure: false }),
  newpicture: () => overPage(homeLater(), newPicture), lastweek: () => overPage(homeLater(), lastWeek),
};

// ---------------------------------------------------------------- the motion of the purchase

// The purchase as the learner lives it, at `t` ms: 1 månad is too short and the road stops before the test, 3 månader
// takes it past the flag, then the sheet, the box, the phone's payment box, and the opened road. sheet.html?view=wayplay
// plays it in a loop, and ?view=wayframes writes its frames beside each other.
const WAY_TIMES = { month: 1500, three: 3700, sheet: 5500, box: 8000, pay: 9200, paid: 10800, open: 11500, end: 16000 };
const OPEN_MS = 2000, SHEET_MS = 320, TOUCH_MS = 320;
const wayAt = t => { const T = WAY_TIMES, since = (from, ms) => clamp((t - from) / ms);
  if (t >= T.open) return opening(clamp((t - T.open) / OPEN_MS));
  const short = smooth(since(T.month + 160, 520)) - smooth(since(T.three + 160, 520)), month = t >= T.month + 160 && t < T.three + 160;
  const up = EASE_OUT(since(T.sheet + 180, SHEET_MS)) - smooth(since(T.paid + 200, SHEET_MS)), store = EASE_OUT(since(T.pay + 180, SHEET_MS)) - smooth(since(T.paid + 180, SHEET_MS));
  const rise = (html, k, height) => k <= 0 ? '' : html.replace('class="dim"', `class="dim" style="opacity:${n(k)}"`).replace(/class="(bsheet|hvstore)/, `style="transform:translateY(${n((1 - k) * height)}px)" class="$1`);
  const touch = (at, x, y) => { const k = since(at, TOUCH_MS); return k <= 0 || k >= 1 ? '' : `<div class="hvtouch" style="left:${x}px;top:${y}px;opacity:${n(Math.min(1, 2.4 * (1 - k)))};transform:translate(-50%, -50%) scale(${n(0.7 + 0.5 * EASE_OUT(k))})"></div>`; };
  const page = offer({ ...ELIN_OFFER, ...(month ? { chosen: 0, says: 'Tar slut 16 dagar före ditt prov', until: '20 januari 2027', kind: 'gap' } : {}), head: { date: theTest('5 februari'), end: lerp(PW + 24, 236, short) },
    sheet: rise(buySheet({ ticked: t >= T.box + 120 }), up, 560) + rise(storeSheet(), store, 320) });
  return overPage(page, touch(T.month, 76, 392) + touch(T.three, 196, 392) + touch(T.sheet, 196, 778) + touch(T.box, 32, 668) + touch(T.pay, 196, 742) + touch(T.paid, 196, 793)); };
