// Draws Prov for WP-126 (#279): S33, the page of the part, and a whole exam from its start sheet to the review
// of its answers (S11 to S15), after the flow that the PO approved on 2026-12-23. Prov is purple, the colour of
// its door on Home, and has the pattern of Övning (D-175) and Teorikunskap (D-183): the tag, a title of one line,
// the card on top, white cards, and the button in the app's blue. Its own idea is the answer sheet, which its
// drawing on Home shows: the overview is the sheet that fills in, and after the exam the same sheet comes back
// corrected. Loads after practice.js and uses its pieces and those of the files before it. Sizes are dp on an
// iPhone 15 (393 × 852), the texts are the design's Swedish texts, and the learners and their numbers are made
// up. Today is 20 December 2026 for Elin and Noah, and 28 December for Amina, two days before her test.

const EX = PART.exam;
// The exam of car B, and the free exam: the questions, those that count, the right answers to pass, the minutes.
const WHOLE = { questions: 70, scored: 65, pass: 52, minutes: 50 };
const FREE_EXAM = { questions: 10, scored: 10, pass: 8, minutes: 7 };
const EX_LOOK = { look: EX };
// Two sentences of a head or of a card stand on a row each, so that no row breaks off in the middle of one.
const rowsOf = (...rows) => rows.join('<br>');

// ---------------------------------------------------------------- the bar of an exam

// The score against the pass mark, in its colour of meaning (D-173). Under the pass mark, the stretch that is
// missing shows in a pale tone up to the tick, so that the learner sees how far it is, not only where they stand.
const PALE = 0.7;
const goalBar = (share, pass, { track = '#ffffff', h = 10 } = {}) => {
  const m = share >= pass ? FLAG.good : FLAG.gap;
  return `<div class="pbar" style="height:${h}px;background:${track}">
    ${share > 0 && share < pass ? `<i style="width:${n(pass * 100)}%;background:${mixHex(m.mark, '#ffffff', PALE)}"></i>` : ''}
    <i style="width:${n(share * 100)}%;background:${fillOf(m)}"></i>
    <s style="left:calc(${n(pass * 100)}% - 1px);top:${-h / 2 - 1}px;height:${2 * h + 2}px"></s></div>`;
};
// How an exam went, in the one word that says the same on every page: Home's door, the card on Prov's page and the
// result (the PO, 2026-12-23). The bar shows how far it was from the pass mark.
const passedOf = (right, { pass } = WHOLE) => right >= pass;
const outcome = right => passedOf(right) ? 'Godkänd' : 'Underkänd';
// The word with its symbol, in its colour of meaning: large as the title of the result, small on the card.
const verdictMark = (passed, size) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="${(passed ? FLAG.good : FLAG.gap).mark}"/>${passed
  ? '<path d="M7 12.3l3.4 3.4L17.2 9" fill="none" stroke="#fff" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>'
  : '<path d="M8.2 8.2l7.6 7.6M15.8 8.2l-7.6 7.6" fill="none" stroke="#fff" stroke-width="2.3" stroke-linecap="round"/>'}</svg>`;
const verdict = (right, size) => `<span class="verdict" style="color:${(passedOf(right) ? FLAG.good : FLAG.gap).ink}">${verdictMark(passedOf(right), size)}${outcome(right)}</span>`;

// ---------------------------------------------------------------- the learners' exams, the newest first

const ELIN_EXAMS = [{ day: '15 december', right: 44, minutes: 41 }, { day: '11 december', right: 38, minutes: 46 }, { day: '6 december', right: 31, minutes: 50 }];
const AMINA_EXAMS = [{ day: '27 december', right: 57, minutes: 39 }, { day: '24 december', right: 53, minutes: 42 },
  { day: '21 december', right: 49, minutes: 44 }, { day: '19 december', right: 45, minutes: 48 }];

// The card on top: the latest exam against the pass mark, or the first exam. On the result (S14) the word stands
// over the card, so there the card's title is the score and the bar takes the whole row.
const examLine = (exam, limit) => rowsOf(`Godkänt är ${WHOLE.pass} rätt.`, `Du var klar på ${exam.minutes} av ${limit} minuter.`);
const examHero = (exam, { limit = WHOLE.minutes } = {}) => prHero({ ...EX_LOOK, label: 'Senaste provet', title: verdict(exam.right, 22),
  meter: goalBar(exam.right / WHOLE.scored, WHOLE.pass / WHOLE.scored), figure: `${exam.right} av ${WHOLE.scored}`,
  figColour: (passedOf(exam.right) ? FLAG.good : FLAG.gap).ink, line: examLine(exam, limit), art: examIcon2(56) });
const resultHero = (exam, { limit = WHOLE.minutes } = {}) => prHero({ ...EX_LOOK, label: 'Ditt resultat', title: `${exam.right} av ${WHOLE.scored} rätt`,
  meter: goalBar(exam.right / WHOLE.scored, WHOLE.pass / WHOLE.scored), figure: '', line: examLine(exam, limit), art: examIcon2(56) }).replace(/<b class="fig"[^>]*><\/b>/, '');
const firstHero = (title, format, line) => prHero({ ...EX_LOOK, label: 'Börja här', title, meter: goalBar(0, format.pass / format.scored),
  figure: `0 av ${format.scored}`, line, art: examIcon2(56) });

// ---------------------------------------------------------------- S33 the cards of Prov's page

// The learner's own test day on the leaf of a calendar; before a day is chosen, the calendar without a day.
const dayLeaf = (day, size = 44, c = EX) => tile2(c, (shadow, id) => `<defs>
    <linearGradient id="${id}k" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${lighter(c.ink, 0.3)}"/><stop offset="1" stop-color="${c.ink}"/></linearGradient>
    <linearGradient id="${id}p" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="${lighter(c.tint, 0.4)}"/></linearGradient></defs>
    <ellipse cx="24.4" cy="42" rx="14" ry="2.1" fill="${shadow}"/>
    <rect x="9.6" y="10.4" width="28.8" height="29.6" rx="4.8" fill="#1e2a3b" opacity=".09" transform="translate(.7 1.3)"/>
    <rect x="9.6" y="10.4" width="28.8" height="29.6" rx="4.8" fill="url(#${id}p)" stroke="${c.pill}" stroke-width=".9"/>
    <path d="M9.6 15.2C9.6 12.5 11.7 10.4 14.4 10.4H33.6C36.3 10.4 38.4 12.5 38.4 15.2V17.6H9.6Z" fill="url(#${id}k)"/>
    <rect x="15.6" y="7.4" width="2.6" height="6.4" rx="1.3" fill="${lighter(c.line, 0.1)}"/><rect x="29.8" y="7.4" width="2.6" height="6.4" rx="1.3" fill="${lighter(c.line, 0.1)}"/>
    <text x="24" y="34.6" text-anchor="middle" font-family="Readex" font-weight="600" font-size="16.5" letter-spacing="-.3" fill="${c.ink}">${day}</text>`, size, true);
const exChev = (size = 20) => icon('chevron-right', size, EX.ink, 2.2);
const exRow = (art, name, line, { tap = false, open = true } = {}) => `<div class="mrow2${tap ? ' tap" data-tx=".9' : ''}"><div class="mart">${art}</div>
    <div class="txt"><div class="name">${name}</div><div class="line">${line}</div></div>${open ? exChev() : ''}</div>`;
const exRows = (title, rows) => `<div class="hcard white prmore${title || rows.length > 1 ? '' : ' one'}">${title ? cardHead(title) : ''}${rows.join('<div class="hair2"></div>')}</div>`;
// Ditt riktiga prov in its four states: a day, no day, the day itself, and after it.
const TEST_ROW = {
  day: (day, date, left, opts) => exRow(dayLeaf(day), 'Ditt riktiga prov', quiet(`${date}, ${left}`), opts),
  none: () => exRow(calendarArt(EX), 'Ditt riktiga prov', quiet('Välj dagen när du har bokat')),
  today: (day) => exRow(dayLeaf(day), 'Ditt riktiga prov', quiet('Idag, berätta sedan hur det gick')),
  after: (day) => exRow(dayLeaf(day), 'Ditt riktiga prov', `<span class="tell">Berätta hur det gick</span>`),
};
// Dina prov: each exam with its day and minutes, and its score on a bar. The ticks of the pass mark stand over
// each other, so the bars show the way towards it. A passed exam has a check beside its colour.
const passedMark = `<svg class="pmark" width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="${FLAG.good.mark}"/>
    <path d="M7 12.3l3.4 3.4L17.2 9" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const examRow = ({ day, right, minutes }) => { const ok = right >= WHOLE.pass; return `<div class="srow"><div class="sline"><span class="sn">${day} <i>${minutes} min</i></span>${exChev(18)}</div>
    <div class="smeter wide">${goalBar(right / WHOLE.scored, WHOLE.pass / WHOLE.scored, { track: '#efe9df', h: 8 })}<b style="color:${(ok ? FLAG.good : FLAG.gap).ink}">${ok ? passedMark : ''}${right} av ${WHOLE.scored}</b></div></div>`; };
