// Draws Home (S01), a proposal for WP-060: the hub of the app, which answers three questions at a glance:
// where the learner stands, what to do next, and whether the learner makes it to the test. Sizes are dp on
// an iPhone 15 (393 × 852), and the texts are the design's Swedish texts. The page loads ../ux/icons.js,
// ../ux/brand.js, ../sign-in/signin.js, ../welcome/packages.js and ../new-learner/learner.js first, and
// uses their pieces: the phone, the wave, the footer, the learner's card and the ring round it.

const PASS = 52, OF = 65;
const avatarOf = id => AVATARS.find(a => a.id === id);
// Three new learners, who differ in what they knew before they came. Amina is the learner of S31's
// screenshots, so that her Home follows the end of S31 as it is built.
const LEARNERS = {
  noah: { name: 'Noah', photo: avatarOf('short'), exam: 'Prov 12 mars', days: 82 },
  elin: { name: 'Elin', photo: avatarOf('bun'), exam: 'Prov 5 februari', days: 47 },
  amina: { name: 'Amina', photo: avatarOf('scarf'), exam: 'Prov 30 december', days: 10 },
};
const cardOf = who => ({ name: who.name, photo: who.photo, licence: true, exam: who.exam, vehicle: true });

// ---------------------------------------------------------------- the ring

// The ring round the card, where S31's ring stood, now the learner's way to the check. Its mark is the
// pass mark, 52 of 65. The accent fills to the likely score of an exam today, and the soft band round
// it is the range that the score falls in 8 times in 10, which narrows as the learner answers. The card
// gets the brand mark's check when the chance to pass reaches 9 in 10.
function homeRing(card, { score = null, low = null, high = null } = {}) {
  const size = RING_SIZE, c = size / 2, r = c - RING_LINE / 2 - 1, disc = r - RING_LINE / 2 - 3, len = 2 * Math.PI * r;
  const scale = (disc - 1) / CARD_REACH, w = CARD_MIDDLE[2] * scale, h = CARD_MIDDLE[3] * scale;
  const arc = (a, b, colour, width) => `<circle cx="${c}" cy="${c}" r="${n(r)}" fill="none" stroke="${colour}" stroke-width="${width}"
    stroke-linecap="round" stroke-dasharray="${n(len * (b - a))} ${n(len)}" stroke-dashoffset="${n(-len * a)}" transform="rotate(-90 ${c} ${c})"/>`;
  const t = (PASS / OF) * 2 * Math.PI - Math.PI / 2, at = k => [n(c + Math.cos(t) * (r + k)), n(c + Math.sin(t) * (r + k))];
  const [x1, y1] = at(-8), [x2, y2] = at(8);
  return `<div class="pic" style="top:${n(40 - size)}px"><svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" style="display:block;overflow:visible" aria-hidden="true">
    <circle cx="${c}" cy="${c}" r="${n(disc)}" fill="#eaf1fb"/>
    <circle cx="${c}" cy="${c}" r="${n(r)}" fill="none" stroke="#e6dfd3" stroke-width="${RING_LINE}"/>
    ${low !== null ? arc(low / OF, high / OF, '#bcd3ec', RING_LINE + 5) : ''}
    ${score !== null ? arc(0, score / OF, '#29588e', RING_LINE) : ''}
    <path d="M${x1} ${y1}L${x2} ${y2}" stroke="#faf7f2" stroke-width="6" stroke-linecap="round"/>
    <path d="M${x1} ${y1}L${x2} ${y2}" stroke="#1e2a3b" stroke-width="2.5" stroke-linecap="round"/>
    <svg x="${n(c - w / 2)}" y="${n(c - h / 2)}" width="${n(w)}" height="${n(h)}" viewBox="${CARD_MIDDLE.join(' ')}">${cardShapes(card)}</svg>
  </svg></div>`;
}

// ---------------------------------------------------------------- the pieces

const tagPill = (name, text) => `<div class="tagpill">${icon(name, 16, 'var(--accent)')}<span>${text}</span></div>`;
const settingsButton = '<div class="round gear">' + icon('settings', 22, 'var(--text)') + '</div>';

// The next step: what it is, how long it takes, and why the app chose it, in the app's own words.
const nextCard = ({ title, meta, why }) => `<div class="nextcard">
    <div class="t">${title}</div>
    <div class="meta">${icon('timer', 16, 'var(--muted)')}<span>${meta}</span></div>
    <div class="why">${icon('sparkles', 18, 'var(--accent)')}<span>${why}</span></div>
  </div>`;

