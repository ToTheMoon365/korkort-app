// Vägmärken for WP-074 and WP-075 (#204, #205), in the flow that the PO approved on 2026-12-23 (D-189): the page
// of the road signs (S18) with its search, a group (S46), a sign (S47) beside the one it is taken for, a round of
// ten (S19) and its end (S44). In Vägmärken's yellow, in the pattern of Övning (practice.js). The signs are the
// real ones of car B, content/se-b/media, with their names and meanings from content/se-b/road-signs.
const SG = PART.signs;
const SG_MEDIA = '../../../../../content/se-b/media/sign-';

// The ten groups in the package's order, each with its typical sign, how many signs it has and how many Elin knows.
const SG_GROUPS = [
  ['warning', 'Varningsmärken', 'a40-1', 41, 36], ['give-way', 'Väjningspliktsmärken', 'b1-1', 8, 8],
  ['prohibition', 'Förbudsmärken', 'c31-3', 46, 14], ['mandatory', 'Påbudsmärken', 'd3-1', 12, 10],
  ['information', 'Anvisningsmärken', 'e19-1', 34, 9], ['direction', 'Lokaliseringsmärken', 'f5-1', 34, 2],
  ['service', 'Service och sevärdheter', 'h5-1', 46, 0], ['additional', 'Tilläggstavlor', 't2-1', 24, 0],
  ['road-markings', 'Vägmarkeringar', 'm15-1', 35, 5], ['signals', 'Signaler och tecken', 'sig5-1', 44, 0]];
const SG_TOTAL = SG_GROUPS.reduce((sum, group) => sum + group[3], 0);
const SG_KNOWN = SG_GROUPS.reduce((sum, group) => sum + group[4], 0);
const SG_SIGN = {
  'a13-1': ['A13', 'Varning för övergångsställe', 'Du kommer till ett övergångsställe. Det blå märket B3 visar själva övergångsstället.'],
  'c35-1': ['C35', 'Förbud mot att parkera fordon', 'Du får inte parkera på den här sidan av vägen. På- och avstigning och lastning räknas inte som parkering.'],
  'c36-1': ['C36', 'Förbud mot att parkera fordon på dag med udda datum', ''],
  'c39-1': ['C39', 'Förbud mot att stanna och parkera fordon', 'Du får varken stanna eller parkera på den här sidan av vägen.'],
  'd4-1': ['D4', 'Påbjuden cykelbana', 'Banan är till för cyklar. Moped klass II får också köra här, om inte en tilläggstavla säger annat.'],
  'd6-1': ['D6', 'Påbjuden gång- och cykelbana', 'Gående och cyklande delar på samma bana.'],
};

// The states of C33 with their words for a sign: the same symbols as in Teorikunskap.
const SG_WORD = { understood: 'Kan', partly: 'På väg', not: 'Öva igen', none: 'Ny' };
const SG_FLAG = { understood: 'good', partly: 'gap', not: 'wrong' };

// A sign fits its box and keeps its shape. The corner radius takes away the small blue corners that the
// official pictures of the blue plates have outside their white frame.
const sgn = (file, w, h = w) => `<img class="sgn" src="${SG_MEDIA}${file}.svg" alt="" style="max-width:${w}px;max-height:${h}px;border-radius:${n(Math.min(w, h) * 0.05)}px">`;
const sgTile = (file, w, h = w, extra = '') => `<span class="sgtile">${sgn(file, w, h)}${extra}</span>`;
const sgChev = icon('chevron-right', 20, SG.ink, 2.2);
const searchIcon = (size, colour, width = 2.2) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" style="flex:none;display:block" aria-hidden="true"><path d="M20.5 20.5l-4.7-4.7M18 10.75a7.25 7.25 0 1 1-14.5 0 7.25 7.25 0 0 1 14.5 0z" fill="none" stroke="${colour}" stroke-width="${width}" stroke-linecap="round"/></svg>`;
// A mark on the outer corner of a tile, as Mina fel has its cross: here the lock.
const sgLock = (size = 48) => { const d = 0.46 * size; return `<i class="cmark corner" style="width:${n(d)}px;height:${n(d)}px;left:${n(-0.14 * size)}px;top:${n(-0.14 * size)}px"><svg viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="12" cy="12" r="12" fill="#ffffff"/><circle cx="12" cy="12" r="10" fill="${SG.pill}"/><path d="M8.6 11.2h6.8v5H8.6zM9.9 11.2V9.3a2.1 2.1 0 0 1 4.2 0v1.9" fill="none" stroke="${SG.ink}" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"/></svg></i>`; };