const examsHead = `<div class="chead2"><span>Dina prov</span><span class="legend"><s></s>Godkänt ${WHOLE.pass}</span></div>`;
const examsCard = exams => `<div class="hcard white prchart">${examsHead}${exams.map(examRow).join('')}</div>`;
// Before the first exam, the same place says how an exam goes, in the order that it goes.
const howRow = ([title, line], i) => `<div class="estep"><span class="enum">${i + 1}</span><div><div class="name">${title}</div><div class="line">${line}</div></div></div>`;
const howCard = questions => `<div class="hcard white prchart">${cardHead('Så går det till')}<div class="esteps">${[
  [`Svara på ${questions} frågor`, 'Markera dem du vill se på igen.'],
  ['Lämna in provet', 'Du ser direkt om du är godkänd.'],
  ['Öva på felen', 'Med en förklaring till varje fel.'],
].map(howRow).join('')}</div></div>`;
// The row of the coach's conversations with Övning's drawing of it (D-180): a question with the dots of a talk.
const talkArt = (size = 44, c = EX) => tile2(c, (shadow, id) => `<defs><linearGradient id="${id}p" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="${lighter(c.tint, 0.35)}"/></linearGradient></defs>
    <ellipse cx="24.4" cy="43" rx="12.4" ry="2" fill="${shadow}"/><g transform="rotate(-3 24 25)">${qCard(id).split(PC.pill).join(c.pill).split(PC.ink).join(c.ink).split(PC.line).join(c.line)}</g>`, size, true)
  + cornerMark(c.ink, '<circle cx="7.9" cy="12" r="1.65" fill="#fff"/><circle cx="12" cy="12" r="1.65" fill="#fff"/><circle cx="16.1" cy="12" r="1.65" fill="#fff"/>', size);
