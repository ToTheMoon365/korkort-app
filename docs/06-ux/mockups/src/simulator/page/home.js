// The page of the simulator (S34): a card that is a window into the world, the two ways to ask for a
// scene of one's own, the three kinds with the learner's numbers, and the learner's own scenes.
import { KINDS, LEARNERS, SITUATIONS } from './cards.js';
import { mix } from './flat.js';

export const picture = (name) => `cards/${name}.webp`;
/** The situation of a kind that is free. */
const free = (kind) => SITUATIONS.find((q) => q.kind === kind);
const CHEVRON =
    '<svg class="go" width="20" height="20" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>',
  BACK =
    '<svg width="24" height="24" viewBox="0 0 24 24"><path d="M19 12H5M11.500 5.500L5 12l6.500 6.500"/></svg>',
  CHECK = '<path d="M7.600 12.400l3 3 5.800-6.200" fill="none" stroke-width="2.400"/>',
  LOCK =
    '<path d="M8.400 11.200h7.200v5.200H8.400z" fill="#fff" stroke-width="1"/><path d="M9.900 11V9.200a2.100 2.100 0 0 1 4.200 0V11" fill="none" stroke-width="1.600"/>';
/** A round mark that sits on the corner of a picture: a check, or a lock. */
export const mark = (kind) =>
  `<i class="mark ${kind}"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="12"/><circle cx="12" cy="12" r="10"/>${kind === 'done' ? CHECK : LOCK}</svg></i>`;
/** What the card says over its question, by why the app chose it. */
const REASON = {
  first: 'Börja här',
  day: 'Dagens situation',
  next: 'Nästa situation',
  again: 'Att öva igen',
};

