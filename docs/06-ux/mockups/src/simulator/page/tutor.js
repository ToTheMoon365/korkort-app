// What the learner sees of the teacher: the words in the bubble with the exit to take, the blinkers and
// the pedal, and what the teacher saw when the lesson is over.

/** The roundabout as a small drawing, with the way that the teacher asks for. */
export function drawing(plan, to) {
  const RING = 9.4,
    SIDE = 2.1,
    f = (n) => n.toFixed(1),
    at = ({ a }, d, v) =>
      `${f(22 + Math.cos(a) * d - Math.sin(a) * v)} ${f(22 - Math.sin(a) * d - Math.cos(a) * v)}`,
    round = (a) => `${f(22 + Math.cos(a) * RING)} ${f(22 - Math.sin(a) * RING)}`,
    from = plan.arms.find((q) => q.name === 'S'),
    out = plan.arms.find((q) => q.name === to),
    bend = 0.42,
    turn = (((out.a - bend - from.a - bend) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI) || 0.01,
    first = from.a + bend;
  return `<svg viewBox="0 0 44 44" aria-hidden="true"><g class="roads"><circle cx="22" cy="22" r="${RING}"/>${plan.arms.map((q) => `<path d="M${at(q, RING, 0)}L${at(q, 21.5, 0)}"/>`).join('')}</g><path class="way" d="M${at(from, 21, SIDE)}L${at(from, RING + 4.5, SIDE)}Q${at(from, RING + 1, SIDE)} ${round(first)}A${RING} ${RING} 0 ${turn > Math.PI ? 1 : 0} 0 ${round(first + turn)}Q${at(out, RING + 1, -SIDE)} ${at(out, RING + 4.5, -SIDE)}L${at(out, 16.5, -SIDE)}"/><path class="tip" d="M${at(out, 15.6, -SIDE - 3.7)}L${at(out, 21.6, -SIDE)}L${at(out, 15.6, -SIDE + 3.7)}Z"/></svg>`;
}

/** The blinking arrow that every car has. */
export const ARROW = (side) =>
  `<svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true"${side > 0 ? ' style="transform:scaleX(-1)"' : ''}><path d="M4.5 17L16 6.200a1.200 1.200 0 0 1 2 .9v5h9.300a1.800 1.800 0 0 1 1.800 1.800v6.200a1.800 1.800 0 0 1-1.800 1.800H18v5a1.200 1.200 0 0 1-2 .9z" fill="currentColor"/></svg>`;

export class Tutor {
  constructor(app, { wait, sound }) {
    const $ = (q) => app.querySelector(q);
    Object.assign(this, { wait, sound, bubble: $('.tutor'), pedal: $('.pedal') });
    this.arrows = [-1, 1].map((side) => [side, $(`[data-blink="${side}"]`)]);
    for (const [side, el] of this.arrows) el.innerHTML = ARROW(side);
  }
  /** A lesson begins, and the teacher asks for an exit. */
  begin(lesson) {
    this.lesson = lesson;
    this.text = lesson.task;
    this.to = null;
    this.lit = false;
    this.write('task');
    this.sound.say(lesson.task);
    this.task = lesson.task;
  }
  write(tone) {
    this.bubble.dataset.tone = tone;
    this.bubble.querySelector('b').textContent = this.text;
  }
  /** One picture: what the teacher says now, and which of the lamps are lit. */
  show(clock) {
    const { lesson: L } = this,
      line = L.line || { id: 'task', tone: 'task', text: L.task },
      lit = (clock * 1.45) % 1 < 0.52;
    if (L.to !== this.to) {
      this.to = L.to;
      this.bubble.querySelector('i').innerHTML = drawing(L.plan, L.to);
    }
    if (line.text !== this.text) {
      this.text = line.text;
      this.bubble.classList.add('turns');
      this.wait(110).then(() => {
        this.write(line.tone);
        this.bubble.classList.remove('turns');
      });
      // What is still asked for is not said once more when a tip has been heard.
      if (line.tone !== 'task' || line.text !== this.task) this.sound.say(line.text);
      if (line.id === 'task') this.task = line.text;
    }
    // The control that the words are about has a ring round it.
    const about = { signal: 1, early: 1, lane: L.lane ? -1 : 1 }[line.id],
      asks = (side) => about === side && (L.signal !== side || line.id === 'early');
    for (const [side, el] of this.arrows) {
      el.classList.toggle('on', L.signal === side);
      el.classList.toggle('lit', L.signal === side && lit);
      el.classList.toggle('about', asks(side));
      el.setAttribute('aria-pressed', L.signal === side);
    }
    if (L.signal && lit !== this.lit) this.sound.tick(lit);
    this.lit = lit;
    this.pedal.classList.toggle('down', L.press);
    this.pedal.classList.toggle('about', line.id === 'flow');
  }
}

const MARK = {
    miss: '<circle cx="12" cy="12" r="12" fill="#b42318"/><path d="M8.300 8.300l7.400 7.400M15.700 8.300l-7.400 7.400" stroke="#fff" stroke-width="2.400" stroke-linecap="round"/>',
    help: '<circle cx="12" cy="12" r="12" fill="#b45309"/><path d="M12 6.400v6.800" stroke="#fff" stroke-width="2.600" stroke-linecap="round"/><circle cx="12" cy="17.300" r="1.600" fill="#fff"/>',
    good: '<circle cx="12" cy="12" r="12" fill="#166534"/><path d="M7.200 12.500l3.200 3.200 6.400-6.900" fill="none" stroke="#fff" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  /** A round mark of a grade, which says it with its shape as well as its colour. */
  graded = (grade) =>
    `<svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">${MARK[grade]}</svg>`,
  AGAIN =
    '<svg class="play" width="40" height="40" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="20"/><path d="M16 13.400a1 1 0 0 1 1.500-.87l10 6.100a1.100 1.100 0 0 1 0 1.900l-10 6.100A1 1 0 0 1 16 25.800z"/></svg>';

/**
 * What the sheet says when the lesson is over. What was not so good comes first, with the law and a tap that
 * shows the moment again, and what went well stands together in one line.
 */
export function result(lesson) {
  const rows = lesson.rows(),
    stopped = lesson.done === 'stopped',
    // That one came out where one should is seen, so it is said only when it took a lap more.
    good = rows.filter((q) => q.grade === 'good' && q.id !== 'exit'),
    rest = rows
      .filter((q) => q.grade !== 'good' && (!stopped || q.grade === 'miss'))
      .sort((a, b) => (b.grade === 'miss') - (a.grade === 'miss')),
    miss = rest.some((q) => q.grade === 'miss'),
    say = (id) => rows.find((q) => q.id === id)?.text || '';
  return {
    rest,
    right: !miss,
    verdict: miss ? 'bad' : rest.length ? 'help' : 'good',
    title: stopped
      ? 'Jag bromsade'
      : miss
        ? 'Inte riktigt'
        : rest.length
          ? 'Bra, med lite hjälp'
          : 'Bra kört',
    text: rest.length
      ? ''
      : [
          say(lesson.moved || lesson.turned ? 'lane' : 'yield'),
          say(lesson.laps ? 'exit' : 'signal'),
        ],
    more: `<div class="seen">${rest
      .map(
        (q, i) =>
          `<button data-see="${i}" aria-label="${q.text} Se det igen">${graded(q.grade)}<span>${q.text}${q.law ? `<small>Trafikförordningen <b>${q.law}</b></small>` : ''}</span>${AGAIN}</button>`,
      )
      .join('')}</div>`,
    well: stopped
      ? ''
      : `<div class="well">${good.map((q) => `<span>${graded('good')}${q.title}</span>`).join('')}</div>`,
    rules: rows
      .filter((q) => q.id !== 'exit' || q.grade !== 'good')
      .map(({ id, title, grade }) => ({ id, title, grade })),
  };
}
export { graded };