const coachRow = talks => exRows('', [exRow(talkArt(), 'AI-coachen', quiet(`${talks} samtal`))]);
const EX_SIGN_IN = `<div class="prow signin"><span class="lockround" style="background:${EX.pill}">${icon('lock', 18, EX.ink, 2.2)}</span>
    <div class="txt"><div class="name">Logga in för hela provet</div><div class="line">70 frågor på 50 minuter</div></div>${exChev()}</div>`;

const EX_TITLE = heading('Som det riktiga provet', rowsOf(`${WHOLE.questions} frågor på ${WHOLE.minutes} minuter.`, `Du klarar det med ${WHOLE.pass} rätt av ${WHOLE.scored}.`));
const EX_TITLE_FREE = heading('Som det riktiga provet', rowsOf(`Gratisprovet har ${FREE_EXAM.questions} frågor på ${FREE_EXAM.minutes} minuter.`, `Du klarar det med ${FREE_EXAM.pass} rätt.`));
// Prov's page: the back button and the tag, the page, and the button at the foot, with a quiet link over it while
// the latest exam has mistakes left to practise.
const examPageOf = (body, { title = EX_TITLE, button = 'Starta ett helt prov', link = '', to = '', tap = false, sheet = '' } = {}) => `<div class="phone">
    <div class="layer"><div class="part prpage"${to ? ` data-to="${to}" data-gap="12" data-end="${BUTTON_TOP - (link ? 72 : 16)}"` : ''}>${title}${body}</div></div>
    ${to ? '<div class="bar"></div>' : ''}<div class="footfade ${link ? 'over' : 'low'}"></div>
    <div class="round">${icon('arrow-left', 24, 'var(--text)')}</div><div class="crumb">${partPill(EX)}</div>
    <div class="gb"></div>${footOf(button, { tap, quiet: link })}${sheet}${statusBar}</div>`;
const ELIN_EXAM_PAGE = () => `${examHero(ELIN_EXAMS[0])}${exRows('', [TEST_ROW.day(5, '5 februari', '47 dagar kvar')])}${examsCard(ELIN_EXAMS)}${coachRow(3)}`;

// ---------------------------------------------------------------- S11 the start of an exam

// One sheet, the same from Prov, Övning, Din plan and Home, with the facts of D-170. The time is a fact until the
// learner taps it: then the three times show, and the choice stays until it is changed (SWR-APP-022).
const timeChoice = chosen => `<div class="tchoice"><div class="tseg">${[50, 75, 90].map(m => `<span${m === chosen
  ? ` class="on" style="border-color:${EX.line};background:${EX.tint};color:${EX.ink}"` : ''}>${m} min</span>`).join('')}</div>
    <p>${rowsOf('75 och 90 är till för förlängd provtid.', 'Appen minns ditt val.')}</p></div>`;
const startSheet = ({ time = 50, open = false, why = rowsOf('Som det riktiga provet.', 'Frågor från alla fem områden.'), tap = '' } = {}) => `<div class="dim"></div><div class="bsheet exs exstart">
    <div class="grab"></div><div class="bart">${examIcon2(56, true)}</div><h3>Ett helt prov</h3><p>${why}</p>
    <div class="facts"><div><span>Frågor</span><b>${WHOLE.questions}, varav ${WHOLE.scored} räknas</b></div><div><span>För godkänt</span><b>${WHOLE.pass} rätt</b></div>
      <div class="ftime${tap === 'time' ? ' tap" data-tx=".93' : ''}"><span>Tid</span><b>${time} minuter<i class="tdown${open ? ' up' : ''}">${icon('chevron-down', 18, 'var(--accent)', 2.4)}</i></b></div>${open ? timeChoice(time) : ''}</div>
    <div class="exnote">${rowsOf('Rätt och fel ser du när du har lämnat in.', 'Tiden går även om du lämnar appen.')}</div>
    <div class="btn2${tap === 'start' ? ' tap" data-tx=".78' : ''}">Starta provet</div><div class="quiet2">Inte nu</div><div class="pad2"></div></div>`;

// ---------------------------------------------------------------- S12 a question of the exam

// A sample question written from Trafikförordningen 3 kap. 61 §, with its picture from above: the learner's car,
// in Prov's purple, comes up to a crossing where a walker is about to step out.
const EQ = {
  text: 'Vad gäller när en gående är på väg ut på övergångsstället?',
  options: ['Du har väjningsplikt mot den gående', 'Den gående ska vänta på dig', 'Du får köra om du hinner'],
  right: 0, chosen: 2,
  explain: 'Vid ett obevakat övergångsställe har du väjningsplikt mot den som har gått ut eller just ska gå ut, även om du skulle hinna.',
  source: ['Trafikförordningen', '3 kap. 61 §'],
};
const EX_CAR = [lighter(EX.tint, 0.3), '#cfc1ef', '#a08bdc', EX.ink];
// A walker from above, on the way down the picture: the shoulders in a warm jacket, the head, and a foot ahead.
const walker = (x, y) => `<g transform="translate(${x} ${y})"><ellipse cx="2.4" cy="3.6" rx="10" ry="6" fill="#1e2a3b" opacity=".15"/>
    <ellipse cx="-3" cy="6.4" rx="2.3" ry="3.6" fill="#33404f"/><ellipse cx="3.2" cy="-4.6" rx="2.3" ry="3.4" fill="#33404f"/>
    <rect x="-9" y="-3.9" width="18" height="8.2" rx="4.1" fill="#d9774f"/><rect x="-9" y="-3.9" width="18" height="3.4" rx="1.7" fill="#ffffff" opacity=".18"/>
    <circle r="4.3" fill="#4a3226"/><circle cx="-1.2" cy="-1.3" r="1.7" fill="#ffffff" opacity=".2"/></g>`;