// ---------------------------------------------------------------- S18 the page of the signs

const SG_TITLE = heading('Vad skylten säger', rowsOf(`${SG_TOTAL} skyltar i tio grupper.`, 'Appen väljer nästa skylt efter dina svar.'));
// The card on top: what Öva skyltar starts, how many signs the learner knows, and the signs that come next.
const sgHero = ({ label, title, known, total = SG_TOTAL, next = [], more = 0 }) => `<div class="hcard prhero"${heroLook(SG)}>
    <div class="prtop"><div class="say"><div class="hl" style="color:${SG.ink}">${label}</div><div class="t">${title}</div></div><div class="prart" style="box-shadow:0 1px 2px rgba(30, 42, 59, .08), 0 4px 12px ${inkShade(SG.ink, 0.14)}">${signsIcon2(56)}</div></div>
    <div class="hmeter">${progressBar(known / total)}<b class="fig" style="color:${known === total ? FLAG.good.ink : 'var(--text)'}">${known} av ${total}</b></div>
    <div class="sgnext">${next.map(file => sgTile(file, 38)).join('')}${more ? `<span class="more" style="color:${SG.ink}">+${more}</span>` : ''}</div></div>`;
const sgGroupRow = ([, name, face, total, known], { none = false, locked = false } = {}) => `<div class="sggroup${locked ? ' off' : ''}">${sgTile(face, 36, 34, locked ? sgLock() : '')}
    <div class="txt"><div class="name">${name}</div><div class="meter">${locked ? `<b style="text-align:left">${total} skyltar</b>`
      : `${progressBar((none ? 0 : known) / total, '#efe9df')}<b>${none ? 0 : known} av ${total}</b>`}</div></div>${locked ? '' : sgChev}</div>`;
const sgGroups = rows => `<div class="hcard white prmore">${cardHead('Grupperna')}${rows.join('<div class="sghair"></div>')}</div>`;
const sgScreen = (body, { title = SG_TITLE, button = 'Öva skyltar', to = '', tap = '', search = true, field = '', sheet = '' } = {}) => `<div class="phone">
    <div class="layer"><div class="part prpage"${to ? ` data-to="${to}" data-gap="12" data-end="${BUTTON_TOP - 16}"` : ''}>${title}${body}</div></div>
    ${to ? '<div class="bar"></div>' : ''}<div class="footfade low"></div>
    <div class="round">${icon('arrow-left', 24, 'var(--text)')}</div>${field || `<div class="crumb">${partPill(SG)}</div>`}
    ${search ? `<div class="qtools"><span class="qround${tap === 'search' ? ' tap' : ''}">${searchIcon(20, 'var(--text)')}</span></div>` : ''}
    <div class="gb"></div>${button ? footOf(button, { tap: tap === 'button' }) : ''}${sheet}${statusBar}</div>`;

const SG_AGAIN = 12;
const SG_MISSED = ['c39-1', 'c36-1', 'a29-1', 'd6-1', 'e9-1'];
const ELIN_SIGNS = () => `${sgHero({ label: 'Att öva igen', title: `${SG_AGAIN} skyltar`, known: SG_KNOWN, next: SG_MISSED, more: SG_AGAIN - 5 })}${sgGroups(SG_GROUPS.map(group => sgGroupRow(group)))}
    ${prRows('', [`<div class="mrow2"><div class="mart">${coachFace(44, 'sgc')}</div><div class="txt"><div class="name">AI-coachen</div><div class="line">${quiet('3 samtal om vägmärken')}</div></div>${sgChev}</div>`])}`;