export class Home {
  constructor(el, name, ways = ['ask', 'road']) {
    this.el = el;
    // The ways to a scene of one's own that are built. One alone takes the whole row.
    this.ways = ways;
    this.me = structuredClone(LEARNERS[name] || LEARNERS.elin);
    // How many minutes the learner has studied today.
    this.today = this.me.first ? 0 : 7;
    this.reason = this.me.first ? 'first' : 'day';
    this.sit = SITUATIONS[0];
    // What has been answered, what of it was right, and the last situation of each kind.
    this.used = new Set();
    this.done = new Set();
    this.seen = {};
    this.draw();
  }
  $(q) {
    return this.el.querySelector(q);
  }
  get total() {
    return Object.values(KINDS).reduce((n, k) => n + k.all, 0);
  }
  /** Whether a situation needs Hela vägen. In the free version one of each kind is open. */
  locked(sit) {
    return Boolean(this.me.free) && free(sit.kind) !== sit;
  }
  draw() {
    const { me } = this,
      count = Object.values(me.solved).reduce((a, b) => a + b, 0),
      kind = ([id, k]) => `<button class="kind" data-kind="${id}">
        <span class="art"><img src="${picture(k.picture)}" alt=""></span>
        <span class="txt"><b>${k.title}</b>${this.meter(id)}</span>${CHEVRON}</button>`,
      own = (q, i) =>
        `<button class="mine" data-own="${i}"><img src="${picture(q.picture)}" alt=""><b>${q.title}</b></button>`,
      WAYS = {
        ask: `<button class="way" data-do="asking"><span class="pic"><img src="${picture('ask')}" alt=""><q>Hur funkar<br>en rondell?</q></span><b>Fråga simulatorn</b></button>`,
        road: `<button class="way" data-do="road"><span class="pic"><img src="${picture('road')}" alt=""></span><b>Kör din väg</b></button>`,
      },
      ways = this.ways.map((q) => WAYS[q]);
    this.el.innerHTML = `<div class="scroll"><div class="page">
      <h1 class="ptitle">Du väljer, bilarna kör</h1>
      <p class="psub">En situation tar en minut.<br>Sedan ser du vad som hände och varför.</p>
      <div class="first"><i class="win"></i><button class="hero" data-do="begin">
        <span class="pic"><img class="still" src="${picture(this.sit.id)}" alt="">${mark('done')}${mark('lock')}</span>
        <span class="words"><small></small><b></b><span></span></span></button></div>
      ${
        me.free
          ? `<button class="unlock" data-do="lock"><i><svg viewBox="0 0 24 24"><rect x="4.500" y="10.500" width="15" height="10" rx="2.500"/><path d="M8 10.500V7.200a4 4 0 0 1 8 0v3.300"/></svg></i><span class="txt"><b>Lås upp alla ${this.total} situationer</b><span>En av varje sort är fri att prova</span></span>${CHEVRON}</button>`
          : ''
      }
      ${ways.length ? `<div class="ways${ways.length === 1 ? ' one' : ''}">${ways.join('')}</div>` : ''}
      <section class="card"><h2>Situationerna${me.free ? '' : `<span class="sum">${count} av ${this.total}</span>`}</h2>${Object.entries(KINDS).map(kind).join('<hr>')}</section>
      ${me.own.length ? `<section class="card"><h2>Dina scener</h2><div class="grid">${me.own.map(own).join('')}</div></section>` : ''}
      ${me.talks ? `<button class="card coach" data-do="coach"><img src="cards/coach.svg" alt=""><span class="txt"><b>AI-coachen</b><span>${me.talks} samtal om situationer</span></span>${CHEVRON}</button>` : ''}
    </div></div>
    <div class="head"><button class="back" data-do="back" aria-label="Tillbaka">${BACK}</button><span class="tag">Simulator</span></div>
    <div class="low"><button class="btn" data-do="begin">Börja</button></div>`;
    this.words();
    const scroll = this.$('.scroll');
    scroll.addEventListener(
      'scroll',
      () => this.$('.head').classList.toggle('over', scroll.scrollTop > 6),
      { passive: true },
    );
  }
  /** How many of a kind the learner has solved, or what is free of it. */
  meter(id) {
    const { all } = KINDS[id],
      n = this.me.solved[id];
    if (this.me.free) return `<span class="line">1 av ${all} är fri</span>`;
    return `<span class="meter"><i class="track"><i style="width:${(n / all) * 100}%"></i></i><em class="${n === all ? 'all' : ''}">${n} av ${all}</em></span>`;
  }
  /** The words of the card: why the app chose this situation, what it asks, and where it is. */
  words() {
    const el = this.$('.words'),
      { sit } = this;
    el.children[0].textContent = REASON[this.reason];
    el.children[1].textContent = KINDS[sit.kind].title;
    el.children[2].textContent = sit.line;
    // A lock on the card says what the row about the lock says, so the row gives way to it.
    const locked = this.locked(sit);
    this.$('.hero').classList.toggle('locked', locked);
    this.$('.unlock')?.classList.toggle('gone', locked);
    this.$('.low .btn').textContent = locked ? 'Lås upp' : 'Börja';
  }
  /** Where the window is on the screen. */
  window() {
    const r = this.$('.win').getBoundingClientRect(),
      o = this.el.getBoundingClientRect();
    return { left: r.left - o.left, top: r.top - o.top, width: r.width, height: r.height };
  }
  /** The window as it opens: 0 is its place in the card, and 1 the whole screen. */
  hole(k, r) {
    const { clientWidth: W, clientHeight: H } = this.el;
    if (k <= 0) {
      this.el.style.clipPath = '';
      return;
    }
    const l = mix(r.left, 0, k),
      t = mix(r.top, 0, k),
      e = mix(r.left + r.width, W, k),
      b = mix(r.top + r.height, H, k),
      up = mix(24, 0, k),
      low = Math.sin(Math.PI * Math.min(1, k * 1.02)) * 26,
      f = (n) => n.toFixed(2),
      arc = (q, x, y) => `A${f(q)} ${f(q)} 0 0 1 ${f(x)} ${f(y)}`;
    this.el.style.clipPath = `path(evenodd, "M0 0H${W}V${H}H0Z M${f(l + up)} ${f(t)}H${f(e - up)}${arc(up, e, t + up)}V${f(b - low)}${arc(low, e - low, b)}H${f(l + low)}${arc(low, l, b - low)}V${f(t + up)}${arc(up, l + up, t)}Z")`;
  }
  /** Shows the still picture in the window, or lets the world be seen through it. */
  still(on) {
    this.$('.hero').classList.toggle('live', !on);
  }
  /** Counts the first answer to a situation. The card moves on only from its own. */
  played(sit, right) {
    const { solved } = this.me,
      { kind } = sit;
    if (right && solved[kind] < KINDS[kind].all) solved[kind] += 1;
    if (right) this.done.add(sit);
    this.used.add(sit);
    this.seen[kind] = sit;
    if (sit === this.sit) this.after = { right };
  }
  /**
   * What a kind opens: the one that is free in the free version. Otherwise the situation of the card if it
   * is of that kind, or the next one.
   */
  of(kind) {
    if (this.me.free) return free(kind);
    if (this.sit.kind === kind) return this.sit;
    const list = SITUATIONS.filter((q) => q.kind === kind);
    return list[(list.indexOf(this.seen[kind]) + 1) % list.length];
  }
  /**
   * What comes after a situation: the same rule in a new picture if it was missed, or something new. The
   * free version goes through its three, and then shows what Hela vägen has.
   */
  next(sit, right) {
    const at = SITUATIONS.indexOf(sit),
      list = SITUATIONS.map((_, i) => SITUATIONS[(at + 1 + i) % SITUATIONS.length]);
    if (this.me.free)
      return (
        list.find((q) => !this.locked(q) && !this.used.has(q)) || list.find((q) => this.locked(q))
      );
    if (!right) return list.find((q) => q.kind === sit.kind);
    return list.find((q) => !this.done.has(q)) || list[0];
  }
  /** The numbers follow what the learner has just done. */
  count() {
    const { solved } = this.me;
    if (this.redraw) {
      this.redraw = false;
      this.draw();
      this.still(false);
      return;
    }
    if (this.me.free) return;
    let sum = 0;
    for (const [id, { all }] of Object.entries(KINDS)) {
      sum += solved[id];
      const row = this.$(`[data-kind=${id}]`);
      row.querySelector('.track i').style.width = `${(solved[id] / all) * 100}%`;
      const n = row.querySelector('em');
      n.textContent = `${solved[id]} av ${all}`;
      n.classList.toggle('all', solved[id] === all);
    }
    this.$('.sum').textContent = `${sum} av ${this.total}`;
  }
  /** The card turns to the next situation, after a check on the one that is done. */
  async turn(wait) {
    const { right } = this.after,
      hero = this.$('.hero'),
      still = this.$('.still');
    this.after = null;
    this.count();
    if (right) {
      hero.classList.add('done');
      await wait(1150);
    }
    this.reason = right || this.me.free ? 'next' : 'again';
    this.sit = this.next(this.sit, right);
    still.src = picture(this.sit.id);
    await still.decode().catch(() => {});
    hero.classList.add('turns');
    this.still(true);
    await wait(230);
    hero.classList.remove('done');
    this.words();
    hero.classList.remove('turns');
    await wait(260);
  }
  /** A scene that the learner asked for stays, first among the learner's own. */
  keep(ask, title, src) {
    const own = this.me.own.filter((q) => q.ask !== ask || q.light || q.weather);
    this.me.own = [{ ask, title, picture: src }, ...own].slice(0, 6);
    this.redraw = true;
  }
  /** Brings the card into view again, so that its window can open. */
  async up(wait) {
    const el = this.$('.scroll');
    if (el.scrollTop < 60) return;
    el.scrollTo({ top: 0, behavior: 'smooth' });
    for (let i = 0; i < 40 && el.scrollTop > 1; i++) await wait(16);
  }
}
