// Someone who drives a lesson by the book, or with a mistake of their own. The tools take lessons with
// them, and they drive in the films. `how` is what one does in another way than the book.
export class Learner {
  constructor(lesson, how = {}) {
    Object.assign(this, {
      lesson,
      how,
      halt: 0,
      dreamt: 0,
      free: 0,
      n: 0,
      who: null,
      beside: null,
    });
  }
  /** Looks, and moves the hands and the foot. Once for each step of the traffic. */
  act() {
    const { lesson: L, how } = this,
      { me, T } = L,
      { late = 1.4, first = 19, exit = 12, wait = 0.35, over = 0, stop = 0, mute = 0 } = how,
      side = L.lane ? -1 : 1,
      fits = L.fits(L.to, L.lane),
      out = how.takes ? L.exits[how.takes] : L.to;
    // The blinkers. Who has someone beside lets them go before.
    this.beside = L.held;
    if (L.where === 'in') {
      if (!fits && !L.wish && !me.over && L.t > late && L.toLine() > 9 && !how.stays) {
        this.beside = !how.blind && L.beside(L.lane + side);
        if (!this.beside) L.blink(side);
      }
      if (fits && out === L.exits[0] && !me.over && L.signal !== 1 && L.toLine() < first && !mute)
        L.blink(1);
    } else this.beside = null;
    if (L.where === 'ring' && L.signal !== 1 && L.laps >= mute) {
      const next = L.next();
      if (next.to === out && next.left < exit) L.blink(1);
    }
    // The foot: it lets go in time for who is in the way, and waits a moment before it drives off.
    const nose = me.s + me.size.front,
      gate = me.mine.filter((g) => g.at + over > nose - 0.1).sort((a, b) => a.at - b.at)[0],
      left = gate ? gate.at + over - nose : 99;
    if (this.n++ % 3 === 0) this.who = gate && !how.blind ? T.free(me, gate) : null;
    this.free = this.who ? 0 : this.free + 1 / 60;
    let press = left > (me.v * me.v) / 8.4 + 1.5 || (!this.who && (me.v > 1.2 || this.free > wait));
    if (this.beside && me.v > 4.5) press = false;
    if (how.blind) press = true;
    if (stop && L.where === 'ring' && this.halt < stop) {
      press = false;
      if (me.v < 0.1) this.halt += 1 / 60;
    }
    if (how.dreams && L.where === 'in' && gate?.kind === 'ring' && left < 2)
      if (this.dreamt < how.dreams) {
        press = false;
        if (me.v < 0.1 && !this.who) this.dreamt += 1 / 60;
      }
    L.drive(press);
  }
}
