// Draws Övning for WP-137 (#304): S43, the page of the part, and the whole flow from Home's door to every
// page and sheet under it, as the PO asked on 2026-12-22 ("hela skärmflödet", with a premium feel). Övning is
// turquoise, the colour of its door on Home, and every page and sheet under it follows that colour: the tag,
// the cards on top, the tally of a session, the chosen answer, the sources and the coach. The colours of
// meaning keep right, wrong and the pass mark, and the button keeps the app's blue, as in Teorikunskap. Loads
// after home.js, book.js, icons2.js, doors2.js and plan.js, and uses their pieces. Sizes are dp on an iPhone 15
// (393 × 852), and the texts are the design's Swedish texts. The numbers are made up, for a bank of 2 140
// questions, and the question is a sample written from the law.

const PC = PART.practice;
// The pass mark of the real test: 52 of the 65 scored questions, 80 %.
const PASS = 0.8;
const BANK = '2&nbsp;140';
// The questions of each test area, in the order of the package, and the free tier's share of them.
const PR_ORDER = ['vehicle', 'environment', 'safety', 'rules', 'personal'];
const PR_COUNT = { vehicle: '420', environment: '160', safety: '380', rules: '940', personal: '240' };
const FREE_COUNT = { vehicle: '10', environment: '10', safety: '10', rules: '10', personal: '10' };
// The share of right answers that the learner can expect in each area, from the estimate behind the likely
// score on Home (SWR-APP-175). Elin a week in is weakest in Trafikregler, as her door on Home says, and Amina
// is at or over the pass mark in every area.
const ELIN_SHARES = { rules: 0.64, safety: 0.71, vehicle: 0.78, personal: 0.84, environment: 0.88 };
const AMINA_SHARES = { safety: 0.82, rules: 0.85, vehicle: 0.87, personal: 0.91, environment: 0.94 };
const weakestFirst = shares => Object.entries(shares).sort((a, b) => a[1] - b[1]);
const percent = share => `${Math.round(share * 100)}&nbsp;%`;
// Under the pass mark a share is orange, and at or over it green (SWR-APP-212, D-173).
const meaningOf = share => share >= PASS ? FLAG.good : FLAG.gap;
// A bar fills with a soft gradient into the colour of its meaning, so that it has depth.
const fillOf = m => `linear-gradient(90deg, ${mixHex(m.mark, '#ffffff', 0.3)}, ${m.mark})`;

// ---------------------------------------------------------------- the drawings of the choices

// Each way to practise has a drawing of its own in Övning's turquoise, made from the question card of Övning's
// drawing, with its mark on the tile's top left corner, half over its edge on a white ring, where it shows best
// (the PO, 2026-12-22): the mistakes a red cross, the saved questions a bookmark, the mixed questions a shuffled
// pair with the shuffle. Light from the top left, a soft shadow under each card.
const cardDefs = id => `<defs><linearGradient id="${id}p" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="${lighter(PC.tint, 0.35)}"/></linearGradient></defs>`;
const qCard = id => `<rect x="14.2" y="10.8" width="21" height="29" rx="3.6" fill="#1e2a3b" opacity=".1"/>
    <rect x="13.4" y="9.4" width="21" height="29" rx="3.6" fill="url(#${id}p)" stroke="${PC.pill}" stroke-width="1"/>
    <path d="M20.3 18.3C20.3 15.8 22 14.3 24 14.3C26 14.3 27.6 15.7 27.6 17.6C27.6 19.5 26.2 20.3 25.2 21.1C24.4 21.8 24 22.5 24 23.8" fill="none" stroke="${PC.ink}" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="24" cy="27.3" r="1.45" fill="${PC.ink}"/><rect x="18.5" y="31.4" width="11" height="1.9" rx=".95" fill="${PC.line}"/>`;
// The mark on the corner: its ring takes 46 % of the tile, and its centre stands on the curve of the corner.
const cornerMark = (fill, body, size = 44) => { const d = 0.46 * size, at = (12 / 44) * size * (1 - Math.SQRT1_2) - d / 2;
  return `<i class="cmark" style="width:${n(d)}px;height:${n(d)}px;top:${n(at)}px;left:${n(at)}px"><svg viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="12" cy="12" r="12" fill="#ffffff"/><circle cx="12" cy="12" r="10" fill="${fill}"/>${body}</svg></i>`; };
const mistakesArt = (size = 44, done = false) => tile2(PC, (shadow, id) => `${cardDefs(id)}<ellipse cx="24.4" cy="43" rx="12.4" ry="2" fill="${shadow}"/>
    <g transform="rotate(-6 24 25)">${qCard(id)}</g>`, size, true) + cornerMark(done ? FLAG.good.mark : FLAG.wrong.mark, done
      ? '<path d="M7.6 12.3l3 3 5.8-6.1" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>'
      : '<path d="M8.4 8.4l7.2 7.2M15.6 8.4l-7.2 7.2" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>', size);