// The road to the test: the four stops of every learner, each on one line. `at` is the stop where the
// learner is, and `notes` the short text at the end of each line.
const STOPS = [['Grunden', 'alla fem områden'], ['Luckorna', 'det du missar'], ['Generalrepetition', 'hela prov på tid'], ['Kortklar', 'bocken tänds']];
const road = (at, notes = []) => {
  const rows = STOPS.map(([name, about], i) => {
    const state = i < at ? 'passed' : i === at ? 'now' : 'later';
    const dot = i === STOPS.length - 1 && i !== at ? `<span class="goal">${icon('flag', 14, 'var(--muted)')}</span>`
      : state === 'passed' ? `<i>${icon('check', 13, '#ffffff', 3)}</i>` : '<i></i>';
    const end = i === at ? '<span class="here">Du är här</span>' : notes[i] ? `<span class="when">${notes[i]}</span>` : `<span class="when">${about}</span>`;
    return `<div class="stop ${state}"><div class="dot">${dot}</div><div class="what"><div class="name">${name}${end}</div></div></div>`;
  }).join('');
  // The line runs from the first dot to the last, in the accent as far as the learner has come.
  const ROW = 24, GAP = 12, mid = i => i * (ROW + GAP) + ROW / 2;
  return `<div class="road">
    <div class="track" style="top:${mid(0)}px;height:${mid(STOPS.length - 1) - mid(0)}px"></div>
    ${at > 0 ? `<div class="track passed" style="top:${mid(0)}px;height:${mid(at) - mid(0)}px"></div>` : ''}
    ${rows}</div>`;
};

// The last days before the test, from today to the test day. Each day holds what the plan gives it: a
// session of about 15 minutes, a whole exam, nothing on a free day, or the test.
const DAYS = [
  ['S', 20, 'exam', 'today'], ['M', 21, 'dot'], ['T', 22, 'exam'], ['O', 23, 'dot'], ['T', 24, 'free'], ['F', 25, 'dot'],
  ['L', 26, 'exam'], ['S', 27, 'dot'], ['M', 28, 'exam'], ['T', 29, 'dot'], ['O', 30, 'test'],
];
const days = () => `<div class="days">${DAYS.map(([wd, d, kind, today]) => {
  const mark = kind === 'exam' ? icon('clipboard-check', 14, today ? 'var(--correct)' : 'var(--accent)')
    : kind === 'dot' ? '<i></i>' : kind === 'test' ? icon('flag', 14, '#ffffff') : '';
  return `<div class="day${today ? ' today' : ''}${kind === 'free' ? ' free' : ''}${kind === 'test' ? ' test' : ''}">
    <span class="wd">${wd}</span><span class="d">${d}</span><span class="k">${mark}</span></div>`;
}).join('')}</div>
  <div class="keys"><span><i></i>15 min</span><span>${icon('clipboard-check', 14, 'var(--accent)')}Helt prov</span><span>${icon('flag', 14, 'var(--accent)')}Provet</span><span>Streckad: ledig</span></div>`;

// Home's quiet row: Välj själv, which opens every way to practise, and how far today's plan has come,
// where S31 shows which question it is.
const homeFoot = (button, today) => ({ labels: [[button, 1]], quiet: [['pair', 1, 0, 'Välj själv', `<span class="wait">${today}</span>`]] });

// ---------------------------------------------------------------- the three learners

// Noah has just begun: no answers yet, so the ring is empty, and the road shows the way once.
const homeNoah = () => {
  const who = LEARNERS.noah;
  return `<div class="content">
    <div class="display">Hej ${who.name}</div>${homeRing(cardOf(who))}
    <p class="body intro">${who.days} dagar till provet, och en kvart om dagen räcker gott. Vi börjar från grunden.</p>
    <div style="margin-top:24px">${tagPill('sparkles', 'Nästa steg')}</div>
    ${nextCard({ title: 'Fordonskännedom, del 1', meta: '10 frågor · ca 8 min', why: 'Ett område i taget, med förklaringen efter varje svar. Inga klockor än, bara förståelse.' })}
    <div style="margin-top:24px">${tagPill('route', 'Din väg till provet')}</div>
    ${road(0, ['', 'det du missar', 'hela prov på tid', 'ringen når strecket'])}
  </div>`;
};

// Elin has studied some: after the first check and a week of sessions, the ring holds her likely score.
const homeElin = () => {
  const who = LEARNERS.elin;
  return `<div class="content">
    <div class="display">Hej ${who.name}</div>${homeRing(cardOf(who), { score: 47, low: 42, high: 51 })}
    <p class="body intro">Om provet vore idag fick du troligen <b>47&nbsp;av&nbsp;65</b>. Gränsen är&nbsp;52.</p>
    <div style="margin-top:24px">${tagPill('sparkles', 'Nästa steg')}</div>
    ${nextCard({ title: 'Högerregeln, på djupet', meta: '12 frågor · ca 10 min', why: 'Rätt på en fråga om högerregeln, fel på två andra. Du kan svaret, inte regeln än.' })}
    <div style="margin-top:24px">${tagPill('route', 'Din väg till provet')}</div>
    ${road(1, ['klar', '', 'från 8 januari', 'runt 20 januari'])}
  </div>`;
};