SCENE.walk = (w, h, id) => {
  const top = 60, bottom = 132, mid = 96, zx = 220, zw = 50;
  return `<defs>${sceneDefs(id)}</defs>${lawn(w, h, id, 23)}
      <rect x="-4" y="${top - 15}" width="${w + 8}" height="${bottom - top + 30}" fill="${KERB}"/><rect x="0" y="${top}" width="${w}" height="${bottom - top}" fill="url(#${id}a)"/>
      <path d="M0 ${top}H${w}M0 ${bottom}H${w}" stroke="#d8d0c2" stroke-width="1"/>
      ${tree(id, 36, 24, 14)}${tree(id, 60, 34, 8)}${tree(id, 142, 20, 15)}${tree(id, 166, 33, 8)}${tree(id, 306, 22, 14)}${tree(id, 332, 33, 9)}
      ${roof(34, 157, 72, 42)}${tree(id, 128, 172, 12)}${tree(id, 184, 166, 9)}${tree(id, 262, 174, 13)}
      ${Array.from({ length: 7 }, (_, i) => `<rect x="${zx}" y="${n(top + 4.6 + i * 9.4)}" width="${zw}" height="5.4" rx=".8" fill="#ffffff"/>`).join('')}
      <path d="M0 ${mid}H${zx - 16}M${zx + zw + 16} ${mid}H${w}" stroke="#ffffff" stroke-width="1.6" stroke-dasharray="8 6"/>
      ${trail(112, mid + 18, -90, 1.02, BOOK_CAR, -13, 0)}${car(112, mid + 18, -90, 1.02, BOOK_CAR)}
      ${walker(zx + zw / 2, top - 5)}
      <rect width="${w}" height="${h}" fill="url(#${id}v)"/>`;
};
const exScene = (w, h, box) => BOOK_CAR.reduce((svg, colour, i) => svg.split(colour).join(EX_CAR[i]), scene('walk', w, h, { design: [353, 188], box }));
const exOption = (text, kind, tap = false) => kind === 'chosen'
  ? `<div class="popt chosen" style="border-color:${EX.line};background:${EX.tint}"><span class="pradio on" style="border-color:${EX.ink}"></span><span>${text}</span></div>`
  : optCard(text, kind).replace('class="popt"', tap ? 'class="popt tap" data-tx=".87"' : 'class="popt"');
const examQuestion = (state, tapOption = -1) => `<div class="hcard qpic2" style="background:${EX.tint}">${exScene(353, 176, [0, 6, 353, 176])}<span class="zoom">${icon('maximize-2', 18, 'var(--text)', 2.2)}</span></div>
    <div class="qtext">${EQ.text}</div>
    <div class="popts">${EQ.options.map((text, i) => exOption(text, kindOf(state, i, EQ), i === tapOption)).join('')}</div>`;
// The top of an exam: the round button, the number of the question with how many there are under it, where a session
// of practice has its title and its tally (C17), and the round tools, with Markera where practice has Spara. The
// overview is the first of them, so that the others keep their places on the last question, which has its button as
// the way there (C50, D-187).
const examHeading = (title, line) => `<div class="stitle extitle"><b>${title}</b><i style="color:${EX.ink}">${line}</i></div>`;
// The clock in the middle under the bar: the time between two lines that shorten toward it. It is black until three
// tenths of the time are left, and then goes straight to red, deep at first and clearer and clearer to the end, with the
// colours of the app's timeLook.ts and no orange or brown on the way (C16, D-194).
const CLOCK = {
  black: { ink: '#1e2a3b', mark: '#1e2a3b', ground: '#ffffff', track: EX.tint },
  deep: { ink: '#8c1526', mark: '#a91c2e', ground: '#fdf4f3', track: '#f3d3d3' },
  red: { ink: '#d3161f', mark: '#e5242e', ground: '#fde8e6', track: '#f8c6c3' },
};
const mixLooks = (from, to, at) => Object.fromEntries(Object.keys(from).map(key => [key, mixHex(from[key], to[key], at)]));
const clockLook = share => share >= 0.3 ? CLOCK.black : share >= 0.2 ? mixLooks(CLOCK.black, CLOCK.deep, (0.3 - share) / 0.1) : mixLooks(CLOCK.deep, CLOCK.red, (0.2 - share) / 0.2);
const examClock = time => {
  const [minutes, seconds] = time.split(':').map(Number), share = (minutes * 60 + seconds) / (WHOLE.minutes * 60), { ink, mark, ground, track } = clockLook(share);
  const line = side => `<i style="background:${track}"><u style="${side}:0;width:${n(share * 100)}%;background:${mark}"></u></i>`;
  return `<div class="exclock" style="background:${ground}">${line('right')}<b style="color:${ink}">${[...time].map(c => `<span${c === ':' ? ' class="colon"' : ''}>${c}</span>`).join('')}</b>${line('left')}</div>`;
};
const roundTool = (content, { on = false, tap = false } = {}) => `<span class="qround${on ? ' on' : ''}${tap ? ' tap' : ''}"${on ? ` style="background:${EX.ink}"` : ''}>${content}</span>`;
const questionTools = (own, overview = true) => `<div class="qtools">${overview ? roundTool(icon('layout-grid', 20, 'var(--text)', 2)) : ''}${roundTool('<b>AR</b>').replace('qround', 'qround qlang')}${own}
      ${roundTool(icon('volume-2', 20, 'var(--text)'))}</div>`;
