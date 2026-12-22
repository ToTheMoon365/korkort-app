// Home's next step, the minutes of today and the first result, for WP-136 (#302): a proposal for the PO.
// Home's Börja starts the same step as Din plan's (D-167): the step of now of today's session, with the
// reason that the plan gives it (SWR-APP-169, SWR-APP-170). The minutes studied today stand against the
// daily goal on Din plan's card, which is the plan's own door, so that the foot keeps only the next step
// and Börja (SWR-APP-050, SWR-APP-173). The test day shows what to bring with the warm-up (SWR-APP-181),
// and after the 20th answer Här står du shows the first result once, in a sheet (SWR-APP-182).

const ID_CARD = (size, colour) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${colour}"
  stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 10h2"/><path d="M16 14h2"/>
  <path d="M6.17 15a3 3 0 0 1 5.66 0"/><circle cx="9" cy="11" r="2"/><rect x="2" y="5" width="20" height="14" rx="2"/></svg>`;

// The line of Din plan's card: today's minutes against the goal on a thin track in the plan's green, or
// Klart för idag once the goal is reached, or the test day, which has no goal (D-165).
const todayLine = (g, today) => {
  if (today.testDay) return `<div class="tline"><span>Provet idag</span></div>`;
  const done = today.minutes >= today.goal;
  const share = Math.min(1, today.minutes / today.goal);
  return `<div class="tline"><span${done ? ` style="color:${FLAG.good.ink};font-weight:600"` : ''}>${done
    ? `Klart för idag · ${today.minutes} min` : `Idag ${today.minutes} av ${today.goal} min`}</span>
    <i class="ttrack"><i style="width:${Math.round(share * 100)}%;background:${done ? FLAG.good.mark : g.ink}"></i></i></div>`;
};
const rowsCardToday = (L, g, today) => rowsCardC(L, g).replace(`<div class="bline">${L.doors.plan}</div>`, todayLine(g, today));

// The foot: the next step over Börja, as WP-060 built it, with what to bring on the test day, and in the
// alternative the minutes of today under Börja.
const footNext = (L, g, { label = 'Nästa steg', bring = '', under = '' } = {}) => `<div class="fsheet">
    <div class="nhead"><span class="nlabel" style="color:${g.ink}">${label}</span><span class="nmeta">${L.next.meta}</span></div>
    <div class="nt">${L.next.title}</div><div class="nwhy">${L.next.why}</div>
    ${bring ? `<div class="bring">${ID_CARD(20, 'var(--ink)')}<span>${bring}</span></div>` : ''}
    <div class="btn"><span>Börja</span></div>${under ? `<div class="under">${under}</div>` : ''}</div>`;

const screenNext = (L, today, foot = {}, over = '') => {
  const g = greenAt(L.share);
  return `<div class="phone"><div class="layer">${headB(L)}
    <div class="home" style="top:${DOORS_B}px">${today ? rowsCardToday(L, g, today) : rowsCardC(L, g)}</div></div>
    ${footNext(L, g, foot)}${over}<div class="gb"></div>${statusBar}</div>`;
};

// Elin a week in: her step of now is a moment of her weakest area, as Din plan has it.
const ELIN_NEXT = { ...ELIN_C, next: { title: 'Väjningsplikt och högerregeln', meta: 'Kontroll och 10 frågor · 7 min',
  why: `${AREA.rules.name} är ditt svagaste område.` } };
const ELIN_MORE = { ...ELIN_C, next: { title: 'Cirkulationsplatser', meta: 'Kontroll och 10 frågor · 7 min',
  why: 'Om du vill göra mer idag.' } };
const AMINA_TESTDAY = { ...AMINA_C, sub: 'Provet idag', next: { title: 'Uppvärmning', meta: '10 frågor · 5 min',
  why: 'Lycka till idag. Bara frågor du kan.' } };

// Noah after his 20th answer: Här står du, once, over Home.
const NOAH_FIRST = { ...NOAH_C, share: 2 / MOMENT_COUNT,
  score: { ring: 31 / 65, mark: 52 / 65, value: 31, of: 'av 65', small: 'Trolig poäng 26–36 · gräns 52' },
  next: { title: PLAN[1].name, meta: 'Lektion, kontroll och 10 frågor · 13 min', why: 'Nästa moment i planen.' } };
const FIRST_AREAS = [[AREA.rules.name, 48], [AREA.safety.name, 55], [AREA.vehicle.name, 40], [AREA.environment.name, 70],
  [AREA.personal.name, 62]];
const PASS_SHARE = 52 / 65;
const firstSheet = () => `<div class="dim"></div><div class="bsheet first1">
    <h3>Här står du</h3>
    <p>Efter dina första 20 frågor. Bilden blir skarpare för varje fråga du svarar på.</p>
    <div class="fscore"><b>31</b><span>av 65</span></div>
    <div class="frange"><i class="fband" style="left:${26 / 65 * 100}%;width:${10 / 65 * 100}%"></i><i class="fdot" style="left:${31 / 65 * 100}%"></i>
      <i class="fmark" style="left:${PASS_SHARE * 100}%"></i></div>
    <div class="flegend"><span>Trolig poäng 26–36</span><span>Gräns 52</span></div>
    <div class="fhead">Rätt svar i varje område</div>
    <div class="fareas">${FIRST_AREAS.map(([name, pct]) => {
      const f = pct / 100 >= PASS_SHARE ? FLAG.good : FLAG.gap;
      return `<div class="farea"><div class="fname"><span>${name}</span><b>${pct} %</b></div>
        <i class="fbar"><i style="width:${pct}%;background:${f.mark}"></i><i class="fpass" style="left:${PASS_SHARE * 100}%"></i></i></div>`;
    }).join('')}</div>
    <div class="facts"><div><span>Regler du svarar ojämnt på</span><b>2</b></div><div><span>Ditt mål</span><b>15 min om dagen</b></div></div>
    <div class="btn2">Fortsätt</div><div class="pad2"></div></div>`;

const NEXT_VIEW = {
  elin: () => screenNext(ELIN_NEXT, { minutes: 7, goal: 30 }),
  elinDone: () => screenNext(ELIN_MORE, { minutes: 34, goal: 30 }, { label: 'Mer idag?' }),
  amina: () => screenNext(AMINA_TESTDAY, { testDay: true }, { bring: 'Ta med giltig legitimation till provet.' }),
  noah: () => screenNext(NOAH_FIRST, { minutes: 16, goal: 15 }, {}, firstSheet()),
  elinUnder: () => screenNext(ELIN_NEXT, null, { under: 'Idag 7 av 30 min' }),
};