const NOAH_SIGNS = () => `${sgHero({ label: 'Börja här', title: 'Varningsmärken', known: 0, next: ['a1-1', 'a2-1', 'a3-1', 'a4-1', 'a5-1'], more: 5 })}${sgGroups(SG_GROUPS.map(group => sgGroupRow(group, { none: true })))}`;
const FREE_SIGNS = () => `${sgHero({ label: 'Börja här', title: 'Varningsmärken', known: 0, total: 41, next: ['a1-1', 'a2-1', 'a3-1', 'a4-1', 'a5-1'], more: 5 })}
    <div class="prow signin" style="margin-top:12px"><span class="lockround" style="background:${SG.pill}">${icon('lock', 18, SG.ink, 2.2)}</span><div class="txt"><div class="name">Lås upp alla ${SG_TOTAL} skyltar</div>
      <div class="line">Varningsmärken är fria att öva på</div></div>${sgChev}</div>
    ${sgGroups(SG_GROUPS.map((group, i) => sgGroupRow(group, { none: true, locked: i > 0 })))}`;
const AMINA_SIGNS = () => `${sgHero({ label: 'Du kan alla skyltar', title: 'Håll dem i minnet', known: SG_TOTAL, next: ['c39-1', 'b7-1', 'a29-1', 'e9-1', 'd7-1'], more: 5 })}${sgGroups(SG_GROUPS.map(([id, name, face, total]) => sgGroupRow([id, name, face, total, total])))}`;

// The search, over the whole package and without a connection: a name, a code or a word of the meaning.
const sgHit = ([file, name, line, state]) => `<div class="sghit">${sgTile(file, 40)}<div class="txt"><div class="name">${name}</div><div class="line">${line}</div></div>${stateMark(state, 22)}</div>`;
const SEARCH_VIEW = () => sgScreen(`<div class="sgfound">8 skyltar</div><div class="hcard white prmore" style="margin-top:10px">${[
  ['d4-1', 'Påbjuden cykelbana', 'D4 · Påbudsmärken', 'understood'], ['d6-1', 'Påbjuden gång- och cykelbana', 'D6 · Påbudsmärken', 'not'],
  ['d7-1', 'Påbjudna gång- och cykelbanor', 'D7 · Påbudsmärken', 'partly'], ['b8-1', 'Cykelöverfart', 'B8 · Väjningspliktsmärken', 'understood'],
  ['c10-1', 'Förbud mot trafik med cykel och moped klass II', 'C10 · Förbudsmärken', 'none'], ['e33', 'Cykelgata', 'E33 · Anvisningsmärken', 'none'],
  ['m16-1', 'Cykelpassage eller cykelöverfart', 'M16 · Vägmarkeringar', 'none'], ['m26-1', 'Cykel', 'M26 · Vägmarkeringar', 'none']].map(sgHit).join('<div class="hair2" style="margin-left:78px"></div>')}</div>`,
{ title: '', button: '', search: false, field: `<div class="sgfield">${searchIcon(18, SG.ink)}<span>cykel</span><i></i><span>${icon('x', 18, 'var(--muted)', 2.2)}</span></div>` });

// ---------------------------------------------------------------- S46 a group

const SG_COUNTS = { understood: 14, partly: 5, not: 3, none: 24 };
// How the learner stands with the signs of a group: a part of the bar for each state, and the symbols with their words.
const sgStates = (face, counts) => { const all = Object.values(counts).reduce((a, b) => a + b, 0);
  return `<div class="hcard prhero"${heroLook(SG)}><div class="prtop"><div class="say"><div class="hl" style="color:${SG.ink}">Du kan</div><div class="t">${counts.understood} av ${all} skyltar</div></div>
      <div class="prart" style="display:flex;align-items:center;justify-content:center;background:#ffffff;box-shadow:0 1px 2px rgba(30, 42, 59, .08), 0 4px 12px ${inkShade(SG.ink, 0.14)}">${sgn(face, 42)}</div></div>
    <div class="hmeter" style="height:14px"><div class="sgbar" style="flex:1">${Object.entries(counts).filter(([, k]) => k > 0).map(([state, k]) => `<i style="flex:${k};background:${state === 'none' ? '#ffffff' : fillOf(FLAG[SG_FLAG[state]])}"></i>`).join('')}</div></div>
    <div class="sgcounts">${Object.entries(counts).map(([state, k]) => `<div>${stateMark(state, 16)}<span><b>${k}</b> ${state === 'none' ? 'nya' : SG_WORD[state].toLowerCase()}</span></div>`).join('')}</div></div>`; };