const flagTool = (marked, tap) => roundTool(icon('flag', 20, marked ? '#ffffff' : 'var(--text)', 2), { on: marked, tap });
// The foot of a question: Föregående and Nästa side by side, where every page has its button, so that both keep their
// places. Without an answer Nästa says Hoppa över and waits in white, so that no question is left by mistake, as Svara
// waits in grey in practice.
const examFoot = ({ answered, tap = '', first = false, next }) => `<div class="foot halves" style="top:${BUTTON_TOP}px"><div class="btn ghost${first ? ' waits' : ''}"><span>Föregående</span></div>
    <div class="btn${answered ? '' : ' ghost'}${tap === 'next' ? ' tap" data-tx=".78' : ''}"><span>${next ?? (answered ? 'Nästa' : 'Hoppa över')}</span></div></div>`;
const markedNote = `<div class="qnote"><span>${icon('flag', 16, '#ffffff', 2)}Markerad, finns i översikten</span></div>`;
const examSession = ({ state = 'open', number = 12, time = '42:18', marked = false, note = '', tapOption = -1, tap = '', sheet = '' }) => `<div class="phone">
    <div class="layer"><div class="part qpart timed">${examQuestion(state, tapOption)}</div></div><div class="footfade low"></div>
    <div class="round${tap === 'close' ? ' tap' : ''}">${icon('x', 24, 'var(--text)')}</div>
    ${examHeading(`Fråga ${number}`, `av ${WHOLE.questions}`)}${questionTools(flagTool(marked, tap === 'mark'), number < WHOLE.questions)}
    ${examClock(time)}${note}<div class="gb"></div>${examFoot({ answered: state === 'chosen', tap, first: number === 1, next: number === WHOLE.questions ? 'Till översikten' : undefined })}${sheet}${statusBar}</div>`;
// The close button never ends the exam at once: this sheet says what leaving does, and the way on stands first.
const LEAVE_SHEET = `<div class="dim"></div><div class="bsheet exs"><div class="grab"></div><div class="bart">${examIcon2(56, true)}</div><h3>Vill du avsluta provet?</h3>
    <p>${rowsOf('Du får inget resultat.', 'Dina svar räknas som övning.', 'Felen hamnar i Dina fel.')}</p>
    <div class="btn2">Fortsätt provet</div><div class="quiet2">Avsluta utan resultat</div><div class="pad2"></div></div>`;

// ---------------------------------------------------------------- S13 the answer sheet

// The overview is the answer sheet of Prov's drawing: a bubble for each question, ten rows of seven, so that the
// whole exam shows at once. A bubble fills in when its question has an answer, and a marked question has a flag on
// its corner. After the exam the same sheet comes back corrected: the wrong answers stand out in red, and the
// right ones step back in a pale green.
const SHEET_FILL = mixHex(EX.line, EX.ink, 0.55);
const cornerFlag = `<svg class="bflag" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="#ffffff"/><circle cx="12" cy="12" r="10.4" fill="${FLAG.gap.mark}"/>
    <path d="M9 18V6.6C11 5.4 13 7.8 16.4 6.6V12.6C13 13.8 11 11.4 9 12.6" fill="#ffffff" stroke="#ffffff" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
const BUBBLE = {
  answered: `background:${SHEET_FILL};color:#ffffff`, open: `background:#ffffff;color:var(--ink);box-shadow:inset 0 0 0 1.6px #a9a3b8`,
  right: `background:#dcefe2;color:${FLAG.good.ink}`, wrong: `background:${FLAG.wrong.mark};color:#ffffff`, none: `background:#ffffff;color:${FLAG.wrong.ink};box-shadow:inset 0 0 0 1.8px ${FLAG.wrong.mark}`,
};
const bubble = (label, state, { marked = false, here = false, tap = false } = {}) => `<span class="bub${here ? ' here' : ''}${tap ? ' tap' : ''}" style="${BUBBLE[state]}">${label}${marked ? cornerFlag : ''}</span>`;
const legendOf = items => `<div class="blegend">${items.map(([state, text, marked]) => `<span>${marked ? `<i class="flagonly">${cornerFlag}</i>` : `<i style="${BUBBLE[state]}"></i>`}${text}</span>`).join('')}</div>`;
const answerSheet = (states, { marked = [], here = 0, tap = 0, legend }) => `<div class="hcard white bsheetcard">${legendOf(legend)}
    <div class="bgrid">${states.map((state, i) => bubble(i + 1, state, { marked: marked.includes(i + 1), here: here === i + 1, tap: tap === i + 1 })).join('')}</div></div>`;
