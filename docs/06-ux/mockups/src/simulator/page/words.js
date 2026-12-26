// The small parts that the sheet of a scene is made of: the law with the coach and the report beside it, the
// order with its reasons, the four things that decide the way to a stop, and that way as a bar.
// The icons are of Lucide (ISC License, as in ../ux/icons.js), like those of the app.
const line = (d, size, wide = 2) =>
    `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${wide}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`,
  SCALE =
    '<path d="M12 3v18"/><path d="m19 8 3 8a5 5 0 0 1-6 0zV7"/><path d="M3 7h1a17 17 0 0 0 8-2 17 17 0 0 0 8 2h1"/><path d="m5 8 3 8a5 5 0 0 1-6 0zV7"/><path d="M7 21h10"/>',
  FLAG =
    '<path d="M4 22V4a1 1 0 0 1 .4-.8A6 6 0 0 1 8 2c3 0 5 2 7.333 2q2 0 3.067-.8A1 1 0 0 1 20 4v10a1 1 0 0 1-.4.8A6 6 0 0 1 16 16c-3 0-5-2-8-2a6 6 0 0 0-4 1.528"/>';
export const scales = (size, wide) => line(SCALE, size, wide);

/** Several sections in a row: "3 kap. 19 § och 24 §". */
export const sections = (laws) =>
  laws
    .map((q, i) => (i && q.split('. ')[0] === laws[0].split('. ')[0] ? q.split('. ')[1] : q))
    .join(' och ');
/**
 * The last row before the buttons: what the answer rests on, which opens its wording, or what went well.
 * The coach, who knows the situation, and the report of an error stand beside it.
 */
export const aid = (laws, instead = '') =>
  `<div class="aid">${
    laws.length
      ? `<button class="cite" data-law="${laws.join('|')}">${scales(18)}<span>Trafikförordningen<b>${sections(laws)}</b></span></button>`
      : `<div class="cite">${instead}</div>`
  }<button class="tool" data-do="coach" aria-label="Fråga AI-coachen"><img src="cards/coach.svg" alt=""></button><button class="tool" data-do="report" aria-label="Rapportera fel">${line(FLAG, 19)}</button></div>`;

/** The right order, one row for each: its number, as over the scene, and why. */
export const ordered = (reasons) =>
  `<ol class="order">${reasons.map((text, i) => `<li><i>${i + 1}</i>${text}</li>`).join('')}</ol>`;
/** The same choice as a list, for who does not see the scene or has asked for less motion. */
export const listed = (users, picked, heads, big) =>
  `<div class="listed">${users
    .map((u) => {
      const n = picked.indexOf(u.id) + 1;
      return `<button data-pick="${u.id}" aria-pressed="${n > 0}" class="${n ? 'on' : ''}"><i>${n || ''}</i><span><b>${big(u)}</b>${heads(u)}</span></button>`;
    })
    .join('')}</div>`;

/** What decides whether the car stops in time: each thing with its choices, and what it is called. */
export const FACTS = {
  speed: ['Fart', { 30: '30 km/h', 40: '40 km/h', 50: '50 km/h' }],
  road: ['Väg', { dry: 'Torr', rain: 'Våt', snow: 'Snö' }],
  light: ['Ljus', { day: 'Dag', night: 'Mörker' }],
  driver: ['Förare', { fit: 'Pigg', tired: 'Trött', phone: 'Mobil' }],
};
/** The four things in a row, to read or to change. The choices of the one that is open stand under them. */
export const facts = (o, open = null) => {
  const tag = open === null ? 'div' : 'button';
  return `<div class="facts">${Object.entries(FACTS)
    .map(
      ([key, [name, words]]) =>
        `<${tag}${tag === 'button' ? ` data-fact="${key}" class="${key === open ? 'on' : ''}"` : ''}><small>${name}</small><b>${words[o[key]]}</b></${tag}>`,
    )
    .join('')}</div>${
    open
      ? `<div class="pick change">${Object.entries(FACTS[open][1])
          .map(
            ([value, word]) =>
              `<button data-set="${open}:${value}" class="${String(o[open]) === value ? 'on' : ''}">${word}</button>`,
          )
          .join('')}</div>`
      : ''
  }`;
};
/** The way to a stop as a bar: before the child is seen, before the foot brakes, and to a stop. */
export const meter = ({ late, react, brake, need, o: { gap } }) => {
  const top = Math.max(need, gap) * 1.06,
    p = (m) => `${(m / top) * 100}%`,
    part = (kind, m) => (m > 0.4 ? `<i class="${kind}" style="width:${p(m)}"></i>` : ''),
    key = (kind, text, m) =>
      m > 0.4 ? `<span><i class="${kind}"></i>${text} ${Math.round(m)} m</span>` : '';
  return `<div class="meter"><div class="bar">${part('dark', late)}${part('react', react)}${part('brake', brake)}<s style="left:${p(gap)}"></s></div><div class="key">${key('dark', 'Syns inte', late)}${key('react', 'Reaktion', react)}${key('brake', 'Bromsning', brake)}${key('kid', 'Barnet', gap)}</div></div>`;
};