const PROHIBITION = ['c1-1', 'c2-1', 'c3-1', 'c4-1', 'c5-1', 'c6-1', 'c7-1', 'c8-1', 'c9-1', 'c10-1', 'c11-1', 'c12-1', 'c13-1', 'c14-1', 'c15-1', 'c16-1', 'c17-1', 'c18-1', 'c19-1', 'c20-1', 'c21-1', 'c22-1', 'c23-1', 'c24-1',
  'c25-1', 'c26-1', 'c27-1', 'c28-1', 'c29-1', 'c30-1', 'c31-3', 'c32-3', 'c33-1', 'c34', 'c35-1', 'c36-1', 'c37-1', 'c38-1', 'c39-1', 'c40-1', 'c41-1', 'c42-1', 'c43-1', 'c44', 'c45', 'c46'];
const PROHIBITION_STATES = { 'c1-1': 'understood', 'c2-1': 'understood', 'c3-1': 'understood', 'c4-1': 'partly', 'c7-1': 'understood', 'c10-1': 'partly', 'c15-1': 'understood',
  'c25-1': 'partly', 'c26-1': 'understood', 'c27-1': 'understood', 'c28-1': 'understood', 'c30-1': 'not', 'c31-3': 'understood', 'c32-3': 'understood', 'c34': 'understood', 'c35-1': 'understood',
  'c36-1': 'not', 'c37-1': 'partly', 'c38-1': 'partly', 'c39-1': 'not', 'c40-1': 'understood', 'c42-1': 'understood', 'c43-1': 'understood' };
const sgCell = (file, state = 'none') => `<div class="sgcell">${sgn(file, 90, 72)}${state === 'none' ? '' : `<span class="state">${stateMark(state, 24)}</span>`}</div>`;
// Another group on the same page, to see that wide plates and road markings fit the poster too.
const OTHER_GROUPS = {
  direction: { name: 'Lokaliseringsmärken', about: rowsOf('De visar vägen till orter, platser och vägar.'), face: 'f5-1', button: 'Öva lokaliseringsmärken', counts: { understood: 2, partly: 1, not: 0, none: 31 },
    files: ['f1-1', 'f2-1', 'f3-1', 'f4-1', 'f5-1', 'f6-1', 'f7-1', 'f8-1', 'f9-1', 'f10-1', 'f11-1', 'f12-1', 'f13-1', 'f14-1', 'f15-1'], states: { 'f1-1': 'understood', 'f5-1': 'understood', 'f8-1': 'partly' } },
  additional: { name: 'Tilläggstavlor', about: rowsOf('De sitter under ett vägmärke.', 'De säger när och hur långt det gäller.'), face: 't2-1', button: 'Öva tilläggstavlor', counts: { understood: 0, partly: 0, not: 0, none: 24 },
    files: ['t1', 't2-1', 't3-1', 't4-1', 't5', 't6-1', 't7', 't8-3', 't9-1', 't10', 't11-6', 't12-5', 't13-1', 't14-1', 't15-1'], states: {} },
  markings: { name: 'Vägmarkeringar', about: rowsOf('Linjer, pilar och texter målade på vägen.'), face: 'm15-1', button: 'Öva vägmarkeringar', counts: { understood: 5, partly: 0, not: 0, none: 30 },
    files: ['m1-1', 'm2-1', 'm3-1', 'm4-1', 'm5-1', 'm6-1', 'm7-1', 'm8-1', 'm9-1', 'm10-1', 'm11-1', 'm12-1', 'm13-1', 'm14-1', 'm15-1'], states: { 'm1-1': 'understood', 'm2-1': 'understood', 'm8-1': 'understood', 'm13-1': 'understood', 'm15-1': 'understood' } },
  signals: { name: 'Signaler och tecken', about: rowsOf('Trafiksignaler och tecken av polis och vakt.'), face: 'sig5-1', button: 'Öva signaler och tecken', counts: { understood: 0, partly: 0, not: 0, none: 44 },
    files: ['sig1-1', 'sig2-1', 'sig3-1', 'sig10-1', 'sig16-1', 'x1', 'x3-1', 'x8-1', 'y1', 'y3-1', 'p1-1', 'p2-1', 'p8-1', 'p10-1', 'v1'], states: {} },
};
const otherGroup = kind => { const g = OTHER_GROUPS[kind]; return sgScreen(`${sgStates(g.face, g.counts)}<div class="sggrid">${g.files.map(file => sgCell(file, g.states[file])).join('')}</div>`, { title: heading(g.name, g.about), button: g.button, search: false }); };
const sgGroupPage = ({ to = '', sheet = '' } = {}) => sgScreen(`${sgStates('c31-3', SG_COUNTS)}
    <div class="prow with-art" style="margin-top:12px"><div class="art">${bookIcon2(40, true)}</div><div class="txt"><div class="name">Läs lektionen</div><div class="line">Teorikunskap · 5 min</div></div>${sgChev}</div>
    <div class="sggrid">${PROHIBITION.map(file => sgCell(file, PROHIBITION_STATES[file])).join('')}</div>`,
{ title: heading('Förbudsmärken', rowsOf('Oftast runda och gula med röd kant.', 'De säger vad du inte får göra.')), button: 'Öva förbudsmärken', search: false, to, sheet });