const statesOf = (open) => Array.from({ length: WHOLE.questions }, (_, i) => open.includes(i + 1) ? 'open' : 'answered');
const DOING = [['answered', 'Besvarad'], ['open', 'Utan svar'], ['open', 'Markerad', true]];
const count = (k, one, many) => `${k} ${k === 1 ? one : many}`;
// The button is the next good step, as on the result: the questions without an answer first, and Lämna in provet
// when none is left. The other way stands quiet over it.
const overviewScreen = ({ open = [], marked = [], time = '11:32', here = 0, tap = '', sheet = '' }) => {
  const left = open.length, text = left ? `${count(left, 'fråga saknar svar', 'frågor saknar svar')}${marked.length ? `, och ${count(marked.length, 'är markerad', 'är markerade')}` : ''}.` : marked.length ? `${count(marked.length, 'fråga är markerad', 'frågor är markerade')}.` : 'Alla frågor har ett svar.';
  return `<div class="phone"><div class="layer"><div class="part prpage timed"><div class="psub">${rowsOf(text, 'Tryck på en fråga för att gå till den.')}</div>
      ${answerSheet(statesOf(open), { marked, here, legend: DOING })}</div></div><div class="footfade ${left ? 'over' : 'low'}"></div>
    <div class="round">${icon('arrow-left', 24, 'var(--text)')}</div>${examHeading('Översikt', `${WHOLE.questions - left} av ${WHOLE.questions} besvarade`)}${examClock(time)}
    <div class="gb"></div>${left ? `<div class="foot" style="top:${BUTTON_TOP - 56}px"><div class="quiet overbtn${tap === 'submit' ? ' tap" data-tx=".78' : ''}"><div class="centre">Lämna in provet</div></div>
      <div class="btn"><span>Svara på ${left === 1 ? 'den' : 'de'} ${left} som är kvar</span></div></div>` : footOf('Lämna in provet', { tap: tap === 'submit' })}${sheet}${statusBar}</div>`;
};
const submitSheet = (open, minutes, tap = false) => `<div class="dim"></div><div class="bsheet exs"><div class="grab"></div><div class="bart">${examIcon2(56, true)}</div><h3>Vill du lämna in provet?</h3>
    <p>${rowsOf(open ? `${count(open, 'fråga saknar', 'frågor saknar')} svar och räknas som fel.` : 'Du har svarat på alla frågor.', `Du har ${minutes} minuter kvar.`)}</p>
    <div class="btn2${tap ? ' tap" data-tx=".78' : ''}">Lämna in</div><div class="quiet2">Fortsätt provet</div><div class="pad2"></div></div>`;

// ---------------------------------------------------------------- S14 the result

// The questions right in each area, of 14: the weakest first, with the pass mark on every bar. Elin's exam is the
// one that she takes in the flow, on 20 December, five days after her last.
const ELIN_NEW = { day: '20 december', right: 47, minutes: 41 };
const ELIN_AREAS = { rules: 7, safety: 9, vehicle: 10, personal: 12, environment: 12 };
const AMINA_AREAS = { safety: 11, rules: 12, vehicle: 12, environment: 13, personal: 13 };
const PER_AREA = 14;
const resultAreas = areas => `<div class="hcard white prchart">${cardHead('Dina områden', true)}${Object.entries(areas).sort((a, b) => a[1] - b[1]).map(([area, right]) => {
  const share = right / PER_AREA; return `<div class="srow"><div class="sline"><span class="sn">${AREA[area].name}</span></div>
    <div class="smeter">${goalBar(share, PASS, { track: '#efe9df', h: 8 })}<b style="color:${meaningOf(share).ink}">${percent(share)}</b></div></div>`; }).join('')}</div>`;
// The moments behind the mistakes, those with the most mistakes first, each with its state of C33. A tap opens
// its lesson.
const momentsCard = (list, more) => `<div class="hcard white prmore">${cardHead('Momenten bakom felen')}${list.map(([id, mistakes, state]) => `<div class="mline"><span class="mst">${stateMark(state, 24)}</span>
    <div class="txt"><div class="name">${momentOf(id).name}</div><div class="line">${flagged('wrong', `${mistakes} fel`)}</div></div>${exChev()}</div>`).join('<div class="hair3"></div>')}
    <div class="hair3"></div><div class="mall">Visa alla ${more} moment</div></div>`;
// The answer sheet as a small drawing: with a cross for the wrong answers, and whole for every question.
const sheetArt = (wrong, size = 44) => tile2(EX, (shadow, id) => `<defs><linearGradient id="${id}p" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#f3f0fb"/></linearGradient></defs>
    <ellipse cx="24.4" cy="43" rx="12.6" ry="2" fill="${shadow}"/><rect x="13" y="9.6" width="23.4" height="30.4" rx="3.6" fill="#1e2a3b" opacity=".09"/>
    <rect x="12.2" y="8.2" width="23.4" height="30.4" rx="3.6" fill="url(#${id}p)" stroke="${EX.pill}" stroke-width="1"/>
    ${[0, 1, 2, 3].map(r => [0, 1, 2].map(c => { const bad = r * 3 + c === 4 || r * 3 + c === 9;
      return `<circle cx="${n(17.6 + c * 6.3)}" cy="${n(14.2 + r * 6.3)}" r="2.3" fill="${bad ? FLAG.wrong.mark : wrong ? EX.pill : mixHex(FLAG.good.mark, '#ffffff', 0.45)}"/>`; }).join('')).join('')}`, size, true)
  + (wrong ? cornerMark(FLAG.wrong.mark, '<path d="M8.4 8.4l7.2 7.2M15.6 8.4l-7.2 7.2" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>', size) : '');
const reviewRows = (wrong, opts = {}) => exRows('Gå igenom svaren', [exRow(sheetArt(true), 'Fel svar', flagged('wrong', `${wrong} frågor`), opts), exRow(sheetArt(false), 'Alla frågor', quiet('Hela provet, rättat'))]);
const resultScreen = ({ exam, areas, moments, more, wrong, sub, to = '', tap = '' }) => `<div class="phone">
    <div class="layer"><div class="part prpage"${to ? ` data-to="${to}" data-gap="12" data-end="${BUTTON_TOP - 72}"` : ''}>
      <div class="ptitle vtitle">${verdict(exam.right, 32)}</div><div class="psub">${sub}</div>
      ${resultHero(exam)}${resultAreas(areas)}${momentsCard(moments, more)}${reviewRows(wrong, { tap: tap === 'wrong' })}</div></div>
    ${to ? '<div class="bar"></div>' : ''}<div class="footfade over"></div>
    <div class="round">${icon('x', 24, 'var(--text)')}</div><div class="crumb">${partPill(EX)}</div>
    <div class="gb"></div>${footOf(`Öva på de ${wrong} felen`, { quiet: 'Klar', tap: tap === 'practise' })}${statusBar}</div>`;
