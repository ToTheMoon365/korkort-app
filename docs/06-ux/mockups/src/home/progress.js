// Framsteg for WP-073 (#203), in the flow that the PO approved on 2026-12-24 (D-199): the page of where the learner
// stands (S16), a test area in its sheet (S48), and how the app counts. Framsteg is what the head of Home opens, so
// its top is that head, grown down over the page: the same blue, the same arc and the learner's card in its ring at
// the same place. Under it stand the white cards of the other parts. Loads after signs.js and uses the pieces of
// Home, Övning and Prov. Sizes are dp on an iPhone 15 (393 × 852), and the learners and their numbers are made up.
// Today is 20 December 2026 for Elin and Noah, and 28 December for Amina, as on Prov's pages.

// The blue of the head, in the roles that the colours of a part have.
const PG = { name: 'Framsteg', tint: '#dfeaf7', pill: '#c9dcf2', line: '#6f9bcf', ink: HEAD_BLUE.ink, field: HEAD_BLUE.top, mark: '#3b6ea8' };
const passShare = WHOLE.pass / WHOLE.scored;

// `curve` is the likely score at even steps from the first picture to today, `exams` are the learner's exams with
// their place on that way, and `ten` is how many times of ten the learner would pass today. The range and the chance
// are those that the core gives with each score: 46 goes with 41-51 and 9 %, and 56 with 53-59 and 93 %.
const PG_ELIN = { ...ELIN, exact: 46, low: 41, high: 51, ten: 1, since: '2 december', from: '2 dec', gained: 17,
  curve: [29, 31, 30, 34, 37, 38, 41, 40, 43, 46], exams: [[4 / 18, 31], [9 / 18, 38], [13 / 18, 44]], shares: ELIN_SHARES,
  changes: { rules: 9, safety: 6, vehicle: 4, personal: 3, environment: 2 } };
const PG_AFTER = { ...PG_ELIN, exact: 47, low: 42, high: 52, ten: 1, gained: 18, curve: [...PG_ELIN.curve.slice(0, -1), 47],
  shares: { ...ELIN_SHARES, rules: 0.67 }, changes: { ...PG_ELIN.changes, rules: 12 } };
const PG_AMINA = { ...AMINA_NOW, exact: 56, low: 53, high: 59, ten: 9, since: '18 december', from: '18 dec', gained: 12, ready: '27 dec',
  curve: [44, 45, 47, 48, 50, 50, 52, 53, 55, 55, 56], exams: [[1 / 10, 45], [3 / 10, 49], [6 / 10, 53], [9 / 10, 57]], shares: AMINA_SHARES,
  changes: { safety: 8, rules: 5, vehicle: 4, personal: 2, environment: 1 } };
const PG_NOAH = { ...NOAH, answers: 6, counts: { vehicle: 2, environment: 1, safety: 1, rules: 2, personal: 0 } };
const PG_NOAH_LATER = { ...NOAH, exact: 34, low: 29, high: 39, answers: 54, since: '18 december', from: '18 dec', gained: 3, curve: [31, 33, 34], exams: [],
  shares: { vehicle: 0.44, rules: 0.5, safety: 0.55, personal: 0.62, environment: 0.7 }, changes: { vehicle: 4, rules: 2, safety: 1 }, left: { personal: 3, environment: 6 } };
const PG_FREE = { ...NOAH, right: { vehicle: 2, environment: 3, safety: 1, rules: 2, personal: 2 } };

// ---------------------------------------------------------------- the head: Home's, grown down over the page

// `at` runs from 0, Home's head, to 1, the head of Framsteg: the arc goes down, and the ring stands still.
const PG_GROW = 150;
const edgeAt = at => ARC_EDGE.map(([x, y]) => [x, y + PG_GROW * at]);
const headPath = at => { const e = edgeAt(at); return `M0 0 H${PW} V${n(e[0][1])} C${e[1]} ${e[2]} ${e[3]} Z`; };
const PG_BODY = 380;

