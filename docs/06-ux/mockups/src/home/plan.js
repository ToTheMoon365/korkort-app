// S32 Din plan, designed again for the plan and its follower (D-165), which the PO approved on 2026-12-21
// (D-166), and drawn again for D-167 for WP-125 (#278): the title says what holds now and never forecasts,
// Paus is the follower's only status, and the suggestion to book the test comes once the learner is
// kortklar. The page answers four questions in the order a learner asks them: where do I stand, what do I do
// today, what did I do this week, and how far is the way to the test. Sizes are dp on an iPhone 15
// (393 × 852), and the texts are the design's Swedish texts. Loads after home.js, book.js, icons2.js,
// heads.js and doors2.js, and uses their pieces: the part's page, the tag, the colours of the parts, their
// drawings, the states of a moment (C33), the car and the road of Home's Din plan.

// ---------------------------------------------------------------- the colours that mean something

// What a thing is takes the colour of the states of a moment (C33), wherever it shows, so that the learner
// sees at once what needs care (the PO, 2026-12-21, SWR-APP-203): red for wrong answers and a moment not
// understood; orange for a moment partly understood and what to read again; green for what is understood or
// done; grey for what is not done or paused. Each flag has a dot as well as its words, so that the colour is
// never the only sign. The plan's green stays the colour of progress and of the part, and the app's blue
// marks the step that Börja starts.
const FLAG = {
  good: { mark: MSTATE.understood.mark, ink: MSTATE.understood.ink, bg: '#eaf6ee' },
  gap: { mark: MSTATE.partly.mark, ink: MSTATE.partly.ink, bg: '#fbf1e2' },
  wrong: { mark: MSTATE.not.mark, ink: MSTATE.not.ink, bg: '#fcefed' },
  quiet: { mark: MSTATE.none.mark, ink: '#4a5568', bg: '#eeebe5' },
};
const NOW_TINT = '#edf3fa';
const chip = (flag, text, big = false) => `<span class="fchip${big ? ' lg' : ''}" style="background:${FLAG[flag].bg};color:${FLAG[flag].ink}"><i style="background:${FLAG[flag].mark}"></i>${text}</span>`;
// The state of a moment keeps its own symbol of C33 in its flag, so that it reads as it does in Teorikunskap.
const STATE_FLAG = { understood: 'good', partly: 'gap', not: 'wrong', none: 'quiet' };
const stateChip = (state, text = MSTATE[state].word) => `<span class="fchip" style="background:${FLAG[STATE_FLAG[state]].bg};color:${FLAG[STATE_FLAG[state]].ink}">${stateMark(state, 13)}${text}</span>`;

// The plan's only status (SWR-APP-193): Paus, in grey (D-167).
const PAUSE = { name: 'Paus', flag: 'quiet' };
// The five phases (SWR-APP-191), in the order a learner meets them, each with what the learner does in it.
const PHASES = [
  ['Kom igång', 'De första passen visar var du står.'],
  ['Momenten', 'Ett moment i taget, ditt svagaste område först.'],
  ['Provträning', 'Hela prov, och felen från dem.'],
  ['Håll formen', 'Du är kortklar. Håll kunskapen varm.'],
  ['Provdagen', 'Lycka till. Bara frågor du kan.'],
];
// The parts in which the learner studies (SWR-APP-197), in the order of Home's doors. Each keeps its colour
// in Din vecka: light at the top of a bar and deeper at its foot.
const WEEK_PARTS = [['book', THEORY, bookIcon2], ['signs', PART.signs, signsIcon2], ['practice', PART.practice, practiceIcon2],
  ['exam', PART.exam, examIcon2], ['sim', PART.sim, simIcon2]];
