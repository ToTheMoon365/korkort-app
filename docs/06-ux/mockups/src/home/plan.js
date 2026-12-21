// S32 Din plan, designed again for the plan and its follower (D-165), a proposal for WP-125 (#278), as the PO
// asked on 2026-12-21. The page answers four questions in the order a learner asks them: does my plan hold,
// what do I do today, what did I do this week, and how far is the way to the test. Sizes are dp on an iPhone
// 15 (393 × 852), and the texts are the design's Swedish texts. Loads after home.js, book.js, icons2.js,
// heads.js and doors2.js, and uses their pieces: the part's page, the tag, the colours of the parts, their
// drawings, the car and the road of Home's Din plan.

// The plan's statuses (SWR-APP-193). Före and I fas take the plan's green. Efter and Hinner inte take the
// app's amber for a notice, never red, because the follower states facts and never presses (D-165). Paus is
// grey, as a moment not done is.
const PLAN_STATUS = {
  ahead: { name: 'Före' },
  onTrack: { name: 'I fas' },
  behind: { name: 'Efter', bg: '#fbf1e2', ink: '#8a4b0f' },
  out: { name: 'Hinner inte', bg: '#fbf1e2', ink: '#8a4b0f' },
  paused: { name: 'Paus', bg: '#eeebe5', ink: '#3d4757' },
};
// The five phases (SWR-APP-191), in the order a learner meets them, each with what the learner does in it.
const PHASES = [
  ['Kom igång', 'De första passen visar var du står.'],
  ['Momenten', 'Ett moment i taget, ditt svagaste område först.'],
  ['Provträning', 'Hela prov, och felen från dem.'],
  ['Håll formen', 'Du är kortklar. Håll kunskapen varm.'],
  ['Provdagen', 'Lycka till. Bara frågor du kan.'],
];
// The parts in which the learner studies (SWR-APP-197), in the order of Home's doors. Each keeps its colour
// in Din vecka, a little deeper than its line so that a bar stands out on the white card.
const WEEK_PARTS = [['book', THEORY], ['signs', PART.signs], ['practice', PART.practice], ['exam', PART.exam], ['sim', PART.sim]];
const barColour = c => mixHex(c.line, c.ink, 0.28);
const minutes = m => m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`;
const sumOf = parts => Object.values(parts).reduce((s, v) => s + v, 0);

// ---------------------------------------------------------------- the top: the forecast and the status

// The status under the title: its name in a tag and one sentence of facts beside it (SWR-APP-194). The title
// already gives the forecast, so the sentence gives the room to the test and the minutes a day that it needs.
// Hinner inte has its own action, Flytta provet; every other status has Börja at the foot.
const statusRow = (P, g) => {
  if (!P.status) return P.line ? `<div class="psub">${P.line}</div>` : '';
  const s = PLAN_STATUS[P.status.kind];
  return `<div class="pstatus"><span class="spill" style="background:${s.bg ?? g.pill};color:${s.ink ?? g.ink}">${s.name}</span>
    <div class="stext">${P.status.text.replace('\n', '<br>')}</div></div>${P.status.act ? `<div class="actbtn">${P.status.act}</div>` : ''}`;
};

// The phase on the plan's green: which of the five, what the learner does in it, and the way through the five,
// done in the plan's green and the phase of now in its ink.
const phaseCard = (P, g) => {
  const [name, what] = PHASES[P.phase];
  return `<div class="phase" style="background:${mixHex(g.tint, g.pill, 0.45)}">
    <div class="phead"><span class="pname">${name}</span><span class="count" style="color:${g.ink}">Fas ${P.phase + 1} av 5</span></div>
    <div class="pwhat">${what}</div>
    <div class="ptrack">${PHASES.map((_, i) => `<i style="background:${i < P.phase ? g.line : i === P.phase ? g.ink : '#ffffff'}"></i>`).join('')}</div></div>`;
};

// A suggestion of the follower, such as booking the test (SWR-APP-196): a white card with the plan's calendar.
const calendarArt = (g, size = 44) => tile2(g, (shadow, id) => `<defs>
    <linearGradient id="${id}k" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${lighter(g.line, 0.15)}"/><stop offset="1" stop-color="${g.line}"/></linearGradient></defs>
    <ellipse cx="24.5" cy="41.6" rx="13.5" ry="2.1" fill="${shadow}"/>
    <rect x="10.4" y="12" width="27.2" height="27.6" rx="4.4" fill="#1e2a3b" opacity=".09" transform="translate(.7 1.2)"/>
    <rect x="10.4" y="12" width="27.2" height="27.6" rx="4.4" fill="#ffffff" stroke="${lighter(g.line, 0.2)}" stroke-width=".8"/>
    <path d="M10.4 16.4C10.4 14 12.4 12 14.8 12H33.2C35.6 12 37.6 14 37.6 16.4V19.6H10.4Z" fill="url(#${id}k)"/>
    <rect x="16" y="8.6" width="2.6" height="7" rx="1.3" fill="${g.ink}"/><rect x="29.4" y="8.6" width="2.6" height="7" rx="1.3" fill="${g.ink}"/>
    ${[0, 1, 2].map(r => [0, 1, 2, 3].map(c => `<rect x="${n(14.2 + c * 5.2)}" y="${n(23 + r * 5)}" width="3.4" height="3" rx=".8" fill="${r === 2 && c === 2 ? g.ink : lighter(g.line, 0.5)}"/>`).join('')).join('')}`, size, true);
const suggestCard = (s, g) => `<div class="hcard white suggest"><div class="sart">${calendarArt(g)}</div>
    <div class="stxt"><b>${s.title}</b><p>${s.text}</p><span class="sbtn">${s.button}</span></div></div>`;

// ---------------------------------------------------------------- today's session

// Each step shows the drawing of the part where it is done: a moment and its check in Teorikunskap, the
// practice of mistakes in Övning, an exam in Prov.
const STEP_ART = { book: s => bookIcon2(s, true, THEORY), practice: s => practiceIcon2(s, true), exam: s => examIcon2(s, true),
  signs: s => signsIcon2(s, true), sim: s => simIcon2(s, true) };
// A step: done ones in the plan's green with Klart and no tick, the step of now on the plan's tint with Nu,
// which Börja starts, and the rest with their minutes.
const stepRow = (st, g) => `<div class="sstep${st.state ? ` ${st.state === 'done' ? 'fin' : st.state}` : ''}"${st.state === 'now' ? ` style="background:${g.tint}"` : ''}>
    <div class="art">${STEP_ART[st.part](40)}</div>
    <div class="txt"><div class="nm">${st.name}</div><div class="kd">${st.what}</div></div>
    ${st.state === 'done' ? `<span class="klart" style="color:${g.ink}"><i style="background:${g.road}"></i>Klart</span>`
      : `<span class="smeta">${st.state === 'now' ? `<b style="color:${g.ink}">Nu</b>` : ''}<span class="mins">${st.mins} min</span></span>`}</div>`;
// Today's session (C41, SWR-APP-190): the study time of the day against the daily goal, as a number and as a
// line in the plan's green, and the steps. Once it is done, it says so, and names the next step for a learner
// who wants more, which the button at the foot starts.
const sessionCard = (P, g) => {
  const S = P.session, share = clamp(S.done / S.goal);
  return `<div class="hcard white session">
    <div class="dhead"><b>${S.finished ? 'Klart för idag' : 'Dagens pass'}</b><span>${S.calm ? `${S.steps.reduce((m, st) => m + st.mins, 0)} min` : `${S.done} av ${S.goal} min`}</span></div>
    ${S.calm ? '' : `<div class="sbar"><i style="width:${n(share * 100)}%;background:linear-gradient(90deg, ${ROAD_START}, ${g.road})"></i></div>`}
    <div class="steps2">${S.steps.map(st => stepRow(st, g)).join('')}</div>
    ${S.more ? `<div class="more"><span class="mlabel" style="color:${g.ink}">Mer idag?</span><span class="mtext"><b>${S.more.name}</b> · ${S.more.mins} min</span></div>` : ''}
    ${S.note ? `<div class="cnote">${S.note}</div>` : ''}</div>`;
};

// ---------------------------------------------------------------- Din vecka

// Din vecka (C39, SWR-APP-198, SWR-APP-199): seven bars, today last, each made of the parts where the learner
// studied, with a gap of 2 dp so that two colours never touch; the daily goal as a dashed line with its value
// at the left; each part in words under the bars; and the arrows that step a week back and forward.
const GUTTER = 48, CHART_W = 321;
const weekCard = (W, g) => {
  const total = W.days.reduce((s, [, parts]) => s + sumOf(parts), 0), H = total ? 112 : 56;
  const top = total ? Math.max(60, W.goal + 15, ...W.days.map(([, p]) => sumOf(p))) : 2 * W.goal, k = (H - 6) / top;
  const step = (CHART_W - GUTTER) / 7, x = i => GUTTER + step * (i + 0.5), goalY = H - W.goal * k;
  const bars = W.days.map(([, parts], i) => {
    const pieces = WEEK_PARTS.filter(([key]) => parts[key]).map(([key, c]) => `<i style="height:${n(Math.max(3, parts[key] * k - 2))}px;background:${barColour(c)}"></i>`);
    return `<div class="col${pieces.length ? '' : ' empty'}" style="left:${n(x(i) - 11)}px">${pieces.length ? pieces.join('') : '<i></i>'}</div>`;
  }).join('');
  const byPart = WEEK_PARTS.map(([key, c]) => [c, W.days.reduce((s, [, p]) => s + (p[key] || 0), 0)]).filter(([, m]) => m > 0);
  return `<div class="hcard white week">
    <div class="whead"><b>Din vecka</b><span class="tot">${minutes(total)}</span></div>
    <div class="wsub"><span>${W.range}</span><span class="warrows"><i class="${W.back ? '' : 'off'}">${icon('chevron-left', 22, 'var(--text)', 2.2)}</i><i class="off">${icon('chevron-right', 22, 'var(--text)', 2.2)}</i></span></div>
    <div class="chart" style="height:${H}px">
      <div class="base" style="left:${GUTTER}px"></div>
      ${W.goal ? `<div class="goal" style="left:${GUTTER - 4}px;top:${n(goalY)}px;border-color:${g.ink}"></div>
      <div class="glabel" style="top:${n(goalY - 15)}px;color:${g.ink}">Mål<br>${W.goal} min</div>` : ''}
      ${bars}</div>
    <div class="days">${W.days.map(([label], i) => `<span class="${i === 6 ? 'today' : ''}" style="left:${n(x(i))}px">${label}</span>`).join('')}</div>
    ${byPart.length ? `<div class="legend">${byPart.map(([c, m]) => `<div><i style="background:${barColour(c)}"></i>${c.name}<b>${minutes(m)}</b></div>`).join('')}</div>`
      : `<div class="wempty">${W.empty}</div>`}</div>`;
};

// ---------------------------------------------------------------- the road

// The road of the plan (SWR-APP-165), as Home's Din plan draws it: asphalt in a light black ahead of the car,
// green behind it with the white line along all of it, and the finish flag at the test. The moments understood
// lie behind, the car stands at the moment of now, the next moments follow with their test areas, and the
// flag ends the road at the test day.
const flagArt = id => `<svg class="rflag" width="26" height="34" viewBox="0 0 26 34" aria-hidden="true">
    <defs><pattern id="${id}" width="4.4" height="4.4" patternUnits="userSpaceOnUse" x="4" y="3"><rect width="4.4" height="4.4" fill="#ffffff"/>
      <rect width="2.2" height="2.2" fill="${FLAG_INK}"/><rect x="2.2" y="2.2" width="2.2" height="2.2" fill="${FLAG_INK}"/></pattern></defs>
    <ellipse cx="4" cy="31.4" rx="5" ry="1.6" fill="#1e2a3b" opacity=".18"/>
    <path d="M4 31V3" stroke="#ffffff" stroke-opacity=".85" stroke-width="4" stroke-linecap="round"/>
    <path d="M4 31V3" stroke="${FLAG_INK}" stroke-width="2" stroke-linecap="round"/>
    <path d="M4.8 3.6C8.8 1.6 12.8 5.2 18.6 3V14.6C12.8 16.8 8.8 13.2 4.8 15.2Z" fill="none" stroke="#ffffff" stroke-opacity=".85" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M4.8 3.6C8.8 1.6 12.8 5.2 18.6 3V14.6C12.8 16.8 8.8 13.2 4.8 15.2Z" fill="url(#${id})" stroke="${FLAG_INK}" stroke-width=".8" stroke-linejoin="round"/></svg>`;
let roadIds = 0;
const ROW = { done: 52, now: 104, next: 50, more: 36, flag: 58 };
const roadCard = (P, g) => {
  const R = P.road, id = `rf${roadIds++}`, start = R.done > 0;
  const height = 8 + (start ? ROW.done : 0) + ROW.now + R.ahead.length * ROW.next + (R.more ? ROW.more : 0) + ROW.flag + 8;
  const green = start ? 8 + ROW.done + ROW.now / 2 : 0, end = height - 8 - ROW.flag / 2 + 2;
  return `<div class="roadhead"><b>Vägen till provet</b><span>${R.done} av ${MOMENT_COUNT} moment förstådda</span></div>
    <div class="hcard road2" style="background:${g.tint};height:${height}px">
      <div class="r2band" style="height:${n(end)}px"></div>
      ${start ? `<div class="r2green" style="height:${n(green)}px;background:linear-gradient(${ROAD_GREEN[0]}, ${ROAD_GREEN[1]})"></div>` : ''}
      <div class="r2line" style="height:${n(end - 6)}px"></div>
      <div class="r2rows">
        ${start ? `<div class="r2stop" style="height:${ROW.done}px"><span class="r2dot behind" style="border-color:${ROAD_GREEN_EDGE}"></span>
          <span class="r2name"><b>${R.done} moment förstådda</b>${R.again ? `<small>${R.again} att läsa igen</small>` : ''}</span></div>` : ''}
        <div class="r2stop now" style="height:${ROW.now}px"><svg class="r2car" width="28" height="40" viewBox="0 0 28 40" aria-hidden="true">${car(14, 20, 0, 0.92, SKY)}</svg>
          <div class="r2card" style="border-color:${g.ink}"><div class="nhead"><span class="nlabel" style="color:${g.ink}">Nu</span><span class="nmeta">${R.now.mins} min</span></div>
            <div class="nt">${R.now.name}</div><div class="area">${AREA[R.now.area].name}</div></div></div>
        ${R.ahead.map(([name, area]) => `<div class="r2stop" style="height:${ROW.next}px"><span class="r2dot"></span>
          <span class="r2name">${name}<small>${AREA[area].name}</small></span></div>`).join('')}
        ${R.more ? `<div class="r2stop r2more" style="height:${ROW.more}px"><span class="r2name">och ${R.more} moment till</span></div>` : ''}
        <div class="r2stop flag" style="height:${ROW.flag}px">${flagArt(id)}<span class="r2name"><b>${R.flag}</b><small>${R.flagSub}</small></span></div>
      </div></div>`;
};

// The plan's own pages, as before: every moment (S06), progress (S16), the mistakes and the saved questions.
const planTiles = P => `<div class="tiles">${P.tiles.map(([name, line]) => `<div class="tile"><b>${name}</b><span>${line}</span></div>`).join('')}</div>`;

// ---------------------------------------------------------------- the page

const planBody = (P, g) => `<div class="ptitle">${P.title}</div>${statusRow(P, g)}
    ${P.suggest ? suggestCard(P.suggest, g) : ''}${phaseCard(P, g)}${sessionCard(P, g)}${weekCard(P.week, g)}${roadCard(P, g)}${planTiles(P)}`;
// The screen: the back button and the tag of Din plan, the page, and Börja at the foot, which starts the step
// of now. `to` scrolls the page so that a card stands under the bar of the back button, or to its end.
const planScreen = (P, { to = '', gap = 12, button = 'Börja', sheet = '', time = '' } = {}) => {
  const g = greenAt(P.share);
  return `<div class="phone">
    <div class="layer"><div class="part"${to ? ` data-to="${to}" data-gap="${gap}"` : ''}>${planBody(P, g)}</div></div>
    ${to ? '<div class="bar"></div>' : ''}<div class="footfade"></div>
    <div class="round">${icon('arrow-left', 24, 'var(--text)')}</div><div class="crumb">${partPill(g)}</div>
    <div class="gb"></div>${footer({ labels: [[button, 1]] })}${sheet}${time ? statusBar.replace('14:32', time) : statusBar}</div>`;
};
// After the sheet is drawn and the font is in, each scrolled page moves so that its card stands 84 + `gap` dp
// from the top, under the bar, or so that its end stands 20 dp over the fade of the foot.
const scrollFrames = () => document.querySelectorAll('[data-to]').forEach(part => {
  if (part.dataset.to === 'end') { part.style.top = `${n(672 - part.offsetHeight)}px`; return; }
  const card = part.querySelector(`.${part.dataset.to}`);
  if (card) part.style.top = `${n(84 + +part.dataset.gap - card.offsetTop)}px`;
});

// ---------------------------------------------------------------- the sheets (C31)

// A sheet rises from the foot over the dimmed page, as the app's sheets do, with the drawing, a title of one
// line, the facts, the answer in the app's blue and the other answer quiet under it.
const bellArt = (g, size = 56) => tile2(g, (shadow, id) => `<defs>
    <linearGradient id="${id}b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${lighter(g.line, 0.45)}"/><stop offset="1" stop-color="${g.line}"/></linearGradient></defs>
    <ellipse cx="24.6" cy="42" rx="12" ry="2" fill="${shadow}"/>
    <path d="M24 9.6C17.8 9.6 15 14.3 15 20V27.2L12.2 31.9C11.7 32.8 12.3 33.8 13.3 33.8H34.7C35.7 33.8 36.3 32.8 35.8 31.9L33 27.2V20C33 14.3 30.2 9.6 24 9.6Z"
      fill="#1e2a3b" opacity=".1" transform="translate(.8 1.2)"/>
    <path d="M24 9.6C17.8 9.6 15 14.3 15 20V27.2L12.2 31.9C11.7 32.8 12.3 33.8 13.3 33.8H34.7C35.7 33.8 36.3 32.8 35.8 31.9L33 27.2V20C33 14.3 30.2 9.6 24 9.6Z"
      fill="url(#${id}b)" stroke="${g.ink}" stroke-opacity=".45" stroke-width=".8"/>
    <path d="M19 15.6C18.2 16.9 17.9 18.3 17.9 20V24.6" fill="none" stroke="#ffffff" stroke-opacity=".75" stroke-width="1.6" stroke-linecap="round"/>
    <circle cx="24" cy="8.8" r="2" fill="${g.ink}"/>
    <path d="M20.6 35.6C21.2 37.6 22.4 38.6 24 38.6C25.6 38.6 26.8 37.6 27.4 35.6Z" fill="${g.ink}"/>
    <path d="M38.6 14.6C39.8 16.4 40.4 18.4 40.4 20.6M9.4 14.6C8.2 16.4 7.6 18.4 7.6 20.6" fill="none" stroke="${g.line}" stroke-width="1.8" stroke-linecap="round"/>`, size, true);
const planSheet = ({ art, title, text, facts = [], yes, no, note = '' }) => `<div class="dim"></div><div class="bsheet">
    <div class="grab"></div><div class="bart">${art}</div><h3>${title}</h3><p>${text}</p>
    ${facts.length ? `<div class="facts">${facts.map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join('')}</div>` : ''}
    <div class="btn2">${yes}</div><div class="quiet2">${no}</div>${note ? `<div class="note2">${note}</div>` : ''}<div class="pad2"></div></div>`;

// ---------------------------------------------------------------- three learners (D-165)

const moment = id => [momentOf(id).name, momentOf(id).area];
const CHECK = 'Kontroll och 10 frågor';
const LESSON = 'Lektion, kontroll och 10 frågor';
// Noah has just begun and has not booked the test: his first start. No status before a test date, and no
// forecast before his third day, so the title says that the plan begins. His session is the plan's first
// moment, with its lesson, because he gave the level "just begun" (SWR-APP-168).
const PLAN_NOAH = {
  share: 0, title: 'Här börjar din plan', line: 'Inget provdatum än. Planen föreslår ett när den har sett din takt.',
  phase: 0,
  session: { done: 0, goal: 15, steps: [{ part: 'book', name: PLAN[0].name, what: LESSON, mins: 13, state: 'now' }] },
  week: { range: '14–20 december', goal: 15, days: [['mån', {}], ['tis', {}], ['ons', {}], ['tor', {}], ['fre', {}], ['lör', {}], ['Idag', {}]],
    empty: 'Här ser du hur länge du pluggar varje dag, och i vilka delar av appen.' },
  road: { done: 0, now: { name: PLAN[0].name, area: PLAN[0].area, mins: 13 }, ahead: PLAN.slice(1, 5).map(m => [m.name, m.area]), more: 55,
    flag: 'Provet', flagSub: 'Inget datum än' },
  tiles: [['Alla moment', `${MOMENT_COUNT} i fem områden`], ['Framsteg', 'Efter 20 frågor'], ['Mina misstag', 'Inga än'], ['Sparade frågor', 'Inga än']],
};
// Elin has studied some, a week in, on Sunday 20 December with her test on 5 February. Her forecast is 16 days
// before the test, so the plan is ahead, and 20 minutes a day are enough. Trafikregler is her weakest area,
// so her moments come from it, each started with its check. She has done the first step of today.
const ELIN_WEEK = [['mån', { book: 15, practice: 10 }], ['tis', { book: 12, practice: 13, signs: 5 }], ['ons', {}],
  ['tor', { book: 14, practice: 15, signs: 3, sim: 3 }], ['fre', { book: 8, practice: 12 }], ['lör', { exam: 50 }], ['Idag', { book: 2, practice: 5 }]];
const PLAN_ELIN = {
  share: ELIN.share, title: 'Kortklar runt 20 januari',
  status: { kind: 'ahead', text: '16 dagar före provet 5 februari.\n20 minuter om dagen räcker.' },
  phase: 1,
  session: { done: 7, goal: 20, steps: [
    { part: 'book', name: momentOf('give-way').name, what: CHECK, mins: 7, state: 'done' },
    { part: 'book', name: momentOf('information-signs').name, what: CHECK, mins: 7, state: 'now' },
    { part: 'book', name: momentOf('roundabouts').name, what: CHECK, mins: 7 }] },
  week: { range: '14–20 december', back: true, goal: 20, days: ELIN_WEEK },
  road: { done: 16, again: 3, now: { name: momentOf('information-signs').name, area: 'rules', mins: 7 },
    ahead: ['roundabouts', 'meeting-and-overtaking', 'no-overtaking', 'stopping-and-parking'].map(moment), more: 36,
    flag: 'Provet 5 februari', flagSub: 'Provträning från 22 januari' },
  tiles: [['Alla moment', `${MOMENT_COUNT} i fem områden`], ['Framsteg', 'Trolig poäng 46 av 65'], ['Mina misstag', '14 frågor'], ['Sparade frågor', '6 frågor']],
};
// Amina knew a lot and has 10 days: on Sunday 20 December, the day after her second exam simulation. She is
// in exam training, on track, with a goal of 35 minutes. Her session is the practice of yesterday's wrong
// answers and then the checks of their moments as one step; the next exam would take the day far over the
// goal, so it comes tomorrow.
const PLAN_AMINA = {
  share: AMINA.share, title: 'Kortklar runt 27 december',
  status: { kind: 'onTrack', text: '3 dagar före provet 30 december.\n35 minuter om dagen räcker.' },
  phase: 2,
  session: { done: 0, goal: 35, note: 'Imorgon väntar ett helt prov, 50 min.', steps: [
    { part: 'practice', name: 'Felen från provet igår', what: '21 frågor', mins: 11, state: 'now' },
    { part: 'book', name: 'Momenten bakom felen', what: '6 kontroller', mins: 12 }] },
  week: { range: '14–20 december', goal: 35, days: [['mån', {}], ['tis', {}], ['ons', { exam: 62 }], ['tor', { book: 30, practice: 18 }],
    ['fre', { book: 22, practice: 15, signs: 8 }], ['lör', { exam: 62, practice: 8 }], ['Idag', {}]] },
  road: { done: 46, again: 6, now: { name: momentOf('darkness').name, area: 'safety', mins: 7 },
    ahead: ['anticipation', 'rural-roads', 'winter-and-weather'].map(moment), more: 4,
    flag: 'Provet 30 december', flagSub: '10 dagar kvar' },
  tiles: [['Alla moment', `${MOMENT_COUNT} i fem områden`], ['Framsteg', 'Trolig poäng 49 av 65'], ['Mina misstag', '21 frågor'], ['Sparade frågor', '3 frågor']],
};

// ---------------------------------------------------------------- the states of the follower

// Klart för idag: Elin back from the third step, which takes the day to 21 of her 20 minutes. It is the first
// time she finishes today's session, so the sheet offers a daily reminder at the time she began, 19.08,
// rounded to the quarter (SWR-APP-201).
const ELIN_DONE = { ...PLAN_ELIN,
  session: { done: 21, goal: 20, finished: true, more: { name: momentOf('meeting-and-overtaking').name, mins: 7 },
    steps: PLAN_ELIN.session.steps.map(st => ({ ...st, state: 'done' })) },
  week: { ...PLAN_ELIN.week, days: ELIN_WEEK.map(([d, p], i) => [d, i === 6 ? { book: 6, practice: 15 } : p]) } };
const REMINDER = planSheet({ art: bellArt(greenAt(ELIN.share)), title: 'En påminnelse varje dag?',
  text: 'Du började plugga kl. 19.08 idag. Vill du få en påminnelse kl. 19.15 varje dag?', yes: 'Ja tack', no: 'Inte nu',
  note: 'Du ändrar det när du vill under Inställningar.' });
// Efter: Elin after two slower weeks, on 5 January. In her pace she is kortklar after the test, and 30 minutes
// a day would catch up.
const ELIN_BEHIND = { ...PLAN_ELIN, share: 24 / MOMENT_COUNT, title: 'Kortklar runt 18 februari',
  status: { kind: 'behind', text: '13 dagar efter provet 5 februari.\nMed 30 minuter om dagen hinner du.' },
  session: { done: 0, goal: 30, steps: [
    { part: 'book', name: momentOf('in-the-car').name, what: CHECK, mins: 7, state: 'now' },
    { part: 'book', name: momentOf('lights').name, what: CHECK, mins: 7 },
    { part: 'book', name: momentOf('direction-signs').name, what: CHECK, mins: 7 },
    { part: 'book', name: momentOf('motorways').name, what: CHECK, mins: 7 }] },
  week: { range: '30 december – 5 januari', back: true, goal: 30, days: [['ons', { book: 8, practice: 6 }], ['tor', {}], ['fre', { practice: 10 }],
    ['lör', {}], ['sön', { book: 9, practice: 12 }], ['mån', {}], ['Idag', {}]] } };
// Hinner inte: Elin on 25 January, 11 days before her test, if she had studied little since. The test would
// need more than 120 minutes a day, so the status has its action, and the sheet suggests moving the test once
// for this date (SWR-APP-195).
const ELIN_OUT = { ...PLAN_ELIN, share: 26 / MOMENT_COUNT, title: 'Kortklar runt 30 mars', phase: 2,
  status: { kind: 'out', text: 'Provet 5 februari skulle kräva mer än 120 minuter om dagen.', act: 'Flytta provet' },
  session: { done: 0, goal: 120, steps: [{ part: 'exam', name: 'Ett helt prov', what: '70 frågor', mins: 50, state: 'now' }] } };
const MOVE = planSheet({ art: calendarArt(greenAt(26 / MOMENT_COUNT), 56), title: 'Flytta provet?',
  text: 'I din takt är du kortklar runt 30 mars. Det ger dig tid att lära dig allt utan att stressa.',
  facts: [['Kortklar i din takt', '30 mars'], ['Provet nu', '5 februari'], ['Till dess krävs', 'över 120 min om dagen']],
  yes: 'Välj ett nytt datum', no: 'Behåll 5 februari', note: 'Har du bokat provet flyttar du det hos Trafikverket.' });
// Noah two weeks in, on 3 January, still without a test date. His forecasts have stayed within a week of each
// other for 7 days, so the plan suggests booking the test (SWR-APP-196). Without a status, the title gives the
// forecast alone.
const NOAH_BOOK = { ...PLAN_NOAH, share: 9 / MOMENT_COUNT, title: 'Kortklar runt 20 mars', line: 'Inget provdatum än.', phase: 1,
  suggest: { title: 'Dags att boka provet?', text: 'I din takt är du kortklar runt 20 mars. Välj den dagen eller senare, så följer planen dig dit.',
    button: 'Lägg in provdatum' },
  session: { done: 0, goal: 15, steps: [{ part: 'book', name: momentOf('speed-rules').name, what: LESSON, mins: 13, state: 'now' }] },
  week: { range: '28 december – 3 januari', back: true, goal: 15, days: [['mån', { book: 9, practice: 6 }], ['tis', { book: 13 }], ['ons', {}],
    ['tor', { book: 10, practice: 6 }], ['fre', { book: 8, practice: 4, signs: 2 }], ['lör', { book: 12, practice: 8 }], ['Idag', {}]] } };
// Paus: Elin on Sunday 27 December, after four days without study. The status says when she studied last, and
// today's session is as any day's.
const ELIN_PAUSE = { ...PLAN_ELIN, title: 'Kortklar runt 24 januari',
  status: { kind: 'paused', text: 'Du pluggade senast i onsdags.\nDagens pass är 20 minuter.' },
  session: { done: 0, goal: 20, steps: [
    { part: 'book', name: momentOf('meeting-and-overtaking').name, what: CHECK, mins: 7, state: 'now' },
    { part: 'book', name: momentOf('no-overtaking').name, what: CHECK, mins: 7 },
    { part: 'book', name: momentOf('stopping-and-parking').name, what: CHECK, mins: 7 }] },
  week: { range: '21–27 december', back: true, goal: 20, days: [['mån', { book: 12, practice: 13 }], ['tis', { book: 8, practice: 9, signs: 3 }],
    ['ons', { book: 10, practice: 8 }], ['tor', {}], ['fre', {}], ['lör', {}], ['Idag', {}]] } };
// Provdagen: Amina on the morning of 30 December, kortklar. The day's session is the warm-up: 10 questions that
// she knows, to start the day calm (SWR-APP-169, SWR-APP-180).
const AMINA_DAY = { ...PLAN_AMINA, share: 0.95, title: 'Lycka till idag', phase: 4,
  status: { kind: 'ahead', text: 'Du är kortklar sedan 27 december.' },
  session: { done: 0, goal: 10, calm: true, note: 'Ta med giltig legitimation till provet.',
    steps: [{ part: 'practice', name: 'Uppvärmning', what: '10 frågor du kan', mins: 5, state: 'now' }] },
  week: { range: '24–30 december', back: true, goal: 0, days: [['tor', {}], ['fre', { book: 12, practice: 20 }], ['lör', { exam: 62 }],
    ['sön', { book: 10, practice: 25 }], ['mån', { practice: 30, signs: 6 }], ['tis', { practice: 15 }], ['Idag', {}]] } };

const PLAN_VIEW = {
  noah: () => planScreen(PLAN_NOAH),
  elin: () => planScreen(PLAN_ELIN),
  elinWeek: () => planScreen(PLAN_ELIN, { to: 'week' }),
  elinEnd: () => planScreen(PLAN_ELIN, { to: 'end' }),
  amina: () => planScreen(PLAN_AMINA),
  done: () => planScreen(ELIN_DONE, { button: 'Ett steg till', sheet: REMINDER, time: '19:31' }),
  behind: () => planScreen(ELIN_BEHIND),
  out: () => planScreen(ELIN_OUT, { sheet: MOVE }),
  book: () => planScreen(NOAH_BOOK),
  pause: () => planScreen(ELIN_PAUSE),
  day: () => planScreen(AMINA_DAY),
};