// Ten parts, one for each time of ten, with the ones that the learner would pass in green, at most nine: nobody can
// promise the tenth. The line after the ninth says where the learner is provklar.
const tenParts = k => `<div class="pgten">${Array.from({ length: 10 }, (_, i) => `<i${i < Math.min(k, 9) ? ` style="background:${fillOf(FLAG.good)}"` : ''}></i>`).join('')}<s></s><span>Provklar</span></div>`;
// The way to the first picture or to the chance: how many of the answers it needs the learner has given.
const answersBar = (k, of) => `<div class="pgway"><i style="width:${n(k / of * 100)}%;background:${fillOf(FLAG.good)}"></i></div>`;
const chanceOf = ten => ten < 1 ? 'mindre än 1 gång av 10' : ten > 9 ? 'mer än 9 gånger av 10' : `${ten} ${ten === 1 ? 'gång' : 'gånger'} av 10`;
const statusOf = L => L.ready ? `${passedMark.replace('width="16" height="16"', 'width="18" height="18"')}Provklar sedan ${L.ready}`
  : L.exact >= WHOLE.pass ? `${L.exact - WHOLE.pass} rätt över godkänt` : `${WHOLE.pass - L.exact} rätt kvar till godkänt`;
const headRing2 = (L, { lock = false, tap = false } = {}) => { const [cx, cy] = ARC_RING; return `<div class="collar${tap ? ' tap' : ''}" style="left:${cx - 51}px;top:${cy - 51}px"></div>
    <div class="ringat" style="left:${cx - 46}px;top:${cy - 46}px">${lock ? ring(cardOf(L.who), 92, 0, HEAD_BLUE.track) : ringWithMark(cardOf(L.who), 92, (L.exact ?? 0) / WHOLE.scored, HEAD_BLUE.track, passShare, HEAD_BLUE.ink)}</div>
    ${lock ? `<div class="pglock" style="left:${cx - 51}px;top:${cy - 51}px">${lockDisc(34)}</div>` : ''}`; };