const savedArt = (size = 44) => tile2(PC, (shadow, id) => `${cardDefs(id)}<ellipse cx="24.4" cy="43" rx="12.4" ry="2" fill="${shadow}"/>
    <g transform="rotate(5 24 25)">${qCard(id)}</g>`, size, true)
  + cornerMark(PC.ink, '<path d="M9.2 6.9h5.6a.8.8 0 0 1 .8.8v9.6l-3.6-2.6-3.6 2.6V7.7a.8.8 0 0 1 .8-.8z" fill="#fff"/>', size);
const mixedArt = (size = 44) => tile2(PC, (shadow, id) => `${cardDefs(id)}<ellipse cx="24.4" cy="43" rx="13.4" ry="2" fill="${shadow}"/>
    <g transform="rotate(-15 20 40)"><rect x="12.4" y="9.4" width="21" height="29" rx="3.6" fill="${PC.line}"/></g>
    <g transform="rotate(8 26 40)">${qCard(id)}</g>`, size, true)
  + cornerMark(PC.ink, `<g transform="translate(6.96 6.96) scale(.42)" fill="none" stroke="#fff" stroke-width="5.2" stroke-linecap="round" stroke-linejoin="round">${ICONS.shuffle}</g>`, size);
// The drawing of a sheet: a symbol of Lucide on a tile in Övning's colours.
const iconTile = (name, size = 56) => tile2(PC, shadow => `<ellipse cx="24.4" cy="41.6" rx="11.4" ry="1.9" fill="${shadow}"/>
    <g transform="translate(12 10.4)" fill="none" stroke="${PC.ink}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]}</g>`, size, true);

// ---------------------------------------------------------------- S43 Övning

// The bar of a share against the pass mark, as PassBar draws it in the app: the share in its colour of meaning,
// and the tick at the pass mark. The progress to the first picture is green, and an exam's areas are segments.
const passBar = (share, track = '#ffffff', h = 10) => `<div class="pbar" style="height:${h}px;background:${track}">
    <i style="width:${n(share * 100)}%;background:${fillOf(meaningOf(share))}"></i>
    <s style="left:calc(${n(PASS * 100)}% - 1px);top:${-h / 2 - 1}px;height:${2 * h + 2}px"></s></div>`;
const progressBar = (share, track = '#ffffff') => `<div class="pbar" style="background:${track}"><i style="width:${n(share * 100)}%;background:${fillOf(FLAG.good)}"></i></div>`;
const segments = (k, total, track = '#ffffff') => `<div class="psegs">${Array.from({ length: total }, (_, i) =>
  `<i style="background:${i < k ? fillOf(FLAG.good) : track}"></i>`).join('')}</div>`;

// The card on top, in Övning's turquoise: what Börja öva starts and why, its figure on a bar, and the drawing of
// the part it opens. Every state keeps this shape, so that the card keeps its place as the learner goes on.
// Another part's colours give the card its light and shadows, as HeroCard's look does in the app (Teorikunskap, D-183).
const inkShade = (ink, alpha) => `rgba(${rgbOf(ink).join(', ')}, ${alpha})`;
const heroLook = look => look === PC ? '' : ` style="background:linear-gradient(155deg, ${mixHex(look.tint, '#ffffff', 0.4)} 0%, ${mixHex(look.tint, look.pill, 0.45)} 100%);box-shadow:inset 0 1px 0 rgba(255, 255, 255, .9), 0 1px 2px rgba(30, 42, 59, .05), 0 8px 22px ${inkShade(look.ink, 0.09)}"`;
const prHero = ({ label, title, meter, figure, figColour = 'var(--text)', line, art, look = PC }) => `<div class="hcard prhero"${heroLook(look)}>
    <div class="prtop"><div class="say"><div class="hl" style="color:${look.ink}">${label}</div><div class="t">${title}</div></div><div class="prart"${look === PC ? '' : ` style="box-shadow:0 1px 2px rgba(30, 42, 59, .08), 0 4px 12px ${inkShade(look.ink, 0.14)}"`}>${art}</div></div>
    <div class="hmeter">${meter}<b class="fig" style="color:${figColour}">${figure}</b></div>
    <div class="hline">${line}</div></div>`;
const NOAH_HERO = prHero({ label: 'Börja här', title: 'Blandade frågor', meter: progressBar(0), figure: '0 av 20',
  line: 'Efter 20 svar ser du var du är stark och var du behöver öva.', art: practiceIcon2(56) });
const weakestHero = shares => { const [area, share] = weakestFirst(shares)[0]; return prHero({ label: 'Öva härnäst', title: AREA[area].name,
  meter: passBar(share), figure: percent(share), figColour: meaningOf(share).ink,
  line: `Ditt svagaste område. Gränsen för godkänt är ${percent(PASS)}.`, art: practiceIcon2(56) }); };