// Amina knew a lot already and has ten days left: after today's first exam, the plan of her last days.
const homeAmina = () => {
  const who = LEARNERS.amina;
  return `<div class="content">
    <div class="display">Hej ${who.name}</div>${homeRing(cardOf(who), { score: 53, low: 49, high: 56 })}
    <p class="body intro">Provet är om <b>10&nbsp;dagar</b>. Om det vore idag fick du troligen <b>53&nbsp;av&nbsp;65</b>. Gränsen är&nbsp;52.</p>
    <div style="margin-top:24px">${tagPill('sparkles', 'Nästa steg')}</div>
    ${nextCard({ title: 'Det du missade i provet', meta: '10 frågor · ca 8 min', why: 'Flest i Fordonskännedom. Vi tar dem nu, medan provet är färskt.' })}
    <div style="margin-top:24px">${tagPill('calendar', 'Dina 10 dagar')}</div>
    ${days()}
    <div class="facts" style="margin-top:16px"><div class="fact"><span class="ic">${icon('flag', 18, 'var(--accent)')}</span>
      <p><b>7 gånger av 10</b> klarar du provet just nu. Bocken på ditt kort tänds vid 9 av 10.</p></div></div>
  </div>`;
};

// ---------------------------------------------------------------- the first session's result and the pass

// Elin's first session was the check of her level: 20 questions from all five areas. Its result shows
// what her own answers say, and her plan to the test day. It is free, with or without an account.
const resultElin = () => {
  const who = LEARNERS.elin;
  const AREAS = [['Miljö', 0.9], ['Trafiksäkerhet', 0.76], ['Personliga förutsättningar', 0.72], ['Fordonskännedom', 0.66], ['Trafikregler', 0.5, true]];
  const areas = AREAS.map(([name, share, most]) => `<div class="area${most ? ' most' : ''}"><span class="an">${name}</span>
      <span class="bar"><i style="width:${n(share * 100)}%"></i><b style="left:calc(${n((PASS / OF) * 100)}% - 1.25px)"></b></span></div>`).join('');
  return `<div class="content">
    <div class="display">Här står du</div>${homeRing(cardOf(who), { score: 44, low: 37, high: 51 })}
    <p class="body intro">20 frågor räckte för en första bild. Om provet vore idag fick du troligen <b>44&nbsp;av&nbsp;65</b>.</p>
    <div style="margin-top:20px">${tagPill('chart-no-axes-column', 'Dina fem områden')}</div>
    <div class="areas">${areas}</div>
    <div class="facts" style="margin-top:18px">
      <div class="fact"><span class="ic">${icon('sparkles', 18, 'var(--accent)')}</span><p><b>Mest att vinna i Trafikregler,</b> och två regler där du kunde svaret i en fråga men inte i en annan.</p></div>
    </div>
    <div class="plan">${icon('calendar', 22, 'var(--accent)')}<p><b>Din plan till 5 februari</b>15 minuter om dagen. Då är du kortklar runt 20 januari.</p></div>
  </div>`;
};

// The pass sheet, over the result when the learner has no pass. The pass that lasts until the test day
// is chosen, and no pass renews (D-016). The prices come from the pricing session.
const passSheet = () => {
  const choice = (what, until, price, on, fits) => `<div class="choice${on ? ' on' : ''}">
      <div class="what"><b>${what}${fits ? '<span class="fits">Passar ditt prov</span>' : ''}</b><span>${until}</span></div>
      <span class="price">${price}</span>${on ? icon('check', 22, 'var(--accent)') : ''}</div>`;
  const get = text => `<div>${icon('check', 16, 'var(--correct)', 2.5)}<span>${text}</span></div>`;
  return `<div class="dim"></div><div class="sheetbox" style="height:600px"><div class="handle"></div><div class="in">
      <div class="h">Följ planen till provet</div>
      <p class="body intro">Välj hur länge passet ska gälla. Det förnyas inte av sig självt.</p>
      <div class="choices">
        ${choice('Till provet', '7 veckor, till 6 februari', '– kr', true, true)}
        ${choice('1 månad', 'Till 20 januari', '– kr')}
        ${choice('1 vecka', 'Till 27 december', '– kr')}
      </div>
      <div class="gets">${get('Din plan och nästa steg varje dag')}${get('Alla frågor och hela prov')}${get('Klarargaranti när du följer planen')}</div>
    </div></div>`;
};

const HOME = {
  noah: () => phone({ pages: [[homeNoah(), 0]], back: 0, foot: homeFoot('Starta första passet', 'Idag 0 av 15 min') }).replace('<div class="gb">', `${settingsButton}<div class="gb">`),
  elin: () => phone({ pages: [[homeElin(), 0]], back: 0, foot: homeFoot('Starta passet', 'Idag 0 av 15 min') }).replace('<div class="gb">', `${settingsButton}<div class="gb">`),
  amina: () => phone({ pages: [[homeAmina(), 0]], back: 0, foot: homeFoot('Starta passet', 'Idag 50 av 60 min') }).replace('<div class="gb">', `${settingsButton}<div class="gb">`),
  result: () => phone({ pages: [[resultElin(), 0]], back: 0, foot: { labels: [['Följ planen', 1]], quiet: [['centre', 1, 0, 'Inte nu']] } }),
  pass: () => phone({ pages: [[resultElin(), 0]], back: 0, foot: null }).replace(/(<div class="gb"><\/div>)/, `${passSheet()}$1`)
    .replace(/<\/div>\s*$/, `${footer({ labels: [['Köp passet', 1]], quiet: [['centre', 1, 0, 'Inte nu']] })}</div>`),
};