const barTop = c => mixHex(c.line, '#ffffff', 0.12);
const barFoot = c => mixHex(c.line, c.ink, 0.32);
const minutes = m => m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`;
const bigMinutes = m => m < 60 ? `<b>${m}</b><span>min</span>`
  : `<b>${Math.floor(m / 60)}</b><span>h</span>${m % 60 ? ` <b>${m % 60}</b><span>min</span>` : ''}`;
const sumOf = parts => Object.values(parts).reduce((s, v) => s + v, 0);

// ---------------------------------------------------------------- the top: what holds now, the pause, the phase

// Under the title, which says what holds now (SWR-APP-194), one line of facts: the days to the test, since
// when a learner who is kortklar is so, or that the plan says when the learner is kortklar. The title stays
// on one line on every phone, so the day since when the learner is kortklar stands in the line. When the plan
// is paused, Paus follows in its grey flag, with the last day of study and the minutes of today's session
// beside it (C40). Nothing forecasts, and nothing judges whether the learner will make the test (D-167).
const headRow = (P) => `${P.line ? `<div class="psub">${P.line}</div>` : ''}${P.pause
  ? `<div class="pstatus">${chip(PAUSE.flag, PAUSE.name, true)}<div class="stext">${P.pause.replace('\n', '<br>')}</div></div>` : ''}`;

// The phase on the plan's green, with the wave's contour lines of the sign-in behind it: which of the five,
// what the learner does in it, and the way through the five, the phases done in the plan's green and the
// phase of now filled as far as the learner has come in it.
let phaseIds = 0;
const phaseField = g => {
  const id = `pf${phaseIds++}`;
  return `<svg class="ptopo" width="353" height="150" viewBox="20 60 353 150" preserveAspectRatio="xMaxYMin slice" aria-hidden="true">
    <defs><radialGradient id="${id}" cx="1" cy="1" r="1.05" gradientTransform="translate(0 -.15) scale(1 1.3)"><stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="#fff" stop-opacity=".7"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
      <mask id="${id}m"><rect x="20" y="60" width="353" height="150" fill="url(#${id})"/></mask></defs>
    <path d="${TOPO}" fill="none" stroke="${mixHex(g.pill, g.line, 0.4)}" stroke-width="1.2" mask="url(#${id}m)"/></svg>`;
};
const phaseCard = (P, g) => {
  const [name, what] = PHASES[P.phase], share = clamp(P.phaseShare ?? 0.5, 0.08, 1);
  return `<div class="phase" style="background:linear-gradient(160deg, ${mixHex(g.tint, '#ffffff', 0.35)}, ${mixHex(g.tint, g.pill, 0.6)})">${phaseField(g)}
    <div class="phead"><span class="pname">${name}</span><span class="count" style="color:${g.ink}">Fas ${P.phase + 1} av 5</span></div>
    <div class="pwhat">${what}</div>
    <div class="ptrack">${PHASES.map((_, i) => i < P.phase ? `<i style="background:${g.line}"></i>`
      : i === P.phase ? `<i class="cur"><b style="width:${n(share * 100)}%;background:${g.line}"></b></i>` : '<i></i>').join('')}</div></div>`;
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
// practice of mistakes and the warm-up in Övning, an exam in Prov.
const STEP_ART = { book: s => bookIcon2(s, true, THEORY), practice: s => practiceIcon2(s, true), exam: s => examIcon2(s, true),
  signs: s => signsIcon2(s, true), sim: s => simIcon2(s, true) };
// A step: what it holds, flagged where it is due, such as the wrong answers of an exam in red; the step of now
// on the app's blue with Nu over its minutes, which Börja starts; and a step done with the state that its
// check gave, in its symbol of C33, or Klart in green for a step without a check.
const stepKind = st => st.state === 'done' ? (st.result ? stateChip(st.result) : chip('good', 'Klart'))
  : `${st.flag ? chip(...st.flag) : ''}${st.what ? `<span>${st.what}</span>` : ''}`;
const stepRow = st => `<div class="sstep${st.state === 'done' ? ' fin' : st.state === 'now' ? ' now' : ''}"${st.state === 'now' ? ` style="background:${NOW_TINT}"` : ''}>
    <div class="art">${STEP_ART[st.part](40)}</div>
    <div class="txt"><div class="nm">${st.name}</div><div class="kd">${stepKind(st)}</div></div>
    ${st.state === 'done' ? '' : `<span class="smeta">${st.state === 'now' ? '<b>Nu</b>' : ''}<span class="mins">${st.mins} min</span></span>`}</div>`;
// A long day folds (D-169, SWR-APP-205): from the second step done in a day, the steps done fold into one row,
// Gjort idag, with how many there are and how many checks gave each state as flags (C42). The drawings of the
// latest two parts stand as a stack, the latest in front. A tap opens the steps done, each as before, and a tap
// closes them again. A day without a check has no flags.
const COUNT_WORD = { understood: ['förstått', 'förstådda'], partly: ['delvis', 'delvis'], not: ['inte förstått', 'inte förstådda'] };
const foldArt = done => {
  const parts = [...new Set(done.map(st => st.part).reverse())];
  return `<div class="art stack"><span class="under">${STEP_ART[parts[1] ?? parts[0]](32)}</span><span class="over">${STEP_ART[parts[0]](32)}</span></div>`;
};
const foldRow = (done, open) => {
  const counts = ['understood', 'partly', 'not'].map(s => [s, done.filter(st => st.result === s).length]).filter(([, c]) => c);
  return `<div class="sstep fin fold">${foldArt(done)}
    <div class="txt"><div class="nm">Gjort idag <span class="cnt">· ${done.length} steg</span></div>${counts.length ? `<div class="kd">${counts.map(([s, c]) => stateChip(s, `${c} ${COUNT_WORD[s][c === 1 ? 0 : 1]}`)).join('')}</div>` : ''}</div>
    <span class="smeta" style="transform:rotate(${open ? 180 : 0}deg)">${icon('chevron-down', 20, 'var(--muted)', 2.2)}</span></div>`;
};
const stepsOf = S => {
  const done = S.steps.filter(st => st.state === 'done'), rest = S.steps.filter(st => st.state !== 'done');
  if (!S.fold || done.length < 2) return S.steps.map(stepRow).join('');
  return foldRow(done, S.fold === 'open') + (S.fold === 'open' ? done.map(stepRow).join('') : '') + rest.map(stepRow).join('');
};
// Today's session (C41, SWR-APP-190): the study time of the day against the daily goal, as a number and as a
// line in the plan's green, and the steps. Once it is done it says so, and names the next step for a learner
// who wants more, which the button at the foot starts. On the test day it holds the warm-up alone, without
// minutes against the goal.
const sessionCard = (P, g) => {
  const S = P.session, share = clamp(S.done / S.goal);
  return `<div class="hcard white session">
    <div class="dhead"><b>${S.finished ? 'Klart för idag' : 'Dagens pass'}</b>${S.calm ? `<span>${S.steps.reduce((m, st) => m + st.mins, 0)} min</span>`
      : `<span><b>${S.done}</b> av ${S.goal} min</span>`}</div>
    ${S.calm ? '' : `<div class="sbar">${share ? `<i style="width:${n(share * 100)}%;background:linear-gradient(90deg, ${ROAD_START}, ${g.road})"></i>` : ''}</div>`}
    <div class="steps2">${stepsOf(S)}</div>
    ${S.more ? `<div class="smore"><span class="mlabel">Mer idag?</span><span class="mtext"><b>${S.more.name}</b> · ${S.more.mins} min</span></div>` : ''}
    ${S.note ? `<div class="cnote">${S.note}</div>` : ''}</div>`;
};

// ---------------------------------------------------------------- Din vecka

// Din vecka (C39, SWR-APP-198, SWR-APP-199): the week's study time as one large number and the mean a day;
// seven bars, today last, each a capsule made of the parts where the learner studied, light at the top and
// deeper at the foot, with a fine gap between two parts and a soft shadow under it; today's minutes over its
// bar; the gridlines and the daily goal at the right; and then where the time went, as one bar split by part
// and each part with its drawing and its minutes, the most first.
let weekIds = 0;
const PLOT_W = 281, BAR = 24;
const weekCard = (W, g) => {
  const id = `wk${weekIds++}`, total = W.days.reduce((s, [, parts]) => s + sumOf(parts), 0);
  // A week without study keeps a low chart: its grey days and the goal, without the lines of the minutes.
  const PLOT_H = total ? 150 : 56, peak = Math.max(W.goal, ...W.days.map(([, p]) => sumOf(p)));
  const top = Math.max(30, Math.ceil((peak * 1.12) / 30) * 30), base = PLOT_H - 2, k = (PLOT_H - 26) / top, y = v => n(base - v * k);
  const step = PLOT_W / 7, cx = i => step * (i + 0.5);
  const grads = WEEK_PARTS.map(([key, c]) => `<linearGradient id="${id}${key}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${barTop(c)}"/><stop offset="1" stop-color="${barFoot(c)}"/></linearGradient>`).join('');
  const bars = W.days.map(([, parts], i) => {
    const sum = sumOf(parts), x = n(cx(i) - BAR / 2);
    if (!sum) return `<rect x="${x}" y="${base - 6}" width="${BAR}" height="6" rx="3" fill="#ece6dc"/>`;
    const h = Math.max(8, sum * k), yTop = base - h;
    let at = base;
    const pieces = WEEK_PARTS.filter(([key]) => parts[key]).map(([key]) => {
      const ph = Math.max(3, (parts[key] / sum) * h); at -= ph;
      return `<rect x="${x}" y="${n(at)}" width="${BAR}" height="${n(ph + 0.5)}" fill="url(#${id}${key})"/>`;
    });
    const cuts = WEEK_PARTS.filter(([key]) => parts[key]).slice(0, -1).reduce((acc, [key]) => {
      acc.y -= Math.max(3, (parts[key] / sum) * h); acc.out.push(`<rect x="${x}" y="${n(acc.y - 1)}" width="${BAR}" height="2" fill="#ffffff"/>`); return acc;
    }, { y: base, out: [] }).out;
    return `<g filter="url(#${id}s)"><clipPath id="${id}c${i}"><rect x="${x}" y="${n(yTop)}" width="${BAR}" height="${n(h)}" rx="${BAR / 2}"/></clipPath>
      <g clip-path="url(#${id}c${i})">${pieces.join('')}${cuts.join('')}<rect x="${x}" y="${n(yTop)}" width="${BAR}" height="${n(h)}" fill="url(#${id}hi)"/></g></g>`;
  }).join('');
  const grid = total ? Array.from({ length: top / 30 }, (_, j) => (j + 1) * 30) : [];
  const near = v => W.goal && Math.abs((v - W.goal) * k) < 18;
  const today = sumOf(W.days[6][1]);
  // Today's bubble stands next to the lines' minutes, so a line's minutes stay off where the bubble would touch them.
  const bubbleTop = base - Math.max(8, today * k) - 30, touches = v => today && y(v) + 9 > bubbleTop && y(v) - 9 < bubbleTop + 28;
  const byPart = WEEK_PARTS.map(([key, c, art]) => [key, c, art, W.days.reduce((s, [, p]) => s + (p[key] || 0), 0)]).filter(([, , , m]) => m > 0)
    .sort((a, b) => b[3] - a[3]);
  return `<div class="hcard white week">
    <div class="whead"><b>Din vecka</b><span class="warrows"><i class="${W.back ? '' : 'off'}">${icon('chevron-left', 20, 'var(--text)', 2.4)}</i><i class="off">${icon('chevron-right', 20, 'var(--text)', 2.4)}</i></span></div>
    <div class="wtotal">${bigMinutes(total)}</div>
    <div class="wsub">${W.range}${total ? ` · snitt ${Math.round(total / 7)} min om dagen` : ''}</div>
    <div class="chart2" style="height:${PLOT_H}px">
      <svg class="plot" width="${PLOT_W}" height="${PLOT_H}" viewBox="0 0 ${PLOT_W} ${PLOT_H}" aria-hidden="true">
        <defs>${grads}
          <linearGradient id="${id}hi" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffffff" stop-opacity=".32"/><stop offset=".45" stop-color="#ffffff" stop-opacity="0"/></linearGradient>
          <filter id="${id}s" x="-30%" y="-10%" width="160%" height="130%"><feDropShadow dx=".6" dy="2" stdDeviation="2" flood-color="#1e2a3b" flood-opacity=".14"/></filter></defs>
        ${grid.map(v => `<line x1="0" x2="${PLOT_W}" y1="${y(v)}" y2="${y(v)}" stroke="#f0ebe3" stroke-width="1"/>`).join('')}
        <line x1="0" x2="${PLOT_W}" y1="${base + 0.5}" y2="${base + 0.5}" stroke="#e3dccf" stroke-width="1"/>
        ${W.goal ? `<line x1="0" x2="${PLOT_W + 6}" y1="${y(W.goal)}" y2="${y(W.goal)}" stroke="${g.ink}" stroke-opacity=".75" stroke-width="1.5" stroke-dasharray="4 4"/>` : ''}
        ${bars}</svg>
      ${grid.filter(v => !near(v) && !touches(v)).map(v => `<span class="tick" style="top:${n(y(v) - 9)}px">${v}</span>`).join('')}
      ${W.goal ? `<span class="tick goal" style="top:${n(y(W.goal) - 9)}px;color:${g.ink}">Mål</span>` : ''}
      ${today ? `<span class="bubble" style="left:${n(cx(6))}px;top:${n(bubbleTop)}px">${today} min</span>` : ''}
    </div>
    <div class="days2">${W.days.map(([label], i) => `<span class="${i === 6 ? 'now' : ''}" style="left:${n(cx(i))}px">${label}</span>`).join('')}</div>
    ${byPart.length ? `<div class="split">${byPart.map(([, c, , m]) => `<i style="flex:${m};background:linear-gradient(${barTop(c)}, ${barFoot(c)})"></i>`).join('')}</div>
      <div class="plist">${byPart.map(([, c, art, m]) => `<div class="prow2"><span class="pico">${art(30, true)}</span><span class="pnm">${c.name}</span><b>${minutes(m)}</b></div>`).join('')}</div>`
      : `<div class="wempty">${W.empty}</div>`}</div>`;
};

// ---------------------------------------------------------------- the road

// The road of the plan (SWR-APP-165), drawn as Home's Din plan draws it, with the road, its stops and the car
// on one centre line: asphalt in a light black ahead of the car, green behind it, the white line along all of
// it, and the finish line across its end with the flag beside it at the test. The moments behind the car are
// counted by their states (C33), the car stands at the moment of now, the next moments follow with their test
// areas, and the flag ends the road at the test day.
let roadIds = 0;
const ROW = { done: 60, now: 104, next: 50, more: 36, flag: 62 }, RX = 31;
const roadCard = (P, g) => {
  const R = P.road, id = `rd${roadIds++}`, start = R.done > 0;
  const rows = [], at = { y: 8 };
  const push = (kind, h) => { rows.push({ kind, mid: at.y + h / 2 }); at.y += h; };
  if (start) push('done', ROW.done);
  push('now', ROW.now);
  R.ahead.forEach(() => push('next', ROW.next));
  if (R.more) push('more', ROW.more);
  push('flag', ROW.flag);
  const height = at.y + 8, nowY = rows.find(r => r.kind === 'now').mid, flagY = rows[rows.length - 1].mid, end = flagY + 6;
  const svg = `<svg class="r2svg" width="64" height="${height}" viewBox="0 0 64 ${height}" aria-hidden="true">
    <defs><linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${ROAD_GREEN[0]}"/><stop offset="1" stop-color="${ROAD_GREEN[1]}"/></linearGradient>
      <pattern id="${id}c" width="4.4" height="4.4" patternUnits="userSpaceOnUse" x="${RX - 13.2}" y="${end - 8.8}"><rect width="4.4" height="4.4" fill="#ffffff"/>
        <rect width="2.2" height="2.2" fill="${FLAG_INK}"/><rect x="2.2" y="2.2" width="2.2" height="2.2" fill="${FLAG_INK}"/></pattern>
      <pattern id="${id}f" width="4.4" height="4.4" patternUnits="userSpaceOnUse" x="${RX + 19}" y="${end - 28}"><rect width="4.4" height="4.4" fill="#ffffff"/>
        <rect width="2.2" height="2.2" fill="${FLAG_INK}"/><rect x="2.2" y="2.2" width="2.2" height="2.2" fill="${FLAG_INK}"/></pattern></defs>
    <rect x="${RX - 12 + 0.8}" y="-20" width="24" height="${end + 20 + 2.4}" fill="#1e2a3b" fill-opacity=".12"/>
    <rect x="${RX - 12}" y="-20" width="24" height="${end + 20}" fill="${ROAD_ASPHALT}"/>
    <path d="M${RX - 12} -20V${end}M${RX + 12} -20V${end}" stroke="${ROAD_EDGE}" stroke-width="2.2"/>
    ${start ? `<rect x="${RX - 12}" y="-20" width="24" height="${nowY + 20}" fill="url(#${id}g)"/>
      <path d="M${RX - 12} -20V${nowY}M${RX + 12} -20V${nowY}" stroke="${ROAD_GREEN_EDGE}" stroke-width="2.2"/>` : ''}
    <path d="M${RX} -20V${end - 10}" stroke="#ffffff" stroke-width="1.5" stroke-dasharray="6 6"/>
    <rect x="${RX - 13.1}" y="${end - 8.8}" width="26.2" height="8.8" fill="url(#${id}c)"/>
    <rect x="${RX - 13.1}" y="${end - 8.8}" width="26.2" height="8.8" fill="none" stroke="${FLAG_INK}" stroke-width=".8"/>
    <ellipse cx="${RX + 19}" cy="${end + 1}" rx="5" ry="1.6" fill="#1e2a3b" fill-opacity=".2"/>
    <path d="M${RX + 19} ${end + 0.5}V${end - 28}" stroke="${FLAG_INK}" stroke-width="2" stroke-linecap="round"/>
    <path d="M${RX + 19.8} ${end - 27.4}C${RX + 23.6} ${end - 29.4} ${RX + 27.4} ${end - 25.8} ${RX + 32.6} ${end - 28}V${end - 16.8}C${RX + 27.4} ${end - 14.6} ${RX + 23.6} ${end - 18.2} ${RX + 19.8} ${end - 16.2}Z"
      fill="url(#${id}f)" stroke="${FLAG_INK}" stroke-width=".8" stroke-linejoin="round"/>
    ${rows.filter(r => r.kind === 'next').map(r => `<circle cx="${RX}" cy="${n(r.mid)}" r="6.2" fill="#ffffff" stroke="${ROAD_EDGE}" stroke-width="2.4"/>`).join('')}
    ${start ? `<circle cx="${RX}" cy="${n(rows[0].mid)}" r="7" fill="#ffffff" stroke="${ROAD_GREEN_EDGE}" stroke-width="2.6"/>` : ''}
    ${car(RX, nowY, 0, 1.02, SKY)}</svg>`;
  return `<div class="roadhead"><b>Vägen till provet</b><span>${R.done} av ${MOMENT_COUNT} moment förstådda</span></div>
    <div class="hcard road2" style="background:linear-gradient(170deg, ${mixHex(g.tint, '#ffffff', 0.3)}, ${mixHex(g.tint, g.pill, 0.5)});height:${height}px">${svg}
      <div class="r2rows">
        ${start ? `<div class="r2stop" style="height:${ROW.done}px"><span class="r2name"><b>${R.done} moment förstådda</b>
          ${R.gaps ? `<span class="r2chips">${R.gaps.map(([state, text]) => stateChip(state, text)).join('')}</span>` : ''}</span></div>` : ''}
        <div class="r2stop" style="height:${ROW.now}px"><div class="r2card"><div class="nhead"><span class="nlabel">Nu</span><span class="nmeta">${R.now.mins} min</span></div>
          <div class="nt">${R.now.name}</div><div class="area">${AREA[R.now.area].name}</div></div></div>
        ${R.ahead.map(([name, area]) => `<div class="r2stop" style="height:${ROW.next}px"><span class="r2name">${name}<small>${AREA[area].name}</small></span></div>`).join('')}
        ${R.more ? `<div class="r2stop r2more" style="height:${ROW.more}px"><span class="r2name">och ${R.more} moment till</span></div>` : ''}
        <div class="r2stop" style="height:${ROW.flag}px"><span class="r2name"><b>${R.flag}</b><small>${R.flagSub}</small></span></div>
      </div></div>`;
};

// The plan's own pages, as before: every moment (S06), progress (S16), the mistakes and the saved questions.
// The mistakes are flagged in red.
const planTiles = P => `<div class="tiles">${P.tiles.map(([name, line, flag]) => `<div class="tile"><b>${name}</b>${flag
  ? `<span class="tflag" style="color:${FLAG[flag].ink}"><i style="background:${FLAG[flag].mark}"></i>${line}</span>` : `<span>${line}</span>`}</div>`).join('')}</div>`;

// ---------------------------------------------------------------- the page

const planBody = (P, g) => `<div class="ptitle">${P.title}</div>${headRow(P)}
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
  if (part.dataset.to === 'end') { part.style.top = `${n(+(part.dataset.end ?? 672) - part.offsetHeight)}px`; return; }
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
    ${facts.length ? `<div class="facts">${facts.map(([k, v, flag]) => `<div><span>${k}</span><b${flag ? ` style="color:${FLAG[flag].ink}"` : ''}>${v}</b></div>`).join('')}</div>` : ''}
    <div class="btn2">${yes}</div><div class="quiet2">${no}</div>${note ? `<div class="note2">${note}</div>` : ''}<div class="pad2"></div></div>`;

// ---------------------------------------------------------------- a step's sheet (D-170)

// The PO tapped "Ett helt prov" in today's session on 2026-12-22, and nothing happened: the rows only showed
// what the session holds. Approved the same day (D-170): a tap on a step to come opens its sheet (C31), with the drawing of its
// part, its name, what it holds, why the plan has it today, and Börja for that step. A sheet rather than a
// start, so that a tap by mistake never starts a whole exam. The facts can end in a link, such as to the
// questions that an exam's mistakes are made of.
const stepSheet = ({ part, name, kind, text, facts = [], link = '', yes = 'Börja', no = 'Inte nu', note = '' }) => `<div class="dim"></div><div class="bsheet">
    <div class="grab"></div><div class="bart">${STEP_ART[part](56)}</div><h3>${name}</h3><div class="kd2">${kind}</div><p>${text}</p>
    ${facts.length || link ? `<div class="facts">${facts.map(([k, v, flag]) => `<div><span>${k}</span><b${flag ? ` style="color:${FLAG[flag].ink}"` : ''}>${v}</b></div>`).join('')}${link
      ? `<div class="flink"><span>${link}</span>${icon('chevron-right', 20, 'var(--accent)', 2.4)}</div>` : ''}</div>` : ''}
    <div class="btn2">${yes}</div><div class="quiet2">${no}</div>${note ? `<div class="note2">${note}</div>` : ''}<div class="pad2"></div></div>`;

// ---------------------------------------------------------------- three learners (D-165)

const moment = id => [momentOf(id).name, momentOf(id).area];
const CHECK = 'Kontroll och 10 frågor';
const LESSON = 'Lektion, kontroll och 10 frågor';
// Noah has just begun and has not booked the test: his first start. The title says that he has no test date,
// and the line that the plan tells him when he is kortklar. His session is the plan's first moment, with its
// lesson, because he gave the level "just begun" (SWR-APP-168).
const PLAN_NOAH = {
  share: 0, title: 'Inget provdatum än', line: 'Planen säger till när du är kortklar.',
  phase: 0, phaseShare: 0,
  session: { done: 0, goal: 15, steps: [{ part: 'book', name: PLAN[0].name, what: LESSON, mins: 13, state: 'now' }] },
  week: { range: '14–20 december', goal: 15, days: [['mån', {}], ['tis', {}], ['ons', {}], ['tor', {}], ['fre', {}], ['lör', {}], ['Idag', {}]],
    empty: 'Här ser du hur länge du pluggar varje dag, och i vilka delar av appen.' },
  road: { done: 0, now: { name: PLAN[0].name, area: PLAN[0].area, mins: 13 }, ahead: PLAN.slice(1, 5).map(m => [m.name, m.area]), more: 55,
    flag: 'Provet', flagSub: 'Inget datum än' },
  tiles: [['Alla moment', `${MOMENT_COUNT} i fem områden`], ['Framsteg', 'Efter 20 frågor'], ['Mina misstag', 'Inga än'], ['Sparade frågor', 'Inga än']],
};
// Elin has studied some, a week in, on Sunday 20 December with her test on 5 February, 47 days ahead, and a
// daily goal of 20 minutes. Trafikregler is her weakest area, so her moments come from it, each started with
// its check. She has done the first step of today.
const ELIN_WEEK = [['mån', { book: 15, practice: 10 }], ['tis', { book: 12, practice: 13, signs: 5 }], ['ons', {}],
  ['tor', { book: 14, practice: 15, signs: 3, sim: 3 }], ['fre', { book: 8, practice: 12 }], ['lör', { exam: 50 }], ['Idag', { book: 2, practice: 5 }]];
const PLAN_ELIN = {
  share: ELIN.share, title: 'Provet 5 februari', line: 'Om 47 dagar.',
  phase: 1, phaseShare: 16 / MOMENT_COUNT,
  session: { done: 7, goal: 20, steps: [
    { part: 'book', name: momentOf('give-way').name, what: CHECK, mins: 7, state: 'done', result: 'understood' },
    { part: 'book', name: momentOf('information-signs').name, what: CHECK, mins: 7, state: 'now' },
    { part: 'book', name: momentOf('roundabouts').name, what: CHECK, mins: 7 }] },
  week: { range: '14–20 december', back: true, goal: 20, days: ELIN_WEEK },
  road: { done: 16, gaps: [['partly', '2 delvis'], ['not', '1 inte förstått']], now: { name: momentOf('information-signs').name, area: 'rules', mins: 7 },
    ahead: ['roundabouts', 'meeting-and-overtaking', 'no-overtaking', 'stopping-and-parking'].map(moment), more: 36,
    flag: 'Provet 5 februari', flagSub: 'Provträning från 22 januari' },
  tiles: [['Alla moment', `${MOMENT_COUNT} i fem områden`], ['Framsteg', 'Trolig poäng 46 av 65'], ['Mina misstag', '14 frågor', 'wrong'], ['Sparade frågor', '6 frågor']],
};
// Amina knew a lot and has 10 days: on Sunday 20 December, the day after her second exam simulation. She is
// in exam training, with a goal of 35 minutes. Her session is the practice of yesterday's wrong answers,
// flagged in red, and then the checks of their moments, flagged in orange, as one step; the next exam would
// take the day far over the goal, so it comes tomorrow.
const PLAN_AMINA = {
  share: AMINA.share, title: 'Provet 30 december', line: 'Om 10 dagar.',
  phase: 2, phaseShare: 4 / 14,
  session: { done: 0, goal: 35, note: 'Imorgon väntar ett helt prov, 50 min.', steps: [
    { part: 'practice', name: 'Felen från provet igår', flag: ['wrong', '21 fel'], what: '', mins: 11, state: 'now' },
    { part: 'book', name: 'Momenten bakom felen', flag: ['gap', '6 med luckor'], what: '', mins: 12 }] },
  week: { range: '14–20 december', goal: 35, days: [['mån', {}], ['tis', {}], ['ons', { exam: 62 }], ['tor', { book: 30, practice: 18 }],
    ['fre', { book: 22, practice: 15, signs: 8 }], ['lör', { exam: 62, practice: 8 }], ['Idag', {}]] },
  road: { done: 46, gaps: [['partly', '4 delvis'], ['not', '2 inte förstått']], now: { name: momentOf('darkness').name, area: 'safety', mins: 7 },
    ahead: ['anticipation', 'rural-roads', 'winter-and-weather'].map(moment), more: 4,
    flag: 'Provet 30 december', flagSub: '10 dagar kvar' },
  tiles: [['Alla moment', `${MOMENT_COUNT} i fem områden`], ['Framsteg', 'Trolig poäng 49 av 65'], ['Mina misstag', '21 frågor', 'wrong'], ['Sparade frågor', '3 frågor']],
};

// ---------------------------------------------------------------- the states of the follower

// Klart för idag: Elin back from the third step, which takes the day to 21 of her 20 minutes. It is the first
// time she finishes today's session, so the sheet offers a daily reminder at the time she began, 19.08,
// rounded to the quarter (SWR-APP-201).
const ELIN_DONE = { ...PLAN_ELIN,
  session: { done: 21, goal: 20, finished: true, more: { name: momentOf('meeting-and-overtaking').name, mins: 7 },
    steps: PLAN_ELIN.session.steps.map((st, i) => ({ ...st, state: 'done', result: i === 1 ? 'partly' : 'understood' })) },
  week: { ...PLAN_ELIN.week, days: ELIN_WEEK.map(([d, p], i) => [d, i === 6 ? { book: 6, practice: 15 } : p]) } };
const REMINDER = planSheet({ art: bellArt(greenAt(ELIN.share)), title: 'En påminnelse varje dag?',
  text: 'Du började plugga kl. 19.08 idag. Vill du få en påminnelse kl. 19.15 varje dag?', yes: 'Ja tack', no: 'Inte nu',
  note: 'Du ändrar det när du vill under Inställningar.' });
// Paus: Elin on Sunday 27 December, after four days without study, 40 days before her test. Under the days to
// the test, Paus says when she studied last and how long today's session takes (C40), and today's session is
// as any day's: the plan waits for her.
const ELIN_PAUSE = { ...PLAN_ELIN, line: 'Om 40 dagar.', pause: 'Du pluggade senast i onsdags.\nDagens pass är 20 minuter.',
  session: { done: 0, goal: 20, steps: [
    { part: 'book', name: momentOf('meeting-and-overtaking').name, what: CHECK, mins: 7, state: 'now' },
    { part: 'book', name: momentOf('no-overtaking').name, what: CHECK, mins: 7 },
    { part: 'book', name: momentOf('stopping-and-parking').name, what: CHECK, mins: 7 }] },
  week: { range: '21–27 december', back: true, goal: 20, days: [['mån', { book: 12, practice: 13 }], ['tis', { book: 8, practice: 9, signs: 3 }],
    ['ons', { book: 10, practice: 8 }], ['tor', {}], ['fre', {}], ['lör', {}], ['Idag', {}]] } };
// A learner who is kortklar keeps the knowledge warm: the plan's repetition, questions due for repetition
// first, in the 10 minutes of the goal of a learner who is kortklar. The two steps of 10 questions that fill
// those minutes show as one step.
const KEEP_WARM = { done: 0, goal: 10, steps: [{ part: 'practice', name: 'Repetition', what: '20 frågor', mins: 10, state: 'now' }] };
const KORTKLAR_ROAD = { done: 56, gaps: [['partly', '3 delvis'], ['not', '1 inte förstått']], now: { name: momentOf('winter-and-weather').name, area: 'safety', mins: 7 },
  ahead: ['anticipation', 'rural-roads'].map(moment), more: 0 };
// Kortklar with a test date: Amina on Monday 28 December, kortklar since yesterday and two days before her
// test. The title says that she is kortklar, and the line since when and the days to the test. The phase
// Håll formen is full.
const AMINA_KORTKLAR = { ...PLAN_AMINA, share: 0.9, title: 'Kortklar', line: 'Sedan 27 december. Provet om 2 dagar.',
  phase: 3, phaseShare: 1, session: KEEP_WARM,
  week: { range: '22–28 december', back: true, goal: 10, days: [['tis', { book: 20, practice: 15 }], ['ons', { exam: 62 }],
    ['tor', { book: 10, practice: 25 }], ['fre', { exam: 62 }], ['lör', { practice: 20, signs: 6 }], ['sön', { exam: 62, practice: 10 }], ['Idag', {}]] },
  road: { ...KORTKLAR_ROAD, flag: 'Provet 30 december', flagSub: '2 dagar kvar' } };
// Kortklar without a test date: Noah on Sunday 24 January, kortklar since Friday. The title says that he is
// kortklar, and the line since when and that he has no test date. Over the phase the plan suggests booking the test (SWR-APP-196): the fact that he is kortklar, what it
// means, and a day that suits him. It names no day of its own.
const NOAH_BOOK = { ...PLAN_NOAH, share: 0.9, title: 'Kortklar', line: 'Sedan 22 januari. Inget provdatum än.', phase: 3, phaseShare: 1,
  suggest: { title: 'Dags att boka provet?', text: 'Du är kortklar: du skulle klara provet 9 gånger av 10. Välj en dag som passar dig, så följer planen dig dit.',
    button: 'Lägg in provdatum' },
  session: KEEP_WARM,
  week: { range: '18–24 januari', back: true, goal: 10, days: [['mån', { book: 9, practice: 6 }], ['tis', { book: 13, practice: 4 }], ['ons', {}],
    ['tor', { book: 10, practice: 6 }], ['fre', { exam: 50 }], ['lör', { practice: 8, signs: 4 }], ['Idag', {}]] },
  road: { ...KORTKLAR_ROAD, flag: 'Provet', flagSub: 'Inget datum än' },
  tiles: [['Alla moment', `${MOMENT_COUNT} i fem områden`], ['Framsteg', 'Trolig poäng 60 av 65'], ['Mina misstag', '3 frågor', 'wrong'], ['Sparade frågor', 'Inga än']] };
// Provdagen: Amina on the morning of 30 December. The title wishes her good luck, and the line says since when
// she is kortklar. The day's session is the warm-up: 10 questions that she knows, to start the day calm
// (SWR-APP-169, SWR-APP-180), with what to bring (SWR-APP-181).
const AMINA_DAY = { ...PLAN_AMINA, share: 0.95, title: 'Lycka till idag', line: 'Du är kortklar sedan 27 december.', phase: 4, phaseShare: 1,
  session: { done: 0, goal: 10, calm: true, note: 'Ta med giltig legitimation till provet.',
    steps: [{ part: 'practice', name: 'Uppvärmning', flag: ['good', '10 frågor du kan'], what: '', mins: 5, state: 'now' }] },
  week: { range: '24–30 december', back: true, goal: 0, days: [['tor', {}], ['fre', { book: 12, practice: 20 }], ['lör', { exam: 62 }],
    ['sön', { book: 10, practice: 25 }], ['mån', { practice: 30, signs: 6 }], ['tis', { practice: 15 }], ['Idag', {}]] } };

// A long day: Elin has done seven steps, far more than her 20 minutes: three moments with their checks, Övning,
// a whole exam and its mistakes, and one moment more. As built, the steps stood under each other; now they fold.
const MANY_STEPS = [
  { part: 'book', name: momentOf('give-way').name, mins: 7, state: 'done', result: 'understood' },
  { part: 'book', name: momentOf('information-signs').name, mins: 7, state: 'done', result: 'understood' },
  { part: 'book', name: momentOf('roundabouts').name, mins: 7, state: 'done', result: 'partly' },
  { part: 'practice', name: 'Övning', mins: 10, state: 'done' },
  { part: 'exam', name: 'Ett helt prov', mins: 50, state: 'done' },
  { part: 'practice', name: 'Mina fel', mins: 9, state: 'done' },
  { part: 'book', name: momentOf('meeting-and-overtaking').name, mins: 7, state: 'done', result: 'understood' }];
const ELIN_MANY = { ...PLAN_ELIN, session: { done: 97, goal: 20, finished: true, more: { name: momentOf('no-overtaking').name, mins: 7 }, steps: MANY_STEPS },
  week: { ...PLAN_ELIN.week, days: ELIN_WEEK.map(([d, p], i) => [d, i === 6 ? { book: 28, practice: 19, exam: 50 } : p]) } };
const folded = fold => ({ ...ELIN_MANY, session: { ...ELIN_MANY.session, fold } });
// Amina's day without a check: a whole exam and Övning, and the mistakes of the exam next.
const AMINA_FOLD = { ...PLAN_AMINA, session: { done: 60, goal: 35, fold: 'closed', steps: [
  { part: 'exam', name: 'Ett helt prov', mins: 50, state: 'done' },
  { part: 'practice', name: 'Övning', mins: 10, state: 'done' },
  { part: 'practice', name: 'Felen från provet idag', flag: ['wrong', '21 fel'], what: '', mins: 11, state: 'now' },
  { part: 'book', name: 'Momenten bakom felen', flag: ['gap', '6 med luckor'], what: '', mins: 12 }] },
  week: { ...PLAN_AMINA.week, days: PLAN_AMINA.week.days.map(([d, p], i) => [d, i === 6 ? { exam: 50, practice: 10 } : p]) } };
// The steps' sheets. Amina on Monday 21 December, nine days before her test: the whole exam that the plan
// moved to today, as the PO met it in the app.
const AMINA_EXAM = { ...PLAN_AMINA, line: 'Om 9 dagar.', phaseShare: 5 / 14,
  session: { done: 0, goal: 35, steps: [{ part: 'exam', name: 'Ett helt prov', what: '70 frågor', mins: 50, state: 'now' }] },
  week: { range: '15–21 december', back: true, goal: 35, days: [['tis', {}], ['ons', { exam: 62 }], ['tor', { book: 30, practice: 18 }],
    ['fre', { book: 22, practice: 15, signs: 8 }], ['lör', { exam: 62, practice: 8 }], ['sön', { practice: 11, book: 12 }], ['Idag', {}]] } };
const EXAM_SHEET = stepSheet({ part: 'exam', name: 'Ett helt prov', kind: '<span>70 frågor · 50 min</span>',
  text: 'Som det riktiga provet, med frågor från alla fem områden. Felen du gör blir ditt nästa steg i planen.',
  facts: [['Frågor', '70, varav 65 räknas'], ['Tid', '50 minuter'], ['För godkänt', '52 rätt']], yes: 'Börja provet' });
// Amina on Sunday 20 December: yesterday's mistakes, and which areas they came from, the most first.
const MISTAKES_SHEET = stepSheet({ part: 'practice', name: 'Felen från provet igår', kind: `${chip('wrong', '21 fel')}<span>11 min</span>`,
  text: 'Frågorna du svarade fel på i provet igår. Du svarar på dem igen och ser förklaringen efter varje svar.',
  facts: [[AREA.rules.name, '8 fel'], [AREA.safety.name, '6 fel'], [AREA.vehicle.name, '4 fel'], [AREA.environment.name, '3 fel']],
  link: 'Se de 21 frågorna' });
// Elin: a moment after the step of now. Börja starts it before the step of now, which stays for later.
const LATER_SHEET = stepSheet({ part: 'book', name: momentOf('roundabouts').name, kind: `${stateChip('none')}<span>7 min</span>`,
  text: `Ett moment i ${AREA.rules.name}, ditt svagaste område. Du gör kontrollen och sedan 10 frågor om momentet.`,
  note: `${momentOf('information-signs').name} står före i planen, men du väljer själv.` });
// Elin at the end of her day: a moment done opens what its state means (C34), as Teorikunskap shows it.
const ELIN_DAY_OPEN = { ...ELIN_DONE, session: { ...ELIN_DONE.session, fold: 'open' } };
const DONE_DIALOG = stateDialog({ state: 'partly', moment: momentOf('information-signs').name, result: '3 av 4 rätt på senaste kontrollen.',
  meaning: 'Du kan det mesta. Läs om det du missade, och gör sedan om kontrollen.',
  practise: ['Vad betyder skylten Enkelriktad trafik?'], button: 'Läs lektionen', link: 'Gör om kontrollen' });
const PLAN_VIEW = {
  stepExam: () => planScreen(AMINA_EXAM, { to: 'session', button: 'Börja', sheet: EXAM_SHEET }),
  stepMistakes: () => planScreen(PLAN_AMINA, { to: 'session', sheet: MISTAKES_SHEET }),
  stepLater: () => planScreen(PLAN_ELIN, { to: 'session', sheet: LATER_SHEET }),
  stepDone: () => withDialog(planScreen(ELIN_DAY_OPEN, { to: 'session', button: 'Ett steg till' }), DONE_DIALOG),
  many: () => planScreen(ELIN_MANY, { to: 'session', button: 'Ett steg till' }),
  foldClosed: () => planScreen(folded('closed'), { to: 'session', button: 'Ett steg till' }),
  foldOpen: () => planScreen(folded('open'), { to: 'session', button: 'Ett steg till' }),
  foldNoChecks: () => planScreen(AMINA_FOLD, { to: 'session' }),
  noah: () => planScreen(PLAN_NOAH),
  elin: () => planScreen(PLAN_ELIN),
  elinWeek: () => planScreen(PLAN_ELIN, { to: 'week' }),
  elinEnd: () => planScreen(PLAN_ELIN, { to: 'end' }),
  amina: () => planScreen(PLAN_AMINA),
  done: () => planScreen(ELIN_DONE, { button: 'Ett steg till', sheet: REMINDER, time: '19:31' }),
  pause: () => planScreen(ELIN_PAUSE),
  kortklar: () => planScreen(AMINA_KORTKLAR),
  book: () => planScreen(NOAH_BOOK),
  day: () => planScreen(AMINA_DAY),
};