// ---------------------------------------------------------------- S47 a sign, and the one it is taken for

const sgLaw = section => `<div class="srcline">${icon('scale', 14, SG.ink, 2)}<span>Vägmärkesförordningen <b style="color:${SG.ink}">${section}</b></span></div>`;
const sgListen = `<span class="qround" style="background:var(--surface)">${icon('volume-2', 20, 'var(--text)')}</span>`;
const sgHalves = (left, right) => `<div class="foot halves" style="top:${BUTTON_TOP}px"><div class="btn ghost"><span>${left}</span></div><div class="btn"><span>${right}</span></div></div>`;
const sgSignSheet = (file, state, section, similar) => { const [code, name, meaning] = SG_SIGN[file]; return `<div class="dim"></div><div class="bsheet sgsheet" style="padding-bottom:114px"><div class="grab"></div>
    <div class="sgtop"><div class="sgchips"><span class="sgcode" style="background:${SG.pill};color:${SG.ink}">${code}</span><span class="sgstate" style="color:${MSTATE[state].ink}">${stateMark(state, 20)}${SG_WORD[state]}</span></div>${sgListen}</div>
    <div class="sgtile sgbig">${sgn(file, 220, 152)}</div>
    <h3>${name}</h3><p>${meaning}</p>${sgLaw(section)}
    <div class="sgsimilar"><div class="head">Lätt att blanda ihop med</div>${similar.map(other => `<div class="row">${sgTile(other, 34)}<span>${SG_SIGN[other][1]}</span>${sgChev}</div>`).join('<div class="hair2" style="margin-left:68px"></div>')}</div>
  </div>${sgHalves('Föregående', 'Nästa')}`; };
// Two signs side by side, each with its name and what it means: from a sign's sheet, and after a wrong choice.
const sgPair = (one, other, labels = []) => `<div class="sgpair">${[one, other].map((file, i) => { const [, name, meaning] = SG_SIGN[file];
  return `<div>${labels[i] ? `<div class="lab" style="color:${i ? 'var(--correct)' : 'var(--incorrect)'}">${labels[i]}</div>` : ''}<div class="sgtile">${sgn(file, 128, 92)}</div><div class="nm">${name}</div><div class="mn">${meaning}</div></div>`; }).join('')}</div>`;
const sgPairSheet = (one, other) => `<div class="dim"></div><div class="bsheet sgsheet" style="padding-bottom:128px"><div class="grab"></div>
    <h3 style="margin-top:0">Lätt att blanda ihop</h3>${sgPair(one, other)}</div><div class="foot" style="top:${BUTTON_TOP}px"><div class="btn"><span>Klar</span></div></div>`;

// ---------------------------------------------------------------- S19 a round of ten