const READY_HERO = prHero({ label: 'Öva härnäst', title: 'Redo för ett helt prov?', meter: segments(5, 5), figure: '5 av 5',
  figColour: FLAG.good.ink, line: 'Alla områden är över gränsen. Ett helt prov är 70&nbsp;frågor på 50&nbsp;minuter.', art: examIcon2(56) });

// A white card with its head: its name, and for the bars the legend of the tick.
const cardHead = (title, legend = false) => `<div class="chead2"><span>${title}</span>${legend
  ? `<span class="legend"><s></s>Godkänt ${percent(PASS)}</span>` : ''}</div>`;
const chev = (size = 20) => icon('chevron-right', size, PC.ink, 2.2);
// Dina områden: after the first picture, each area on its bar, the weakest first; before it, the areas in the
// package's order with their questions. A tap on an area starts it.
const shareRow = ([area, share]) => `<div class="srow"><div class="sline"><span class="sn">${AREA[area].name}</span>${chev(18)}</div>
    <div class="smeter">${passBar(share, '#efe9df', 8)}<b style="color:${meaningOf(share).ink}">${percent(share)}</b></div></div>`;
const countRow = (area, counts) => `<div class="srow"><div class="sline"><span class="sn">${AREA[area].name}</span>${chev(18)}</div>
    <div class="smeter"><span class="sc">${counts[area]} frågor</span></div></div>`;
const areasByShare = shares => `<div class="hcard white prchart">${cardHead('Dina områden', true)}${weakestFirst(shares).map(shareRow).join('')}</div>`;
const areasByOrder = counts => `<div class="hcard white prchart">${cardHead('Dina områden')}${PR_ORDER.map(area => countRow(area, counts)).join('')}</div>`;
// Fler sätt att öva: the mistakes in red (D-173), the saved questions and mixed questions from every area. A
// choice without questions says so in grey, has no chevron and cannot be chosen.
const quiet = text => `<span class="acount">${text}</span>`;
const flagged = (kind, text) => `<span class="aflag" style="color:${FLAG[kind].ink}"><i style="background:${FLAG[kind].mark}"></i>${text}</span>`;
const moreRow = (art, name, line, open = true) => `<div class="mrow2${open ? '' : ' off'}"><div class="mart">${art}</div>
    <div class="txt"><div class="name">${name}</div><div class="line">${line}</div></div>${open ? chev() : ''}</div>`;
const prRows = (title, rows) => `<div class="hcard white prmore">${title ? cardHead(title) : ''}${rows.join('<div class="hair2"></div>')}</div>`;
const moreWays = ({ mistakes = 0, saved = 0 } = {}) => prRows('Fler sätt att öva', [
  moreRow(mistakesArt(), 'Mina fel', mistakes ? flagged('wrong', `${mistakes} frågor`) : quiet('Inga fel att öva på just nu'), mistakes > 0),
  moreRow(savedArt(), 'Sparade frågor', quiet(saved ? `${saved} frågor` : 'Inga sparade frågor än'), saved > 0),
  moreRow(mixedArt(), 'Blandade frågor', quiet(`${BANK} frågor från alla områden`))]);
// Without an account, the free questions, and the way to the sign-in with a lock, as in Teorikunskap.
const SIGN_IN_ROW = `<div class="prow signin"><span class="lockround" style="background:${PC.pill}">${icon('lock', 18, PC.ink, 2.2)}</span>
    <div class="txt"><div class="name">Logga in för alla ${BANK} frågor</div><div class="line">50 frågor är fria att öva på</div></div>${chev()}</div>`;

const PR_TITLE = heading('Öva inför provet', `${BANK} frågor i fem områden. Appen väljer nästa fråga efter dina svar.`);
// The page's button where every screen has it, in the app's blue. `off` greys it while it waits, `tap` marks
// it as the place the learner taps next in the sheets of the flow, and `quiet` adds a link under it.
// The foot: the page's button where Home has Börja and Teorikunskap has its button, 50 dp over the bottom
// edge, and a quiet link over it when the page has one (D-162).
const BUTTON_TOP = 754;
const footOf = (label, { off = false, tap = false, quiet: link = '' } = {}) => `<div class="foot" style="top:${BUTTON_TOP - (link ? 56 : 0)}px">
    ${link ? `<div class="quiet overbtn"><div class="centre">${link}</div></div>` : ''}
    <div class="btn${off ? ' off' : ''}${tap ? ' tap" data-tx=".78' : ''}"><span>${label}</span></div></div>`;
// The back button and the tag of Övning, the page, and the page's button at the foot. `to` scrolls the page
// to its end, under the bar of the back button.
const practiceScreen = (body, { button = 'Börja öva', to = '', tap = false } = {}) => `<div class="phone">
    <div class="layer"><div class="part prpage"${to ? ` data-to="${to}" data-gap="12" data-end="${BUTTON_TOP - 16}"` : ''}>${PR_TITLE}${body}</div></div>
    ${to ? '<div class="bar"></div>' : ''}<div class="footfade low"></div>
    <div class="round">${icon('arrow-left', 24, 'var(--text)')}</div><div class="crumb">${partPill(PC)}</div>
    <div class="gb"></div>${footOf(button, { tap })}${statusBar}</div>`;
