// What Prov's design could give the pages already built: a proposal of 2026-12-23, after the PO asked for ideas
// that lift the other pages too, such as the words, the order and the presentation. Each page stands as it is
// drawn today over the same page with the proposals, and a number marks each change. Loads after exam.js.

const numbered = (html, find, k, x = 1, y = 0) => { if (!html.includes(find)) throw new Error(`No ${find}`); return html.replace(find, find.replace(/^<(\w+)/, `<$1 data-mark="${k}" data-mx="${x}" data-my="${y}"`)); };
const swap = (html, from, to) => { if (!html.includes(from)) throw new Error(`No ${from}`); return html.split(from).join(to); };

// S43 Övning: a sentence on each row, the stretch that is missing on every bar, one word for the pass mark, and a
// button that names what it starts.
const boostShare = ([area, share]) => `<div class="srow"><div class="sline"><span class="sn">${AREA[area].name}</span>${chev(18)}</div>
    <div class="smeter">${goalBar(share, PASS, { track: '#efe9df', h: 8 })}<b style="color:${meaningOf(share).ink}">${percent(share)}</b></div></div>`;
const boostAreas = shares => `<div class="hcard white prchart">${cardHead('Dina områden', true)}${weakestFirst(shares).map(boostShare).join('')}</div>`;
const boostHero = prHero({ label: 'Öva härnäst', title: AREA.rules.name, meter: goalBar(ELIN_SHARES.rules, PASS), figure: percent(ELIN_SHARES.rules),
  figColour: FLAG.gap.ink, line: rowsOf('Ditt svagaste område.', `Godkänt är ${percent(PASS)}.`), art: practiceIcon2(56) });
const boostPage = to => {
  let html = practiceScreen(`${boostHero}${boostAreas(ELIN_SHARES)}${moreWays({ mistakes: 14, saved: 6 })}`, { button: 'Öva Trafikregler', to });
  html = swap(html, PR_TITLE, heading('Öva inför provet', rowsOf(`${BANK} frågor i fem områden.`, 'Appen väljer nästa fråga efter dina svar.')));
  return swap(html, 'Mina fel', 'Dina fel');
};
// Din plan as the app has it since D-162: its drawing is older, so the button moves to where every page has it.
const builtPlan = () => swap(swap(PLAN_VIEW.elin(), footer({ labels: [['Börja', 1]] }), footOf('Börja')), '<div class="footfade"></div>', '<div class="footfade low"></div>');
const BOOST_VIEW = {
  practice: () => {
    let html = boostPage('');
    html = numbered(html, '<div class="psub">', 1, 0.68, 0.26);
    html = numbered(html, '<div class="hmeter">', 2, 0.52, 0.06);
    html = numbered(html, '<div class="hline">', 3, 0.56, 0.78);
    return numbered(html, '<div class="btn">', 4, 0.86, 0.5);
  },
  practiceEnd: () => {
    let html = boostPage('end');
    html = numbered(html, '<div class="smeter">', 2, 0.61, -0.62);
    return html.replace('<div class="name">Dina fel</div>', '<div class="name"><span data-mark="5" data-mx="1.3" data-my=".5">Dina fel</span></div>');
  },
  home: () => {
    let html = NEXT_VIEW.elin();
    html = swap(html, 'gräns 52', '<span data-mark="3" data-mx="1.24" data-my=".5">godkänt 52</span>');
    return html;
  },
  plan: () => {
    const g = greenAt(ELIN.share);
    const html = swap(builtPlan(), PHASES[1][1], `<span style="display:inline-block" data-mark="1" data-mx="1.12" data-my=".5">${rowsOf('Ett moment i taget,', 'ditt svagaste område först.')}</span>`);
    return swap(html, '<div class="ptitle">Provet 5 februari</div>', `<div class="headleaf" data-mark="6" data-mx="0" data-my=".1">${dayLeaf(5, 52, g)}</div><div class="ptitle">Provet 5 februari</div>`);
  },
  answer: () => {
    let html = PRACTICE_VIEW.wrong().split(' tap" data-tx=".78').join('');
    html = swap(html, icon('flag', 16, 'var(--muted)', 2), icon('message-circle-exclamation-point', 17, 'var(--muted)', 2));
    return numbered(html, '<span class="reportlink">', 7, -0.2, 0.5);
  },
};
const TODAY_VIEW = { practice: PRACTICE_VIEW.elin, practiceEnd: PRACTICE_VIEW.elinEnd, home: () => NEXT_VIEW.elin(), plan: builtPlan,
  answer: () => PRACTICE_VIEW.wrong().split(' tap" data-tx=".78').join('') };
// After the sheet is drawn, a number stands at each change.
const placeMarks = () => document.querySelectorAll('.frame').forEach(frame => {
  frame.querySelectorAll('.mknum').forEach(dot => dot.remove());
  const box = frame.getBoundingClientRect();
  frame.querySelectorAll('[data-mark]').forEach(el => {
    const r = el.getBoundingClientRect();
    frame.insertAdjacentHTML('beforeend', `<div class="mknum" style="left:${n(r.left - box.left + r.width * +el.dataset.mx)}px;top:${n(r.top - box.top + r.height * +el.dataset.my)}px">${el.dataset.mark}</div>`);
  });
});