const sgTally = done => `<div class="checkbar" style="left:20px;right:20px;top:84px">${Array.from({ length: 10 }, (_, i) => `<span style="background:${i < done ? SG.line : '#e9e2d6'}"></span>`).join('')}</div>`;
const sgRound = ({ number, body, title = 'Vägmärken', button = 'Svara', off = false, feedback = '', tap = '' }) => `<div class="phone">
    <div class="layer"><div class="sground">${body}</div></div>${feedback}
    <div class="round">${icon('x', 24, 'var(--text)')}</div><div class="stitle"><b>${title}</b><i style="color:${SG.ink}">${number} av 10</i></div>
    <div class="qtools"><span class="qround qlang"><b>AR</b></span><span class="qround">${icon('volume-2', 20, 'var(--text)')}</span></div>${sgTally(number)}
    <div class="gb"></div>${footOf(button, { off, tap: tap === 'button' })}${statusBar}</div>`;
const NAME_OPTIONS = ['Förbud mot att parkera fordon', 'Förbud mot att stanna och parkera fordon', 'Förbud mot trafik med fordon', 'Ändamålsplats'];
const sgOption = (text, kind) => kind === 'chosen'
  ? `<div class="popt chosen" style="border-color:${SG.line};background:${SG.tint}"><span class="pradio on" style="border-color:${SG.ink}"></span><span>${text}</span></div>` : optCard(text, kind);
// A new sign: its picture with four names.
const pictureBody = (chosen, right = -1, tap = false) => `<div class="sgtile sgpic">${sgn('c39-1', 240, 160)}</div><div class="sgask">Vad betyder skylten?</div>
    <div class="popts">${NAME_OPTIONS.map((text, i) => { const row = sgOption(text, right >= 0 ? (i === right ? 'right' : i === chosen ? 'wrong' : '') : i === chosen ? 'chosen' : '');
      return tap && i === 0 ? row.replace('class="popt', 'class="tap popt') : row; }).join('')}</div>`;
// A sign that the learner has had right once: its name with four pictures.
const PICTURE_OPTIONS = ['c36-1', 'c35-1', 'c37-1', 'c39-1'];
const nameBody = (chosen, right = -1) => `<div class="sgask" style="margin-top:4px"><small style="color:${SG.ink}">Vilken skylt är det?</small>Förbud mot att parkera fordon på dag med udda datum</div>
    <div class="sgfour">${PICTURE_OPTIONS.map((file, i) => { const kind = right >= 0 ? (i === right ? 'right' : i === chosen ? 'wrong' : '') : i === chosen ? 'chosen' : '';
      const look = { right: 'box-shadow:inset 0 0 0 2px var(--correct);background:var(--correct-bg)', wrong: 'box-shadow:inset 0 0 0 2px var(--incorrect);background:var(--incorrect-bg)', chosen: `box-shadow:inset 0 0 0 2px ${SG.line};background:${SG.tint}` }[kind] ?? '';
      return `<div class="sgopt" style="${look}">${sgn(file, 104)}${kind === 'right' ? badge : kind === 'wrong' ? crossMark : `<span class="pradio${kind ? ' on' : ''}"${kind ? ` style="border-color:${SG.ink}"` : ''}></span>`}</div>`; }).join('')}</div>`;
const sgWrong = `<div class="prfeed bad sgfeed" style="top:362px"><div class="fhead">${crossMark}<span>Inte riktigt</span></div>${sgPair('c35-1', 'c39-1', ['Du valde', 'Rätt svar'])}</div>`;
const sgRight = `<div class="prfeed ok sgfeed" style="top:596px"><div class="fhead">${badge}<span>Rätt</span></div>
    <p>Du får inte parkera här på dagar med udda datum. Ett streck betyder udda.</p>${sgLaw('2 kap. 8 §')}</div>`;

// ---------------------------------------------------------------- S44 the end of a round