const ELIN_PAGE = `${weakestHero(ELIN_SHARES)}${areasByShare(ELIN_SHARES)}${moreWays({ mistakes: 14, saved: 6 })}`;

// ---------------------------------------------------------------- S07 and S08: a question and its answer

// A sample question written from Trafikförordningen 3 kap. 18 §, with its picture from above. The learner's
// car takes Övning's colours here, as it takes Teorikunskap's in a lesson.
const Q = {
  area: AREA.rules.name,
  text: 'Du kommer till en korsning utan vägmärken. En bil närmar sig från höger. Vem har väjningsplikt?',
  options: ['Du har väjningsplikt', 'Bilen från höger har väjningsplikt', 'Den som kommer först till korsningen kör först'],
  right: 0, chosen: 1,
  explain: 'I en korsning utan vägmärken gäller högerregeln. Du har väjningsplikt mot den som kommer från höger.',
  source: ['Trafikförordningen', '3 kap. 18 §'],
};
// A second sample question, written from Trafikförordningen 3 kap. 53 §, which has no picture yet (D-176).
const Q2 = {
  area: AREA.rules.name, sign: 'signpost',
  text: 'Får du stanna bilen fem meter före ett övergångsställe?',
  options: ['Nej, inte inom tio meter före övergångsstället', 'Ja, om ingen gående är på väg över', 'Ja, om du stannar högst en minut'],
  right: 0, chosen: -1,
};
const PR_CAR = ['#dcf2f4', '#a8dce3', '#5cb8c4', '#165c66'];
const prScene = (w, h, box) => BOOK_CAR.reduce((svg, colour, i) => svg.split(colour).join(PR_CAR[i]),
  scene('crossroads', w, h, { numbers: false, design: [353, 188], box }));

// An answer: open, chosen in Övning's turquoise, or after Svara right in green and wrong in red, each with its
// symbol and word, so that the colour is never the only sign.
const optCard = (text, kind, tap = false) => {
  const at = tap ? ' tap" data-tx=".22' : '';
  if (kind === 'right') return `<div class="popt right${at}">${badge}<span>${text}</span><b>Rätt svar</b></div>`;
  if (kind === 'wrong') return `<div class="popt wrong${at}">${crossMark}<span>${text}</span><b>Ditt svar</b></div>`;
  if (kind === 'chosen') return `<div class="popt chosen${at}" style="border-color:${PC.line};background:${PC.tint}"><span class="pradio on" style="border-color:${PC.ink}"></span><span>${text}</span></div>`;
  return `<div class="popt${at}"><span class="pradio"></span><span>${text}</span></div>`;
};
const kindOf = (state, i, q) => {
  if (state === 'chosen') return i === q.chosen ? 'chosen' : '';
  if (state === 'wrong') return i === q.right ? 'right' : i === q.chosen ? 'wrong' : '';
  if (state === 'right') return i === q.right ? 'right' : '';
  return '';
};
// The place of a question's picture while it has none (D-176), as PicturePlaceholder draws it in the app: a
// calm road to the horizon in Övning's colours, where the sign of the question's test area stands.
const placeholderOf = sign => `<div class="hcard qpic2 qplace" style="background:${PC.tint}">
    <svg viewBox="0 0 320 176" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <path d="M0 76 C28 64 62 60 96 70 C118 76 136 82 160 82 C186 82 204 66 240 62 C272 58 300 66 320 72 V88 H0 Z" fill="${PC.pill}"/>
      <path d="M0 88 H320 V176 H0 Z" fill="#ffffff" fill-opacity=".55"/><path d="M154 88 H166 L262 176 H58 Z" fill="#ffffff"/>
      <path d="M154 88 L58 176 M166 88 L262 176" stroke="${PC.pill}" stroke-width="2"/>
      ${[[126, 133, 1.6], [143, 155, 2.2], [164, 184, 3]].map(([a, b, w]) => `<line x1="160" y1="${a}" x2="160" y2="${b}" stroke="${PC.line}" stroke-width="${w}" stroke-linecap="round"/>`).join('')}
    </svg><span class="qsign">${icon(sign, 28, PC.ink)}</span></div>`;
// The question: in a session of mixed questions its test area as a tag in Övning's colours, as the tags that
// name what a page shows, and in a session of one area no tag, because the title names the area (D-176).
// The picture comes first and the question under it, as in the real test (D-181).
const questionBody = (state, tapOption = -1, { q = Q, tag = false } = {}) => `${tag ? `<span class="atag" style="background:${PC.pill};color:${PC.ink}">${q.area}</span>` : ''}
    ${q.sign ? placeholderOf(q.sign) : `<div class="hcard qpic2" style="background:${PC.tint}">${prScene(353, 176, [0, 6, 353, 176])}<span class="zoom">${icon('maximize-2', 18, 'var(--text)', 2.2)}</span></div>`}
    <div class="qtext">${q.text}</div>
    <div class="popts">${q.options.map((text, i) => optCard(text, kindOf(state, i, q), i === tapOption)).join('')}</div>`;