const ELIN_RESULT = { exam: ELIN_NEW, areas: ELIN_AREAS, wrong: 20, more: 12, sub: `${ELIN_NEW.right - ELIN_EXAMS[0].right} rätt bättre än förra provet.`,
  moments: [['give-way', 4, 'partly'], ['roundabouts', 2, 'none'], ['safety-margins', 2, 'none']] };
const AMINA_RESULT = { exam: AMINA_EXAMS[0], areas: AMINA_AREAS, wrong: 9, more: 7, sub: 'Bra jobbat! 4 rätt bättre än förra provet.',
  moments: [['darkness', 2, 'partly'], ['lights', 2, 'understood'], ['handling', 1, 'partly']] };

// ---------------------------------------------------------------- S15 the review

// A question of the review as practice shows an answer (S08): the answers over the feedback, which rises from the
// foot with the explanation, its law, the coach and the report. Föregående, Nästa and the overview stand where the
// exam had them, so the review feels like the exam with the answers opened.
const reviewFeedback = `<div class="prfeed bad"><div class="fhead">${crossMark}<span>Inte riktigt</span></div><p>${EQ.explain}</p>
    <div class="srcline">${icon('scale', 14, EX.ink, 2)}<span>${EQ.source[0]} <b style="color:${EX.ink}">${EQ.source[1]}</b></span></div>
    <div class="factions"><span class="coachbtn" style="background:#ffffff;color:${EX.ink}">${icon('message-circle-question-mark', 18, EX.ink, 2)}Fråga coachen</span>
      <span class="reportlink">${icon('message-circle-exclamation-point', 17, 'var(--muted)', 2)}Rapportera fel</span></div></div>`;
const reviewScreen = () => `<div class="phone"><div class="layer"><div class="part qpart" data-feed="1">${examQuestion('wrong')}</div></div>
    <div class="bar"></div>${reviewFeedback}
    <div class="round">${icon('arrow-left', 24, 'var(--text)')}</div>${examHeading('Fråga 12', 'Fel 3 av 20')}
    ${questionTools(roundTool(icon('bookmark', 20, 'var(--text)', 2)))}
    <div class="gb"></div>${examFoot({ answered: true })}${statusBar}</div>`;
// The corrected answer sheet, which Alla frågor opens: 18 wrong answers and 2 without an answer.
const ELIN_WRONG = [4, 9, 12, 15, 18, 22, 29, 33, 35, 38, 44, 46, 49, 51, 57, 60, 63, 69], ELIN_NONE = [52, 66];
const corrected = Array.from({ length: WHOLE.questions }, (_, i) => ELIN_NONE.includes(i + 1) ? 'none' : ELIN_WRONG.includes(i + 1) ? 'wrong' : 'right');
const correctedScreen = () => `<div class="phone"><div class="layer"><div class="part prpage">${heading(`${ELIN_WRONG.length} fel, ${ELIN_NONE.length} utan svar`, rowsOf('Alla 70 frågor, även de 5 som inte räknas.', 'Tryck på en fråga för att se förklaringen.'))}
      ${answerSheet(corrected, { legend: [['wrong', 'Fel'], ['none', 'Utan svar'], ['right', 'Rätt']] })}</div></div><div class="footfade low"></div>
    <div class="round">${icon('arrow-left', 24, 'var(--text)')}</div><div class="stitle"><b>Översikt</b><i style="color:${EX.ink}">Provet ${ELIN_NEW.day}</i></div>
    <div class="gb"></div>${footOf('Gå igenom de 20 felen')}${statusBar}</div>`;

// ---------------------------------------------------------------- the test day (C32 in C31)

// The calendar of S31 in a sheet, from Ditt riktiga prov: February 2027 with the day chosen, and a way to take
// the day away again. `first` is the weekday of the first of the month, Monday 0.
const calendarSheet = ({ month, first, days, chosen }) => `<div class="dim"></div><div class="bsheet exs calsheet"><div class="grab"></div><h3>Provdag</h3>
    <div class="cmonth">${icon('chevron-left', 22, 'var(--accent)', 2.2)}<b>${month}</b>${icon('chevron-right', 22, 'var(--accent)', 2.2)}</div>
    <div class="cgrid">${['M', 'T', 'O', 'T', 'F', 'L', 'S'].map(d => `<i>${d}</i>`).join('')}${'<span></span>'.repeat(first)}${Array.from({ length: days }, (_, i) =>
      `<span${i + 1 === chosen ? ' class="on"' : ''}>${i + 1}</span>`).join('')}</div>
    <div class="btn2">Klar</div><div class="quiet2">Ta bort provdagen</div><div class="pad2"></div></div>`;

// ---------------------------------------------------------------- C51 an exam that the learner left (D-188)

// The popup that follows the exam wherever the learner is. With time left it asks whether to go on, with the exam's
// own clock. Once the time has run out it says so and offers the result, and leaves out whether the learner passed.
const leftSheet = (title, lines, clock, button, quiet) => `<div class="dim"></div><div class="bsheet exs exleft"><div class="grab"></div><div class="bart">${examIcon2(56, true)}</div><h3>${title}</h3>
    <p>${rowsOf(...lines)}</p>${clock}<div class="btn2">${button}</div><div class="quiet2">${quiet}</div><div class="pad2"></div></div>`;
