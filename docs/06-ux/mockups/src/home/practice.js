// Draws S43 Övning, a proposal for WP-137 (#304) after the flow that the PO approved on 2026-12-22: Övning's
// own page, which replaces the plain choice of S06. The page answers three questions in the order a learner
// asks them: what do I practise now, where do I stand in each test area against the pass mark, and what else
// can I practise. Övning is turquoise, the colour the PO gave its door on 2026-12-21, and the page follows
// Teorikunskap and Din plan: the tag next to the back button, a title of one line, a card on top in the
// part's colour, white cards, and Börja öva in the app's blue. Loads after home.js, book.js, icons2.js,
// doors2.js and plan.js, and uses their pieces. Sizes are dp on an iPhone 15 (393 × 852), and the texts are
// the design's Swedish texts. The numbers are made up, for a bank of 2 140 questions.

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

// ---------------------------------------------------------------- the pieces

// The card on top, in Övning's turquoise: what Börja öva starts, and why, with the drawing of the part that
// it opens. The three states keep one shape, so that the card keeps its place as the learner goes on.
const prHero = ({ label, title, meta, art }) => `<div class="hcard prhero" style="background:${PC.tint}">
    <div class="say"><div class="hl" style="color:${PC.ink}">${label}</div><div class="t">${title}</div><div class="meta">${meta}</div></div>
    <div class="prart">${art}</div></div>`;
const NOAH_HERO = prHero({ label: 'Börja här', title: 'Blandade frågor',
  meta: 'Efter 20 svar ser du var du är stark och var du behöver öva.', art: practiceIcon2(72) });
const weakestHero = shares => { const [area, share] = weakestFirst(shares)[0]; return prHero({ label: 'Öva härnäst', title: AREA[area].name,
  meta: `Ditt svagaste område: <b style="color:${meaningOf(share).ink}">${percent(share)} rätt</b>, gränsen är ${percent(PASS)}.`, art: practiceIcon2(72) }); };
const READY_HERO = prHero({ label: 'Öva härnäst', title: 'Redo för ett helt prov?',
  meta: `Alla områden är <b style="color:${FLAG.good.ink}">över gränsen</b>. 70&nbsp;frågor på 50&nbsp;minuter.`, art: examIcon2(72) });

// The bar of a test area against the pass mark, as PassBar draws it in the app: the share filled in its
// colour of meaning, the tick at the pass mark, and the share beside it in the same colour.
const passMeter = share => `<span class="ptrack"><span class="pfill" style="width:${n(share * 100)}%;background:${meaningOf(share).mark}"></span>
    <span class="ptick" style="left:calc(${n(PASS * 100)}% - 1px)"></span></span><b class="pval" style="color:${meaningOf(share).ink}">${percent(share)}</b>`;
// A row of a card: its name, under it the bar or a line, and the chevron. A tap starts its session. A row
// without questions shows why in grey, has no chevron and cannot be chosen.
const prRow = (name, under, open = true) => `<div class="arow${open ? '' : ' off'}"><div class="atxt"><div class="name">${name}</div>
    <div class="ameter">${under}</div></div>${open ? chevron('var(--muted)') : ''}</div>`;
const quiet = text => `<span class="acount">${text}</span>`;
const flagged = (kind, text) => `<span class="aflag" style="color:${FLAG[kind].ink}"><i style="background:${FLAG[kind].mark}"></i>${text}</span>`;
const prCard = rows => `<div class="rowscard prcard">${rows.join('<div class="hair prhair"></div>')}</div>`;

// Dina områden: after the first picture, each area on its bar, the weakest first; before it, the areas in the
// package's order with their questions.
const PASS_LINE = `<div class="passline">Strecket visar gränsen för godkänt: ${percent(PASS)} rätt.</div>`;
const areasByShare = shares => `<div class="sec2">Dina områden</div>${PASS_LINE}
    ${prCard(weakestFirst(shares).map(([area, share]) => prRow(AREA[area].name, passMeter(share))))}`;
const areasByOrder = counts => `<div class="sec2">Dina områden</div>
    ${prCard(PR_ORDER.map(area => prRow(AREA[area].name, quiet(`${counts[area]} frågor`))))}`;
// Fler sätt att öva: the mistakes in red (D-173), the saved questions and mixed questions from every area.
const moreWays = ({ mistakes = 0, saved = 0 } = {}) => `<div class="sec2">Fler sätt att öva</div>${prCard([
  prRow('Mina fel', mistakes ? flagged('wrong', `${mistakes} frågor`) : quiet('Inga fel att öva på just nu'), mistakes > 0),
  prRow('Sparade frågor', quiet(saved ? `${saved} frågor` : 'Inga sparade frågor än'), saved > 0),
  prRow('Blandade frågor', quiet(`${BANK} frågor från alla områden`))])}`;
// Without an account, the free questions, and the way to the sign-in with a lock, as in Teorikunskap.
const SIGN_IN_ROW = `<div class="prow signin"><span class="lockround" style="background:${PC.pill}">${icon('lock', 18, PC.ink, 2.2)}</span>
    <div class="txt"><div class="name">Logga in för alla ${BANK} frågor</div><div class="line">50 frågor är fria att öva på</div></div>${chevron('var(--muted)')}</div>`;

const PR_TITLE = heading('Öva inför provet', `${BANK} frågor i fem områden. Appen väljer nästa fråga efter dina svar.`);

// ---------------------------------------------------------------- the screen

// The back button and the tag of Övning, the page, and the page's button at the foot. `to` scrolls the page
// to its end, under the bar of the back button.
const practiceScreen = (body, { button = 'Börja öva', to = '' } = {}) => `<div class="phone">
    <div class="layer"><div class="part prpage"${to ? ` data-to="${to}" data-gap="12"` : ''}>${PR_TITLE}${body}</div></div>
    ${to ? '<div class="bar"></div>' : ''}<div class="footfade"></div>
    <div class="round">${icon('arrow-left', 24, 'var(--text)')}</div><div class="crumb">${partPill(PC)}</div>
    <div class="gb"></div>${footer({ labels: [[button, 1]] })}${statusBar}</div>`;

const PRACTICE_VIEW = {
  noah: () => practiceScreen(`${NOAH_HERO}${areasByOrder(PR_COUNT)}${moreWays()}`),
  elin: () => practiceScreen(`${weakestHero(ELIN_SHARES)}${areasByShare(ELIN_SHARES)}${moreWays({ mistakes: 14, saved: 6 })}`),
  elinEnd: () => practiceScreen(`${weakestHero(ELIN_SHARES)}${areasByShare(ELIN_SHARES)}${moreWays({ mistakes: 14, saved: 6 })}`, { to: 'end' }),
  amina: () => practiceScreen(`${READY_HERO}${areasByShare(AMINA_SHARES)}${moreWays({ saved: 11 })}`, { button: 'Gör ett prov' }),
  free: () => practiceScreen(`${NOAH_HERO}${SIGN_IN_ROW}${areasByOrder(FREE_COUNT)}${moreWays()}`),
};