// The feedback rises from the foot after Svara, as in Teorikunskap's check (SWR-APP-161): right or wrong, the
// explanation, its source (S10), Fråga coachen (S17) and Rapportera fel (S20). Nästa fråga stands where the
// button is.
const feedbackSheet = right => `<div class="prfeed ${right ? 'ok' : 'bad'}">
    <div class="fhead">${right ? badge : crossMark}<span>${right ? 'Rätt' : 'Inte riktigt'}</span></div>
    <p>${Q.explain}</p>
    <div class="srcline">${icon('scale', 14, PC.ink, 2)}<span>${Q.source[0]} <b style="color:${PC.ink}">${Q.source[1]}</b></span></div>
    <div class="factions"><span class="coachbtn" style="background:#ffffff;color:${PC.ink}">${icon('message-circle-question-mark', 18, PC.ink, 2)}Fråga coachen</span>
      <span class="reportlink">${icon('flag', 16, 'var(--muted)', 2)}Rapportera fel</span></div></div>`;
// A screen of the session: the close button, which ends the session, after it in small type the title of the
// session with its tally under it from the first answer, so that the question keeps the room (D-176), the
// tools, the question, and the button. The tools are round: with a second language (D-117) the button that
// names the other language, AR while the question shows in Swedish and SV while it shows in Arabic, and then
// Spara and Lyssna, which keep their places at the right edge without it. With the feedback the page scrolls,
// so that the answers stand over it, and the bar gets its line.
const sessionScreen = ({ state, tally, button, title = Q.area, q = Q, tag = false, off = false, saved = false, feedback = '', sheet = '', tap = '', tapOption = -1, other = 'AR' }) => `<div class="phone">
    <div class="layer"><div class="part qpart"${feedback ? ' data-feed="1"' : ''}>${questionBody(state, tapOption, { q, tag })}</div></div>
    ${feedback ? '<div class="bar"></div>' : '<div class="footfade low"></div>'}${feedback}
    <div class="round${tap === 'close' ? ' tap' : ''}">${icon('x', 24, 'var(--text)')}</div>
    <div class="stitle"><b>${title}</b>${tally ? `<i style="color:${PC.ink}">${tally[0]} av ${tally[1]} rätt</i>` : ''}</div>
    <div class="qtools">${other ? `<span class="qround qlang"><b>${other}</b></span>` : ''}<span class="qround">${icon(saved ? 'bookmark-check' : 'bookmark', 20, saved ? PC.ink : 'var(--text)', 2)}</span>
      <span class="qround">${icon('volume-2', 20, 'var(--text)')}</span></div>
    <div class="gb"></div>${footOf(button, { off, tap: tap === 'button' })}${sheet}${statusBar}</div>`;

// ---------------------------------------------------------------- S44 the end of a session (proposed)

// The close button ends the session with a short summary, rather than going straight back: the answers in
// the order they came, right in green and wrong in red; the area's share before and after, as Öva härnäst
// and Home see it from now on; and where the session's mistakes and minutes went.
const gainBar = (from, to, track = '#efe9df', h = 10) => { const m = meaningOf(to); return `<div class="pbar" style="height:${h}px;background:${track}">
    <i style="width:${n(to * 100)}%;background:${fillOf(m)}"></i><i style="width:${n(from * 100)}%;background:${mixHex(m.mark, '#ffffff', 0.5)}"></i>
    <s style="left:calc(${n(PASS * 100)}% - 1px);top:${-h / 2 - 1}px;height:${2 * h + 2}px"></s></div>`; };
const gainCard = (area, from, to) => `<div class="hcard white prchart">${cardHead(AREA[area].name, true)}
    <div class="sline gain"><span class="sn">${percent(from)} <i>till</i> <b style="color:${meaningOf(to).ink}">${percent(to)}</b> rätt</span><b class="up" style="color:${FLAG.good.ink}">+${Math.round((to - from) * 100)}</b></div>
    <div class="smeter">${gainBar(from, to)}</div></div>`;
const endScreen = ({ title, sub, figure, strip, line, middle = '', rows, tap = true }) => `<div class="phone">
    <div class="layer"><div class="part prpage">${heading(title, sub)}
      <div class="hcard prhero"><div class="prtop"><div class="say"><div class="hl" style="color:${PC.ink}">Dina svar</div><div class="t">${figure}</div></div><div class="prart">${practiceIcon2(56)}</div></div>
        <div class="hmeter"><div class="strip">${strip.map(right => `<i style="background:${fillOf(right ? FLAG.good : FLAG.wrong)}"></i>`).join('')}</div></div>
        <div class="hline">${line}</div></div>${middle}${rows}</div></div>
    <div class="footfade over"></div>
    <div class="round">${icon('x', 24, 'var(--text)')}</div><div class="crumb">${partPill(PC)}</div>
    <div class="gb"></div>${footOf('Klar', { tap, quiet: 'Öva vidare' })}${statusBar}</div>`;
