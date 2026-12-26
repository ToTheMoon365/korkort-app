// The end of a round (S44), in the pattern of the other parts: how many were right at the first try, how
// far the learner has come, the rules of the round with how each one stands, and Din plan.
import { KINDS } from './cards.js';
import { picture } from './home.js';

const CHEVRON =
    '<svg class="go" width="20" height="20" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>',
  CROSS =
    '<svg width="22" height="22" viewBox="0 0 24 24" stroke-width="2.200"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  STATES = {
    understood: ['#16a34a', 1],
    partly: ['#d26a0c', 0.5],
    not: ['#c9372c', 0.25],
  };
/** How well something is known, as in Teorikunskap: a circle that fills. */
const state = (name) => {
  const [colour, fill] = STATES[name],
    a = 2 * Math.PI * fill - Math.PI / 2,
    [x, y] = [12 + 9.6 * Math.cos(a), 12 + 9.6 * Math.sin(a)];
  return `<svg class="state" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="#fff" stroke="none"/><circle cx="12" cy="12" r="9.600" fill="${fill === 1 ? colour : '#fff'}" stroke="${colour}" stroke-width="2.200"/>${fill < 1 ? `<path d="M12 12V2.400A9.600 9.600 0 0 1 ${x.toFixed(1)} ${y.toFixed(1)}Z" fill="${colour}" stroke="none"/>` : ''}</svg>`;
};
const NUMBERS = ['Noll', 'En', 'Två', 'Tre', 'Fyra', 'Fem'];

/** What a row says of a rule: that it comes again, or how it went. */
function went({ state: s, good, help, miss }) {
  if (s === 'not') return 'Läs lektionen, 5 minuter';
  const times = good + help + miss;
  if (s === 'partly') return `Med hjälp ${help === 1 ? 'en gång' : `${help} gånger`}`;
  if (times === 1) return 'Rätt på första försöket';
  return times === 2 ? 'Rätt båda gångerna' : `Rätt alla ${NUMBERS[times].toLowerCase()} gångerna`;
}

/** The page. `solved` is how many of the kind the learner has solved now. */
export function ending(round, { solved, minutes, today }) {
  const { all } = KINDS[round.kind],
    n = round.first.length,
    { right, stands } = round,
    row = (art, name, line, act) =>
      `<button class="erow" data-do="${act}"><span class="art">${art}</span><span class="txt"><b>${name}</b><span>${line}</span></span>${CHEVRON}</button>`;
  return `<div class="scroll"><div class="page">
      <h1 class="ptitle">Omgången är klar</h1>
      <p class="psub">${NUMBERS[n]} ${n === 1 ? 'situation' : 'situationer'} på ${minutes} ${minutes === 1 ? 'minut' : 'minuter'}.</p>
      <div class="ehero"><div class="etop"><div><small>På första försöket</small><b>${right} av ${n} rätt</b></div><img src="cards/sim.svg" alt=""></div>
        <div class="meter"><i class="track"><i style="width:${(solved / all) * 100}%"></i></i><em>${solved} av ${all}</em></div>
        <p>Lösta situationer${right ? `, ${right} fler än förut` : ''}</p></div>
      <section class="card"><h2>Reglerna i omgången</h2>${stands
        .map((q) =>
          row(
            `<img src="${picture(q.sit.art || q.sit.id)}" alt="">${state(q.state)}`,
            q.title,
            went(q),
            'lesson',
          ),
        )
        .join('<hr>')}</section>
      <section class="card one">${row('<img src="cards/plan.svg" alt="">', 'Din plan', `Idag ${today} av 30 minuter`, 'plan')}</section>
    </div></div>
    <div class="head"><button class="back" data-do="done" aria-label="Stäng">${CROSS}</button><span class="tag">Simulator</span></div>
    <div class="low"><button class="more" data-do="five">Fem till</button><button class="btn" data-do="done">Klar</button></div>`;
}