const lockDisc = size => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="#ffffff"/><circle cx="12" cy="12" r="10" fill="${PG.ink}"/>
    <path d="M8.4 11.2h7.2v5.2H8.4z" fill="#ffffff" stroke="#ffffff" stroke-width="1" stroke-linejoin="round"/><path d="M9.9 11V9.2a2.1 2.1 0 0 1 4.2 0V11" fill="none" stroke="#ffffff" stroke-width="1.6"/></svg>`;
// What the head says: with the likely score, before the first picture, and in the free version.
const headSays = L => L.exact !== undefined ? `<div class="pgscore"><b>${L.exact}</b><span>av ${WHOLE.scored}</span></div><div class="pgstatus">${statusOf(L)}</div>
      <div class="pgrange">Trolig poäng ${L.low}–${L.high} · godkänt ${WHOLE.pass}</div>`
  : L.answers !== undefined ? `<div class="pgscore"><b>${L.answers}</b><span>av 20 svar</span></div><div class="pgstatus">${20 - L.answers} svar till din första bild</div>`
    : `<div class="pgpromise">Med premium ser du hur nära godkänt du är.</div>`;
const headChance = L => L.ten !== undefined ? `${tenParts(L.ten)}<div class="pgchance">${rowsOf('Idag skulle du klara provet', `<b>${chanceOf(L.ten)}.</b>`)}</div>`
  : L.exact !== undefined ? `${answersBar(L.answers, 150)}<div class="pgchance">${rowsOf(`<b>Svara på ${150 - L.answers} frågor till,</b>`, 'så ser du din chans.')}</div>`
    : L.answers !== undefined ? `${answersBar(L.answers, 20)}<div class="pgchance">${rowsOf(`<b>Ungefär ${Math.ceil((20 - L.answers) / 2)} minuter till,</b>`, 'så ser du var du står.')}</div>`
      : `${tenParts(0)}<div class="pgchance">${rowsOf('Du ser också hur ofta', 'du skulle klara provet.')}</div>`;
const progressHead = (L, opts = {}) => `<div class="pghead">${headField(headPath(1), HEAD_BLUE, 370)}<div class="ptitle">Här står du</div>${headSays(L)}${headRing2(L, opts)}${headChance(L)}</div>`;

// The head as a slim bar once the page has scrolled, as on Home: the ring goes up into it, beside the tag.
const slimHead = L => `<div class="pgslim">${headField(`M0 0 H${PW} V84 C296 85 168 87.5 0 88 Z`, HEAD_BLUE, 90)}
    <div class="collar slim"></div><div class="ringat" style="left:331px;top:36px">${ringWithMark(cardOf(L.who), 36, L.exact / WHOLE.scored, HEAD_BLUE.track, passShare, HEAD_BLUE.ink)}</div>
    <div class="pgsmall"><b>${L.exact}</b> av ${WHOLE.scored}</div></div>`;

// ---------------------------------------------------------------- the white cards

// Din utveckling: the likely score from the first picture to today, as one curve against the green field from the
// pass mark up, with the learner's exams as rings. It ends today and never shows what may come (D-167).
let curveIds = 0;
const curveChart = (L, { w = 321, h = 132, lowest = Math.min(...L.curve, ...L.exams.map(e => e[1])) - 6, highest = 64 } = {}) => {
  const id = `cv${curveIds++}`, left = 7, right = w - 9, x = t => left + t * (right - left), y = v => h - (v - lowest) / (highest - lowest) * h;
  const pts = L.curve.map((v, i) => [L.curve.length === 1 ? left : x(i / (L.curve.length - 1)), y(v)]);
  // A soft line through every point, which never swings past them.
  const slope = pts.map((p, i) => { if (i === 0 || i === pts.length - 1) return 0; const a = (p[1] - pts[i - 1][1]) / (p[0] - pts[i - 1][0]), b = (pts[i + 1][1] - p[1]) / (pts[i + 1][0] - p[0]); return a * b <= 0 ? 0 : 2 * a * b / (a + b); });
  if (pts.length > 1) { slope[0] = (pts[1][1] - pts[0][1]) / (pts[1][0] - pts[0][0]); slope[pts.length - 1] = (pts.at(-1)[1] - pts.at(-2)[1]) / (pts.at(-1)[0] - pts.at(-2)[0]); }
  const d = pts.map((p, i) => { if (!i) return `M${n(p[0])} ${n(p[1])}`; const q = pts[i - 1], k = (p[0] - q[0]) / 3; return `C${n(q[0] + k)} ${n(q[1] + slope[i - 1] * k)} ${n(p[0] - k)} ${n(p[1] - slope[i] * k)} ${n(p[0])} ${n(p[1])}`; }).join(' ');
  const [ex, ey] = pts.at(-1), py = y(WHOLE.pass), one = pts.length === 1, over = ey - 30 > py || (WHOLE.pass <= L.curve.at(-1) && ey > 34);
  return `<svg class="pgcurve" width="${w}" height="${h + 24}" viewBox="0 0 ${w} ${h + 24}" aria-hidden="true">
    <defs><linearGradient id="${id}a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${PG.field}" stop-opacity=".36"/><stop offset="1" stop-color="${PG.field}" stop-opacity="0"/></linearGradient></defs>
    <rect x="0" y="0" width="${w}" height="${n(py)}" rx="10" fill="#e4f3e9"/><text x="10" y="18" class="cl" fill="${FLAG.good.ink}" font-weight="600">Godkänt från ${WHOLE.pass}</text>
    <path d="M0 ${h}H${w}" stroke="#ece6db" stroke-width="1"/>
    ${one ? '' : `<path d="${d} L${n(ex)} ${h} L${left} ${h} Z" fill="url(#${id}a)"/><path d="${d}" fill="none" stroke="${PG.mark}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`}
    ${L.exams.map(([t, v]) => `<circle cx="${n(x(t))}" cy="${n(y(v))}" r="4.6" fill="#ffffff" stroke="${PG.ink}" stroke-width="2.2"/>`).join('')}
    <circle cx="${n(ex)}" cy="${n(ey)}" r="8" fill="#ffffff"/><circle cx="${n(ex)}" cy="${n(ey)}" r="6" fill="${PG.mark}"/>
    <text x="${n(one ? ex + 14 : Math.min(ex, w - 11))}" y="${n(one ? ey + 5 : over ? ey - 14 : ey + 27)}" text-anchor="${one ? 'start' : 'middle'}" class="cv">${L.curve.at(-1)}</text>
    ${one ? '' : `<text x="${left - 4}" y="${n(pts[0][1] - 11)}" class="cl halo" fill="#4a5568">${L.curve[0]}</text>`}
    <text x="0" y="${h + 19}" class="cl" fill="#4a5568">${one ? 'Idag' : L.from}</text>${one ? '' : `<text x="${w}" y="${h + 19}" text-anchor="end" class="cl" fill="#4a5568">Idag</text>`}</svg>`;
};
const gainWords = L => L.curve.length === 1 ? 'Kurvan växer för varje dag du övar.'
  : L.gained > 0 ? `<b>Upp ${L.gained} rätt</b> ${L.over ?? `sedan ${L.since}`}` : L.gained < 0 ? `<strong>Ner ${-L.gained} rätt</strong> ${L.over ?? `sedan ${L.since}`}` : `Samma som ${L.over ? 'för 30 dagar sedan' : `den ${L.since}`}`;
const curveCard = L => `<div class="hcard white prchart pgdev"><div class="chead2"><span>Din utveckling</span>${L.exams.length ? '<span class="legend"><i class="exdot"></i>Dina prov</span>' : ''}</div>
    <div class="pggain">${gainWords(L)}</div>${curveChart(L)}</div>`;

// Dina områden: Övning's figure and bar, the weakest first, with the change beside the figure as S44 writes it. Until the chance
// shows, an area with fewer than ten answers says there how many it lacks.
const pgChev = (size = 18) => icon('chevron-right', size, PG.ink, 2.2);
const moved = (L, area) => L.left ? (L.left[area] ? `${L.left[area]} svar till` : '') : L.changes[area] ? `${L.changes[area] > 0 ? '+' : '−'}${Math.abs(L.changes[area])}` : '';
const areaRow = (L, tap) => ([area, share]) => `<div class="srow"><div class="sline${tap === area ? ' tap" data-tx=".56' : ''}"><span class="sn">${AREA[area].name}</span>${pgChev()}</div>
    <div class="smeter">${goalBar(share, PASS, { track: '#efe9df', h: 8 })}<span class="pgup${L.left ? ' few' : L.changes[area] > 0 ? ' more' : ''}">${moved(L, area)}</span><b style="color:${meaningOf(share).ink}">${percent(share)}</b></div></div>`;
const pgAreas = (L, tap = '') => `<div class="hcard white prchart">${cardHead('Dina områden', true)}${weakestFirst(L.shares).map(areaRow(L, tap)).join('')}</div>`;
// Before the first picture the areas say how many answers they have, and in the free version how many were right.
const plainRow = (name, figure, extra = '') => `<div class="pgplain"><div class="sline"><span class="sn">${name}</span><span class="pgup">${figure}</span></div>${extra}</div>`;
const areasByAnswers = counts => `<div class="hcard white prchart pgplains">${cardHead('Dina områden')}${PR_ORDER.map(area => plainRow(AREA[area].name, `${counts[area]} svar`)).join('')}</div>`;
const areasByRight = right => `<div class="hcard white prchart pgplains">${cardHead('Dina områden')}${PR_ORDER.map(area => plainRow(AREA[area].name, `<b>${right[area]} av 3</b> rätt`)).join('')}</div>`;
// What comes and when, in the steps of Prov's Så går det till.
const growsCard = `<div class="hcard white prchart pgsteps">${cardHead('Så växer bilden')}<div class="esteps">${[
  ['Efter 20 svar', 'Din troliga poäng på provet.'], ['Dag för dag', 'Din utveckling som en kurva.'], ['Efter 150 svar', 'Din chans att klara provet.']].map(howRow).join('')}</div></div>`;
// The last lines of the page: the report of the real test, when there is one to tell about, and how the app counts.
const testRow = day => exRows('', [`<div class="mrow2"><div class="mart">${dayLeaf(day, 44, { ...PG, tint: PG.tint, line: PG.line })}</div><div class="txt"><div class="name">Ditt riktiga prov</div><div class="line"><span class="tell">Berätta hur det gick</span></div></div>${pgChev(20)}</div>`]);
const howLink = (tap = false) => `<div class="pghow${tap ? ' tap' : ''}">Så räknar vi</div>`;

// ---------------------------------------------------------------- S16 the page

const progressPage = (L, body, { button = `Öva ${AREA[weakestFirst(L.shares ?? ELIN_SHARES)[0][0]].name}`, scrolled = false, tap = '', sheet = '', lock = false } = {}) => `<div class="phone">
    <div class="layer">${scrolled ? `<div class="part prpage" data-to="end" data-gap="12" data-end="${BUTTON_TOP - 16}">${body}</div>` : `${progressHead(L, { lock, tap: tap === 'head' })}<div class="part prpage" style="top:${PG_BODY}px">${body}</div>`}</div>
    ${scrolled ? slimHead(L) : ''}<div class="footfade low"></div>
    <div class="round">${icon('arrow-left', 24, 'var(--text)')}</div><div class="crumb">${partPill(PG)}</div>
    <div class="gb"></div>${footOf(button, { tap: tap === 'button' })}${sheet}${statusBar}</div>`;
const pageOf = (L, opts = {}) => progressPage(L, `${curveCard(L)}${pgAreas(L, opts.area)}${opts.test ? testRow(opts.test) : ''}${howLink(opts.tap === 'how')}`, opts);

// ---------------------------------------------------------------- the sheets

const sheetOf = (body, cls = '') => `<div class="dim"></div><div class="bsheet exs pgsheet ${cls}"><div class="grab"></div>${body}<div class="pad2"></div></div>`;
// S48 a test area: its share against the pass mark, its change, how much of it the learner has seen, and the moments
// behind its mistakes, at most three, each with its state and the way to its lesson.
const nothingWrong = `<div class="pgnone">${passedMark.replace('width="16" height="16"', 'width="22" height="22"')}Inga fel kvar här</div>`;
const areaSheet = (area, L, { answered, moments, tap = '' }) => { const share = L.shares[area]; return sheetOf(`
    <div class="pgtop"><h3>${AREA[area].name}</h3><b style="color:${meaningOf(share).ink}">${percent(share)}</b></div>
    <div class="pgmeter">${goalBar(share, PASS, { track: '#efe9df', h: 10 })}<span style="left:${n(PASS * 100)}%">Godkänt ${percent(PASS)}</span></div>
    <div class="pgpair"><div><b>Upp från ${percent(share - L.changes[area] / 100)}</b><span>sedan ${L.since}</span></div><div><b>${answered} av ${PR_COUNT[area]}</b><span>frågor besvarade</span></div></div>
    <div class="hcard white prmore pgbehind">${cardHead('Här sitter felen')}${moments.map(([id, mistakes, state], i) => `<div class="mline${tap === 'moment' && i === 0 ? ' tap" data-tx=".5' : ''}"><span class="mst">${stateMark(state, 24)}</span>
      <div class="txt"><div class="name">${momentOf(id).name}</div><div class="line">${flagged('wrong', `${mistakes} fel`)}</div></div>${pgChev(20)}</div>`).join('<div class="hair3"></div>')}</div>
    <div class="btn2${tap === 'button' ? ' tap" data-tx=".78' : ''}">Öva ${AREA[area].name}</div><div class="quiet2">Stäng</div>`); };
const ELIN_RULES = { answered: 214, moments: [['give-way', 4, 'partly'], ['stopping-and-parking', 3, 'not'], ['roundabouts', 2, 'none']] };
// How the app counts, in three short answers.
const howSheet = sheetOf(`<h3>Så räknar vi</h3>
    <div class="hcard white pganswers">${[['Dina svar', 'De nyaste väger mest.'], ['Dina prov', 'De senaste 30 dagarna räknas med.'],
    ['Varför 9 av 10?', `Med trolig poäng ${WHOLE.pass} klarar du provet drygt varannan gång. Därför är du provklar först vid 9 av 10.`]]
    .map(([name, line]) => `<div><b>${name}</b><span>${line}</span></div>`).join('')}</div>
    <p class="pgnote">Bilden blir säkrare för varje svar. Den är en uppskattning och inget löfte.</p><div class="btn2">Stäng</div>`, 'pghowsheet');

// The drawing of Framsteg: the ring of Home's head on a tile in the head's blue.
const progressArt = (size = 56, locked = false) => tile2(PG, (shadow, id) => `<ellipse cx="24" cy="41" rx="12" ry="2" fill="${shadow}"/><circle cx="24" cy="23.6" r="14.6" fill="#ffffff"/>
    <circle cx="24" cy="23.6" r="10.6" fill="none" stroke="${PG.pill}" stroke-width="4.4"/><circle cx="24" cy="23.6" r="10.6" fill="none" stroke="${FLAG.good.mark}" stroke-width="4.4" stroke-linecap="round" stroke-dasharray="${n(2 * Math.PI * 10.6 * 0.7)} 99" transform="rotate(-90 24 23.6)"/>`, size, true)
  + (locked ? cornerMark(PG.ink, '<path d="M8.4 11.2h7.2v5.2H8.4z" fill="#fff" stroke="#fff" stroke-width="1" stroke-linejoin="round"/><path d="M9.9 11V9.2a2.1 2.1 0 0 1 4.2 0V11" fill="none" stroke="#fff" stroke-width="1.6"/>', size) : '');
// The popup of the lock (C52), with both versions side by side when numbers say it.
const lockSheet = ({ title, text, held, button }) => sheetOf(`<div class="bart pgart">${progressArt(56, true)}</div><h3>${title}</h3><p>${text}</p>
    ${held ? `<div class="pgheld"><div><small>Gratis</small><b>${held[0]}</b> frågor</div><div style="background:${PG.tint};color:${PG.ink}"><small>Premium ${icon('lock', 13, PG.ink, 2.2)}</small><b>${held[1]}</b> frågor</div></div>` : ''}
    <div class="btn2">${button}</div><div class="quiet2">Inte nu</div>`);

// ---------------------------------------------------------------- from Home to Framsteg

// Home as the app has it, with the head as the place that the learner taps.
const homeSays = html => swap(html, 'Trolig poäng 42–50 · gräns 52', `Trolig poäng ${PG_ELIN.low}–${PG_ELIN.high} · godkänt ${WHOLE.pass}`);
const progressHome = () => homeSays(NEXT_VIEW.elin()).replace('<div class="collar"', '<div class="tap" style="position:absolute;left:196px;top:104px;width:40px;height:40px"></div><div class="collar"');
// The head on its way down, at `at` of the motion. The ring and the button stand still. Home's words and
// doors fade out in the first third, while the score goes down to make room for the title. Each line of Framsteg comes when the edge has given
// it room, as Home's lines go when its head shrinks (D-171), and the ten parts come from the left, one after the other.
// The two white cards of Home go with the edge and become those of Framsteg, so that no frame is empty.
const HOME_CARDS = [[240, 116], [368, 413]], PG_CARDS = [[392, 244], [648, 385]];
const growing = at => { const into = clamp((at - 0.3) / 0.45), L = PG_ELIN, edge = edgeAt(at), soft = k => `opacity:${n(k)}`;
  const room = (x, bottom) => clamp((pointAtX(edge, x)[1] - bottom - 4) / 14), line = (x, bottom) => soft(Math.min(into, room(x, bottom)));
  const card = (i, html) => { const [top, height] = [0, 1].map(k => lerp(HOME_CARDS[i][k], PG_CARDS[i][k], at)); return `<div class="pgmove" style="top:${n(top)}px;height:${n(height)}px"><div style="${soft(into)}">${html}</div></div>`; };
  const parts = Array.from({ length: 10 }, (_, i) => `<i style="${soft(room(20 + 35.8 * (i + 1), 257))}${i < L.ten ? `;background:${fillOf(FLAG.good)}` : ''}"></i>`).join('');
  return `<div class="phone"><div class="layer"><div class="pghead">${headField(headPath(at), HEAD_BLUE, 370)}
      <div class="ptitle" style="${line(160, 120)}">Här står du</div><div class="pgscore" style="top:${n(lerp(98, 126, clamp(at / 0.45)))}px"><b style="font-size:${n(lerp(44, 48, clamp(at / 0.45)))}px">${L.exact}</b><span>av ${WHOLE.scored}</span></div>
      <div class="pgstatus" style="${line(220, 203)}">${statusOf(L)}</div><div class="pgrange" style="${line(234, 224)}">Trolig poäng ${L.low}–${L.high} · godkänt ${WHOLE.pass}</div>
      <div class="pgten">${parts}<s style="${soft(room(342, 262))}"></s><span style="${soft(room(366, 284))}">Provklar</span></div>
      <div class="pgchance"><div style="${line(220, 295)}">Idag skulle du klara provet</div><div style="${line(120, 318)}"><b>${chanceOf(L.ten)}.</b></div></div>${headRing2(L)}</div>
      ${card(0, curveCard(L))}${card(1, pgAreas(L))}</div>
    <div class="footfade low"></div><div class="round" style="${soft(into)}">${icon('arrow-left', 24, 'var(--text)')}</div><div class="crumb" style="${soft(into)}">${partPill(PG)}</div>
    <div class="gb"></div>${footOf('Öva Trafikregler').replace('<span>Öva', `<span style="${soft(into)}">Öva`)}${statusBar}</div>`; };
// The end of the session that starts here: six of her earlier mistakes are right now, and three are new.
const sessionEnd = () => [['Mina fel', 'Dina fel'], ['17 frågor, 3 nya', '11 frågor, 3 nya'], ['Idag 24 av 30 minuter', 'Idag 16 av 30 minuter']].reduce((html, [from, to]) => swap(html, from, to), PRACTICE_VIEW.end());
// The lesson as the app has it since D-160: a quiet line of sources, and a button that fills as she reads.
const lessonNow = () => ['18', '5'].reduce((html, section) => swap(html, source(`Trafikförordningen 3 kap. ${section} §`), sourceLine([['Trafikförordningen', [`3 kap. ${section} §`]]])), lessonPage())
  .split('class="ltext"').join('class="ltext airy"');
const GUEST = { ...NOAH_C, score: { ...NOAH_C.score, first: 'Med premium ser du hur nära godkänt du är.' } };
const accountSheet = () => screenNext(GUEST, null, {}, lockSheet({ title: 'Framsteg kräver ett konto', text: 'Med ett gratis konto ser du hur det går.', button: 'Logga in' }));

const PROGRESS_VIEW = {
  noah: () => progressPage(PG_NOAH, `${growsCard}${areasByAnswers(PG_NOAH.counts)}`, { button: 'Öva blandade frågor' }),
  noahlater: () => pageOf(PG_NOAH_LATER),
  elin: () => pageOf(PG_ELIN), elinend: () => pageOf(PG_ELIN, { scrolled: true }),
  amina: () => pageOf(PG_AMINA, { button: 'Starta ett helt prov' }), aminatest: () => pageOf(PG_AMINA, { button: 'Starta ett helt prov', scrolled: true, test: 30 }),
  free: () => progressPage(PG_FREE, areasByRight(PG_FREE.right), { button: 'Öva på gratisfrågorna', lock: true }),
  area: () => pageOf(PG_ELIN, { sheet: areaSheet('rules', PG_ELIN, ELIN_RULES) }),
  how: () => pageOf(PG_ELIN, { scrolled: true, sheet: howSheet }),
  lock: () => progressPage(PG_FREE, areasByRight(PG_FREE.right), { button: 'Öva på gratisfrågorna', lock: true,
    sheet: lockSheet({ title: 'Din poäng ingår i premium', text: 'Den behöver fler frågor än de som är gratis.', held: [15, '2 140'], button: 'Se premium' }) }),
  after: () => pageOf(PG_AFTER),
  // The flow, from the head of Home.
  home: progressHome, growing: () => growing(0.6), page: () => pageOf(PG_ELIN, { tap: 'area', area: 'rules' }),
  areatap: () => pageOf(PG_ELIN, { sheet: areaSheet('rules', PG_ELIN, { ...ELIN_RULES, tap: 'button' }) }),
  question: () => PRACTICE_VIEW.question(), end: sessionEnd, lesson: () => bookScreen({ body: lessonNow(), foot: readFoot(0.45), tag: TK }), account: accountSheet,
};
// Din utveckling on its own, in the states that the learners above do not have.
const CURVE_STATES = [
  ['on the first day', { curve: [31], exams: [] }],
  ['after more than 30 days', { curve: [35, 36, 39, 38, 41, 43, 42, 45, 46, 48, 50], exams: [[0.2, 34], [0.47, 44], [0.83, 49]], from: '2 nov', gained: 9, over: 'på 30 dagar' }],
  ['with a fall', { curve: [38, 40, 43, 45, 48, 49, 50, 50, 49, 48, 47], exams: [[0.35, 46], [0.74, 44]], from: '2 okt', gained: -3, over: 'på 30 dagar' }],
];
// The chance in the words of the page, from the estimate in percent.
const CHANCE_WORDS = [['under 5 %', 'mindre än 1 gång av 10'], ['30 %', '3 gånger av 10'], ['89 %', '8 gånger av 10'], ['från 90 %', '9 gånger av 10, och Provklar'], ['över 95 %', 'mer än 9 gånger av 10']];