const planRow = minutes => moreRow(planIcon(ELIN.share), 'Din plan', quiet(`Idag ${minutes} av 30 minuter`));
const END_VIEW = () => endScreen({ title: 'Passet är klart', sub: '12 frågor i Trafikregler på 9 minuter.', figure: '9 av 12 rätt',
  strip: [1, 1, 0, 1, 1, 1, 0, 1, 1, 0, 1, 1], line: 'De tre felen ligger nu i Mina fel.', middle: gainCard('rules', 0.64, 0.67),
  rows: prRows('', [moreRow(mistakesArt(), 'Mina fel', flagged('wrong', '17 frågor, 3 nya')), planRow(24)]) });
const MISTAKES_DONE = () => endScreen({ title: 'Inga fel kvar', sub: 'Bra jobbat! Du har svarat rätt på alla dina fel.', figure: '14 av 17 rätt',
  strip: [1, 1, 0, 1, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 1, 1], line: 'Frågorna du svarade fel på kom tillbaka tills du kunde dem.',
  rows: prRows('', [moreRow(mistakesArt(44, true), 'Mina fel', quiet('Inga fel att öva på just nu'), false), planRow(31)]), tap: false });

// ---------------------------------------------------------------- the sheets and pages under a question

// S09: the picture in full screen, on black, zoomed to 200 %, with the hint and the zoom's buttons (SWR-APP-004).
const imageScreen = () => `<div class="phone dark">
    <div class="imgfull">${prScene(393, 420, [88, 0, 176, 188])}</div>
    <div class="round dark">${icon('x', 24, '#ffffff')}</div>
    <div class="zhint">Nyp för att zooma, eller använd knapparna. Tryck på en punkt för att flytta den till mitten.</div>
    <div class="zbar"><span>${icon('minus', 22, '#ffffff', 2.2)}</span><b>200&nbsp;%</b><span>${icon('plus', 22, '#ffffff', 2.2)}</span></div>
    <div class="gb light"></div>${statusBar}</div>`;
// S10: the wording of the provision as a sheet over the answer, so that the learner keeps their place.
const PROVISION_SHEET = `<div class="dim"></div><div class="bsheet">
    <div class="grab"></div><div class="bart">${iconTile('scale')}</div><h3>3 kap. 18&nbsp;§</h3><div class="lawno">Trafikförordningen, SFS 1998:1276</div>
    <div class="law" style="border-color:${PC.line}">När två fordons kurser skär varandra har förare väjningsplikt mot det fordon som närmar sig från höger utom i de fall som avses i 21-23 §§.</div>
    <div class="lawnote">Hämtad den 10 december 2026 från riksdagen.se.</div>
    <div class="btn2">Tillbaka till frågan</div><div class="quiet2">${icon('copy', 18, 'var(--accent)', 2.2)}<span>Kopiera texten</span></div><div class="pad2"></div></div>`;
// S20: the report of an error as a sheet over the answer, with the five kinds of D-118 and a comment.
const REPORT_KINDS = ['Rätt svar är fel', 'Förklaringen är fel eller oklar', 'Översättningen är fel', 'Bilden är fel eller oklar', 'Något annat'];
const REPORT_SHEET = `<div class="dim"></div><div class="bsheet">
    <div class="grab"></div><div class="bart">${iconTile('flag')}</div><h3>Rapportera ett fel</h3><p>Vad är fel i frågan?</p>
    <div class="rchoices">${REPORT_KINDS.map((text, i) => i === 1
      ? `<div class="rch on" style="border-color:${PC.line};background:${PC.tint}"><span class="pradio on" style="border-color:${PC.ink}"></span><span>${text}</span></div>`
      : `<div class="rch"><span class="pradio"></span><span>${text}</span></div>`).join('')}</div>
    <div class="rfield">Kommentar (valfri)</div><div class="rcount">0 av 500 tecken</div>
    <div class="btn2">Skicka</div><div class="quiet2">Avbryt</div><div class="pad2"></div></div>`;