const ROUND_END = [['c39-1', 'not'], ['e9-1', 'not'], ['c36-1', 'understood'], ['a29-1', 'understood'], ['d6-1', 'understood'], ['c30-1', 'partly'], ['b7-1', 'partly'], ['d7-1', 'partly'], ['a25-1', 'partly'], ['e19-1', 'partly']];
const sgEnd = () => `<div class="phone">
    <div class="layer"><div class="part prpage">${heading('Omgången är klar', '10 skyltar på 3 minuter.')}
      <div class="hcard prhero"${heroLook(SG)}><div class="prtop"><div class="say"><div class="hl" style="color:${SG.ink}">På första försöket</div><div class="t">8 av 10 rätt</div></div><div class="prart">${signsIcon2(56)}</div></div>
        <div class="hmeter">${progressBar((SG_KNOWN + 3) / SG_TOTAL)}<b class="fig">${SG_KNOWN + 3} av ${SG_TOTAL}</b></div><div class="hline">Du kan 3 skyltar till.</div></div>
      <div class="hcard white prchart" style="padding-bottom:16px">${cardHead('Skyltarna i omgången')}<div class="sgfive">${ROUND_END.map(([file, state]) => `<span class="sgtile">${sgn(file, 42)}<span class="state">${stateMark(state, 20)}</span></span>`).join('')}</div>
        <div class="sgcounts" style="justify-content:flex-start;gap:16px;margin-top:14px">${[['not', 2, 'öva igen'], ['partly', 5, 'på väg'], ['understood', 3, 'kan']].map(([state, k, word]) => `<div>${stateMark(state, 16)}<span><b>${k}</b> ${word}</span></div>`).join('')}</div></div>
      ${prRows('', [`<div class="mrow2"><div class="mart">${planIcon2(ELIN.share, 44, true)}</div><div class="txt"><div class="name">Din plan</div><div class="line">${quiet('Idag 12 av 30 minuter')}</div></div>${sgChev}</div>`])}</div></div>
    <div class="footfade over"></div><div class="round">${icon('x', 24, 'var(--text)')}</div><div class="crumb">${partPill(SG)}</div>
    <div class="gb"></div>${footOf('Klar', { quiet: 'Öva 10 till' })}${statusBar}</div>`;

// Home with the door of Vägmärken: how many signs she knows, and in the red flag of wrong answers those to practise again.
const signsHome = () => screenNext({ ...ELIN_NEXT, doors: { ...ELIN_NEXT.doors, signs: `${flagged('wrong', `${SG_AGAIN} att öva igen`)}<span class="acount"> · ${SG_KNOWN} av ${SG_TOTAL}</span>` } }, { minutes: 7, goal: 30 })
  .replace(/<div class="crow">(?=(?:(?!<div class="crow">)[\s\S])*?<div class="name">Vägmärken<\/div>)/, '<div class="crow tap" data-tx=".82">');

const SIGNS_VIEW = {
  home: signsHome, start: () => sgScreen(ELIN_SIGNS(), { tap: 'button' }),
  elin: () => sgScreen(ELIN_SIGNS()), more: () => sgScreen(ELIN_SIGNS(), { to: 'end' }), noah: () => sgScreen(NOAH_SIGNS()), free: () => sgScreen(FREE_SIGNS()), amina: () => sgScreen(AMINA_SIGNS()),
  direction: () => otherGroup('direction'), additional: () => otherGroup('additional'), markings: () => otherGroup('markings'), signals: () => otherGroup('signals'),
  search: SEARCH_VIEW, group: () => sgGroupPage(), groupmore: () => sgGroupPage({ to: 'sggrid' }),
  sign: () => sgGroupPage({ to: 'sggrid', sheet: sgSignSheet('c39-1', 'not', '2 kap. 8 §', ['c35-1', 'c36-1']) }), pair: () => sgGroupPage({ to: 'sggrid', sheet: sgPairSheet('c39-1', 'c35-1') }),
  picture: () => sgRound({ number: 3, body: pictureBody(-1), off: true }), chosen: () => sgRound({ number: 3, body: pictureBody(0), tap: 'button' }), choosing: () => sgRound({ number: 1, body: pictureBody(-1, -1, true), off: true }),
  wrong: () => sgRound({ number: 1, body: pictureBody(0, 1), button: 'Nästa skylt', feedback: sgWrong }),
  name: () => sgRound({ number: 2, body: nameBody(-1), off: true }), namechosen: () => sgRound({ number: 4, body: nameBody(0) }),
  right: () => sgRound({ number: 2, body: nameBody(0, 0), button: 'Nästa skylt', feedback: sgRight }), end: sgEnd,
};