const ASK_SHEET = leftSheet('Provet pågår fortfarande', ['Du har svarat på 45 av 70 frågor.', 'Tiden går även om du väntar.'], examClock('21:38'), 'Fortsätt provet', 'Senare');
const OVER_SHEET = leftSheet('Tiden för provet är slut', ['Provet lämnades in med dina svar.', 'Du hann svara på 45 av 70 frågor.', 'Resultatet finns också i Prov.'], '', 'Visa resultatet', 'Stäng');
// Home and Din plan have the exam as the next step while it goes on, and their button says so.
const LEFT_NEXT = { ...ELIN_C, next: { title: 'Ett helt prov', meta: '70 frågor · 50 min', why: 'Provet som du har börjat på.' } };
const leftHome = (sheet = '') => screenNext(LEFT_NEXT, { minutes: 7, goal: 30 }, {}, sheet).replace('<span>Börja</span>', '<span>Fortsätt provet</span>').replace('gräns 52', 'godkänt 52');
const LEFT_PLAN = { ...PLAN_ELIN, session: { done: 7, goal: 30, steps: [PLAN_ELIN.session.steps[0], { part: 'exam', name: 'Ett helt prov', what: '70 frågor', mins: 50, state: 'now' }] } };
// Its result: 45 answers, 38 of them right, and 36 of those among the questions that count.
const LEFT_RESULT = { ...ELIN_RESULT, exam: { ...ELIN_NEW, right: 36, minutes: WHOLE.minutes }, areas: { rules: 5, safety: 7, vehicle: 8, personal: 9, environment: 9 }, wrong: 32,
  sub: rowsOf('Tiden tog slut.', 'Provet lämnades in med dina svar.') };

// ---------------------------------------------------------------- the views

// Home, where Elin taps Prov's door, whose line now says how her latest exam went.
const examHomeTap = () => NEXT_VIEW.elin().replace(/<div class="crow">((?:(?!<div class="crow">)[\s\S])*?<div class="name">Prov<\/div><div class="line">)[^<]*/,
  (_, before) => `<div class="crow tap" data-tx=".82">${before}Senaste provet: ${outcome(ELIN_EXAMS[0].right).toLowerCase()}`);
const LEFT = [23, 37, 41, 52, 58, 66], MARKED = [12, 23, 41];
const EXAM_VIEW = {
  // S33 in its states.
  noah: () => examPageOf(`${firstHero('Ditt första prov', WHOLE, rowsOf('Gör det när du vill.', 'Din plan säger till när det är dags.'))}${exRows('', [TEST_ROW.none()])}${howCard(WHOLE.questions)}`),
  elin: () => examPageOf(ELIN_EXAM_PAGE(), { link: 'Öva på de 23 felen' }),
  elinEnd: () => examPageOf(ELIN_EXAM_PAGE(), { link: 'Öva på de 23 felen', to: 'end' }),
  amina: () => examPageOf(`${examHero(AMINA_EXAMS[0])}${exRows('', [TEST_ROW.day(30, '30 december', '2 dagar kvar')])}${examsCard(AMINA_EXAMS)}`),
  free: () => examPageOf(`${firstHero('Gratisprovet', FREE_EXAM, rowsOf('Ett kort prov att börja med.', 'Så vet du hur ett helt prov går till.'))}${EX_SIGN_IN}${howCard(FREE_EXAM.questions)}`, { title: EX_TITLE_FREE, button: 'Starta gratisprovet' }),
  // An exam, from Home's door to its result.
  home: examHomeTap,
  start: () => examPageOf(ELIN_EXAM_PAGE(), { link: 'Öva på de 23 felen', tap: true }),
  sheet: () => examPageOf(ELIN_EXAM_PAGE(), { link: 'Öva på de 23 felen', sheet: startSheet({ tap: 'start' }) }),
  question: () => examSession({ state: 'open', tapOption: EQ.chosen }),
  chosen: () => examSession({ state: 'chosen', time: '41:50', marked: true, note: markedNote, tap: 'next' }),
  overview: () => overviewScreen({ open: LEFT, marked: MARKED, here: 70, tap: 'submit' }),
  submit: () => overviewScreen({ open: [52, 66], marked: [12], time: '9:04', sheet: submitSheet(2, 9, true) }),
  result: () => resultScreen({ ...ELIN_RESULT }),
  // The sheets and pages beside it.
  day: () => examPageOf(ELIN_EXAM_PAGE(), { link: 'Öva på de 23 felen', sheet: calendarSheet({ month: 'Februari 2027', first: 0, days: 28, chosen: 5 }) }),
  time: () => examPageOf(ELIN_EXAM_PAGE(), { link: 'Öva på de 23 felen', sheet: startSheet({ open: true }) }),
  leave: () => examSession({ state: 'chosen', time: '41:50', marked: true, sheet: LEAVE_SHEET }),
  last: () => examSession({ state: 'chosen', number: 70, time: '4:12' }),
  resultEnd: () => resultScreen({ ...ELIN_RESULT, to: 'end' }),
  review: reviewScreen,
  corrected: correctedScreen,
  passed: () => resultScreen(AMINA_RESULT),
  // An exam that Elin left (D-188): the app asks as it opens, and says when the time has run out.
  leftAsk: () => leftHome(ASK_SHEET),
  leftHome: () => leftHome(),
  leftPlan: () => planScreen(LEFT_PLAN, { button: 'Fortsätt provet' }),
  leftOver: () => sessionScreen({ state: 'open', tally: [7, 9], button: 'Svara', off: true, sheet: OVER_SHEET }),
  leftResult: () => resultScreen(LEFT_RESULT),
};