// S17: the coach, about this question. The coach's face is the tour's, and every answer says that AI made it
// (SYS-035). The learner asks in Övning's turquoise, and the coach answers on white with its source.
// The coach's avatar, exactly as the welcome tour and the app draw it (coachAvatar in tour-common.js and
// apps/learner/src/welcome/art.ts, D-133).
const coachFace = (size, id) => `<svg width="${size}" height="${size}" viewBox="0 0 64 64" style="flex:none;display:block" aria-hidden="true">
  <defs><clipPath id="${id}c"><circle cx="32" cy="32" r="32"/></clipPath>
    <linearGradient id="${id}bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e2edf8"/><stop offset="1" stop-color="#b3cfec"/></linearGradient>
    <linearGradient id="${id}sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eebf9b"/><stop offset="1" stop-color="#dca27e"/></linearGradient></defs>
  <g clip-path="url(#${id}c)">
    <rect width="64" height="64" fill="url(#${id}bg)"/>
    <path d="M2 68 C3 55 15 49 32 49 C49 49 61 55 62 68 Z" fill="#29588e"/>
    <path d="M47.5 51.2 C55 54 60.6 59.4 62 68 H50 C50.6 62 49.8 56 47.5 51.2 Z" fill="#234d7d"/>
    <path d="M27 39 h10 v10.6 c-3 2.6 -7 2.6 -10 0 z" fill="#c98e6b"/>
    <path d="M25 48.6 L32 55.6 L29.4 47.2 Z M39 48.6 L32 55.6 L34.6 47.2 Z" fill="#f4f7fb"/>
    <rect x="38" y="54.2" width="8.4" height="5.6" rx="1.3" fill="#ffffff"/><rect x="39.2" y="55.5" width="2.4" height="3" rx=".6" fill="#7faeeb"/>
    <path d="M42.7 56.1 h2.4 M42.7 57.9 h1.6" stroke="#c9d6e6" stroke-width=".9" stroke-linecap="round"/>
    <ellipse cx="19.4" cy="29.6" rx="2.6" ry="3.6" fill="#d89b77"/><ellipse cx="44.6" cy="29.6" rx="2.6" ry="3.6" fill="#d89b77"/>
    <ellipse cx="32" cy="28.4" rx="12.8" ry="14.4" fill="url(#${id}sk)"/>
    <path d="M19.3 28 C17.8 16.6 24 10 32.6 10 C41.4 10 46.8 16.4 45 27.6 L43.9 27 C43.4 23.2 42.2 20.2 39.8 18.6 C34.6 18.8 26.8 20 21.4 25 C20.4 25.9 19.8 26.9 19.3 28 Z" fill="#3a2a24"/>
    <path d="M25.6 14.6 C28.6 12.4 33.4 12 37.2 13.2" fill="none" stroke="#5c4338" stroke-width="1.4" stroke-linecap="round"/>
    <path d="M24.6 24.1 Q26.9 22.9 29.2 23.7 M34.8 23.7 Q37.1 22.9 39.4 24.1" fill="none" stroke="#3a2a24" stroke-width="1.3" stroke-linecap="round"/>
    <ellipse cx="27" cy="28" rx="1.35" ry="1.6" fill="#1e2a3b"/><ellipse cx="37" cy="28" rx="1.35" ry="1.6" fill="#1e2a3b"/>
    <circle cx="27.5" cy="27.4" r=".45" fill="#ffffff"/><circle cx="37.5" cy="27.4" r=".45" fill="#ffffff"/>
    <g fill="none" stroke="#2b3a4f" stroke-width="1.1"><rect x="23.1" y="25.1" width="7.8" height="5.9" rx="2.6"/><rect x="33.1" y="25.1" width="7.8" height="5.9" rx="2.6"/><path d="M30.9 27.4 Q32 26.7 33.1 27.4"/></g>
    <path d="M30.5 32.3 Q32 33.5 33.5 32.3" fill="none" stroke="#bf7f5e" stroke-width="1.2" stroke-linecap="round" opacity=".8"/>
    <circle cx="24.8" cy="33.4" r="2.4" fill="#e2765f" opacity=".16"/><circle cx="39.2" cy="33.4" r="2.4" fill="#e2765f" opacity=".16"/>
    <path d="M28.4 35.6 Q32 38.7 35.6 35.6" fill="none" stroke="#7a3f2c" stroke-width="1.4" stroke-linecap="round"/>
  </g>
  <circle cx="32" cy="32" r="31.2" fill="none" stroke="#ffffff" stroke-width="1.6"/></svg>`;
// S17: the coach, bound to the question that it opens from. It sees only that question, its explanations and
// the wording of its provisions (SWR-AI-001, SWR-AI-002), and it declines any other topic (SWR-AI-005).
const COACH_TALK = {
  theory: {
    ask: 'Gäller högerregeln också när jag kör ut från en parkering?',
    answer: 'Nej. När du kör ut från en parkering har du väjningsplikt mot alla fordon vars kurs skär din, oavsett vilket håll de kommer från.',
    source: '3 kap. 21 §', left: 3,
  },
  other: {
    ask: 'Kan du hjälpa mig med matteläxan?',
    answer: 'Jag kan bara hjälpa dig med teorin för körkortet. Fråga gärna om högerregeln eller om något annat i frågan.',
    left: 2,
  },
};
const coachScreen = (talk = COACH_TALK.theory) => `<div class="phone">
    <div class="layer"><div class="part prpage">${heading('Fråga coachen', 'Coachen svarar bara om frågan och teorin för körkortet.')}
      <div class="hcard white qctx"><div class="hl" style="color:${PC.ink}">Frågan</div><div class="qc">${Q.text}</div>
        <div class="qa">${badge}<span><b>Rätt svar:</b> ${Q.options[Q.right]}</span></div></div>
      <div class="me" style="background:${PC.pill}">${talk.ask}</div>
      <div class="coachrow">${coachFace(36, 'cf')}<div class="cbub"><div class="ai">Svar skapat av AI</div>
        <p>${talk.answer}</p>
        ${talk.source ? `<div class="srcline">${icon('scale', 14, PC.ink, 2)}<span>Trafikförordningen <b style="color:${PC.ink}">${talk.source}</b></span></div>` : ''}</div></div>
    </div></div>
    <div class="round">${icon('arrow-left', 24, 'var(--text)')}</div><div class="crumb">${partPill(PC)}</div>
    <div class="cinput"><div class="cleft">${talk.left} frågor kvar i dag</div><div class="field2"><span>Vad undrar du om frågan?</span><span class="send">${icon('arrow-up', 20, '#ffffff', 2.4)}</span></div></div>
    <div class="gb"></div>${statusBar}</div>`;

// Home, where Elin taps Övning's door.
const homeTap = () => NEXT_VIEW.elin().replace(/<div class="crow">(?=(?:(?!<div class="crow">)[\s\S])*?<div class="name">Övning<\/div>)/, '<div class="crow tap" data-tx=".82">');

const PRACTICE_VIEW = {
  // S43 in its states.
  noah: () => practiceScreen(`${NOAH_HERO}${areasByOrder(PR_COUNT)}${moreWays()}`),
  elin: () => practiceScreen(ELIN_PAGE),
  elinEnd: () => practiceScreen(ELIN_PAGE, { to: 'end' }),
  amina: () => practiceScreen(`${READY_HERO}${areasByShare(AMINA_SHARES)}${moreWays({ saved: 11 })}`, { button: 'Gör ett prov' }),
  free: () => practiceScreen(`${NOAH_HERO}${SIGN_IN_ROW}${areasByOrder(FREE_COUNT)}${moreWays()}`),
  // The flow, from Home's door.
  home: homeTap,
  start: () => practiceScreen(ELIN_PAGE, { tap: true }),
  question: () => sessionScreen({ state: 'open', tally: [7, 9], button: 'Svara', off: true, tapOption: Q.chosen }),
  chosen: () => sessionScreen({ state: 'chosen', tally: [7, 9], button: 'Svara', tap: 'button' }),
  wrong: () => sessionScreen({ state: 'wrong', tally: [7, 10], button: 'Nästa fråga', feedback: feedbackSheet(false), tap: 'button' }),
  right: () => sessionScreen({ state: 'right', tally: [8, 11], button: 'Nästa fråga', feedback: feedbackSheet(true), saved: true, tap: 'close' }),
  end: END_VIEW,
  image: imageScreen,
  provision: () => sessionScreen({ state: 'wrong', tally: [7, 10], button: 'Nästa fråga', feedback: feedbackSheet(false), sheet: PROVISION_SHEET }),
  coach: () => coachScreen(COACH_TALK.theory),
  coachOther: () => coachScreen(COACH_TALK.other),
  report: () => sessionScreen({ state: 'wrong', tally: [7, 10], button: 'Nästa fråga', feedback: feedbackSheet(false), sheet: REPORT_SHEET }),
  // A new session of mixed questions: the area's tag over the question, and the drawing in its picture's place.
  mixed: () => sessionScreen({ state: 'open', title: 'Blandade frågor', q: Q2, tag: true, button: 'Svara', off: true }),
  mistakesDone: MISTAKES_DONE,
};

// After the sheet is drawn: each page with the feedback scrolls so that its answers stand 14 dp over the
// feedback, and a ring marks each place that the learner taps to reach the next phone of the flow.
// A line of the question never stands cut under the bar (84 dp): the page then scrolls on until the picture
// meets the bar.
const fitFeedback = () => document.querySelectorAll('.part[data-feed]').forEach(part => {
  const feed = part.closest('.phone').querySelector('.prfeed'), answers = part.querySelector('.popts');
  const text = part.querySelector('.qtext'), picture = part.querySelector('.qpic2');
  let top = feed.offsetTop - 14 - (answers.offsetTop + answers.offsetHeight);
  if (top + text.offsetTop + text.offsetHeight > 84) top = Math.min(top, 84 + 10 - picture.offsetTop);
  part.style.top = `${top}px`;
});
const placeTouches = () => document.querySelectorAll('.frame').forEach(frame => {
  frame.querySelectorAll('.touch').forEach(ring => ring.remove());
  const box = frame.getBoundingClientRect();
  frame.querySelectorAll('.tap').forEach(el => {
    const r = el.getBoundingClientRect(), tx = +(el.dataset.tx || 0.5);
    frame.insertAdjacentHTML('beforeend', `<div class="touch" style="left:${n(r.left - box.left + r.width * tx)}px;top:${n(r.top - box.top + r.height / 2)}px"></div>`);
  });
});
