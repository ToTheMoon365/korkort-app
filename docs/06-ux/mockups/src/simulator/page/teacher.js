// The teacher beside the learner. It asks for an exit, sees what the learner does with the pedal and
// the blinkers among everyone else, says something in time, and remembers what it saw for the end. It
// draws nothing, so a test can take the lesson.
import { clamp } from './flat.js';
import { busy } from './flow.js';
import { Traffic, cornersOf, inRoundabout, poseOf, touch } from './traffic.js';

const STEP = 1 / 60,
  NTH = ['första', 'andra', 'tredje', 'fjärde', 'femte'],
  /** How hard someone has to brake for the learner: a little is only a tip, and more is a fault. */
  SLOWS = 1.5,
  BRAKES = 2.7,
  /** The brake under the learner's foot, and the one that the teacher has. */
  SOFT = 4.2,
  HARD = 6.8,
  /** How long one blinks before the car moves over to the lane beside, in seconds, and how fast one comes there. */
  SIGNALS = 1.4,
  EASY = 8.4,
  /** How near the line it is too late to change lanes, in metres. */
  SHUT = 8.5,
  /** How much the teacher says: only what is needed, what the learner forgets, or everything before it comes. */
  QUIET = 0,
  REMINDS = 1,
  GUIDES = 2;
/** What someone is called in the middle of a sentence. */
const called = (b) => b.name[0].toLowerCase() + b.name.slice(1);

export class Lesson {
  /**
   * `to` is the arm that the teacher asks for, and `lane` the lane that the learner comes in, which is the
   * right one as on any road, unless it is said. The one on the left is 0.
   */
  constructor(sc, { seed, to, lane, help = REMINDS }) {
    const { plan } = sc,
      exits = plan.exits('S'),
      last = plan.arms.find((q) => q.name === 'S').n - 1;
    Object.assign(this, { sc, plan, exits, last, help, to });
    this.asked = to;
    this.lane = lane ?? last;
    // Where the learner is: on the way in, in the ring or on the way out.
    this.where = 'in';
    this.t = 0;
    this.owed = 0;
    this.signal = 0;
    this.press = false;
    this.waited = 0;
    this.idle = 0;
    this.stood = 0;
    this.open = 0;
    this.laps = 0;
    this.heard = {};
    this.seen = {};
    this.events = [];
    this.frames = [];
    this.line = null;
    this.inside = new Set();
    const T = (this.T = new Traffic(
        busy(sc, plan, seed, {
          to,
          you: { way: this.approach(), by: this.by(), exits: 3 },
          other: this.fits(to, this.lane) ? null : 1 - this.lane,
        }),
      )),
      me = (this.me = T.by.you);
    me.mine = me.gates;
    me.gates = [];
    me.behind = me.mine[0].at + 0.3;
    me.foot = (_, u, a) => (this.brakes ? -HARD : this.press ? a : -SOFT);
    // Everyone who leaves the inner lane looks out for the learner too, whatever lane that is in.
    for (const b of T.users)
      for (const g of b.gates) if (g.kind === 'lane' && b !== me) g.to = [...g.to, 'you'];
    this.course(0);
  }
  /** Whether the arrows on the road let one take an exit from a lane: the right one for right and straight on. */
  fits(to, lane) {
    const n = this.exits.indexOf(to);
    return !this.last || (lane === this.last ? n <= 1 : n >= 1);
  }
  by(to = this.exits[0]) {
    const { n } = this.plan.arms.find((q) => q.name === to);
    return { lane: this.lane, ring: this.lane, out: Math.min(this.lane, n - 1) };
  }

  // -------------------------------------------------------------- where the car goes
  /** The angle on the ring where the front axle is. */
  angle() {
    const p = poseOf(this.me),
      f = this.me.size.axle[0];
    return Math.atan2(p.y + Math.sin(p.a) * f, p.x + Math.cos(p.a) * f);
  }
  /** The next exit that the car can still take, and how many metres are left to where it turns out. */
  next() {
    const { plan, lane } = this,
      r = plan.ringAt(this.last || plan.lanes > 1 ? lane : 0),
      at = this.angle();
    return this.exits
      .map((to) => ({ to, left: plan.ahead(to, at, lane) * r }))
      .filter((q) => q.left > 0.5)
      .sort((a, b) => a.left - b.left)[0];
  }
  /** The way in. It goes on round, unless the learner blinks to the right for the first exit. */
  approach() {
    const first = this.signal === 1 && !this.wish && this.lane === this.last,
      to = first ? this.exits[0] : this.exits[Math.min(2, this.exits.length - 1)];
    this.heads = to;
    return this.plan.way('S', to, this.by(to));
  }
  /** The way that the car takes now: in its lane, out at the next exit if it blinks to the right, and otherwise on round. */
  course(within = 8) {
    const { plan, me, T } = this;
    let way;
    if (this.where === 'in') way = this.approach();
    else {
      const at = this.angle(),
        far = (to) => plan.ahead(to, at, this.lane);
      this.heads =
        this.signal === 1 && !this.wish
          ? this.next().to
          : this.exits.filter((to) => far(to) < 4.6).sort((a, b) => far(b) - far(a))[0];
      way = plan.round(this.heads, { at, ring: this.lane, out: this.by(this.heads).out });
    }
    me.by = this.by(this.heads);
    const { gates, slow } = inRoundabout(plan, { ...me, way }, T.users);
    me.slow = this.last ? [...slow, [0, way.zebraIn, EASY]] : slow;
    T.reroute(me, way, within);
    me.mine = T.meets(
      me,
      gates.filter((g) => g.at > -50),
    );
    me.behind = this.where === 'in' ? way.yieldAt + 0.3 : -1;
  }
  /** The learner's foot. */
  drive(on) {
    this.press = on;
  }
  /**
   * The learner taps an arrow: 1 is to the right. The car blinks and goes that way: to the lane beside, or
   * out at the next exit. The same arrow once more takes it back.
   */
  blink(side) {
    if (this.done || this.where === 'out') return;
    const { last, lane } = this,
      moves = last && (side < 0 ? lane === last : this.where === 'in' && lane < last);
    this.wish = null;
    this.held = null;
    if (this.signal === side) this.signal = 0;
    else {
      this.signal = side;
      // Who blinks while someone is beside has not looked first.
      if (moves) this.wish = { side, t: this.t, blind: this.beside(lane + side) };
      const left = this.where === 'in' ? this.toLine() : this.next().left;
      this.showed = { t: this.t, left, stands: this.me.v < 0.6, told: this.told === 'signal' };
    }
    this.me.signal = this.signal;
    this.course();
  }
  /** Moves over to the lane beside when the blinker has been seen, and when nobody is there. */
  move() {
    const { wish, lane } = this,
      line = this.where === 'in' ? this.toLine() : 99;
    if (!wish) return;
    // Nobody changes lanes at the line, so then the teacher asks for another exit.
    if (line < SHUT) {
      this.asks(this.fits(this.to, lane) ? this.to : this.exits[1], 'full');
      this.wish = this.held = null;
      this.signal = this.me.signal = 0;
      this.course();
      return;
    }
    if (this.t - wish.t < SIGNALS) return;
    const to = lane + wish.side,
      b = this.beside(to);
    if (b) {
      if (!this.held && wish.blind) this.note('lane', 'help', { who: b, what: 'beside' });
      this.held = b;
      return;
    }
    this.held = null;
    this.wish = null;
    this.lane = to;
    this.moved = { t: this.t, left: line };
    this.course(Math.min(clamp(this.me.v * 2.1, 9, 20), line - 1));
  }
  /** The teacher asks for another exit than before, because the lane does not lead to the first one. */
  asks(to, why) {
    if (to === this.to) return;
    this.to = to;
    this.turned = { t: this.t, why };
  }
  /** Who is in the way in the lane beside: next to the car, or behind it and faster than there is room for. */
  beside(lane) {
    const { plan, me, T } = this,
      p = poseOf(me),
      own = this.lane;
    this.lane = lane;
    const way =
      this.where === 'in'
        ? plan.way('S', this.exits[2], this.by(this.exits[2]))
        : plan.round(this.heads, { at: this.angle(), ring: lane, out: 0 });
    this.lane = own;
    const s = way.near(p.x, p.y).s;
    for (const b of T.users) {
      if (b === me || b.gone || b.parked || b.kind === 'walk' || b.px === undefined) continue;
      const q = way.near(b.px, b.py);
      if (q.d > b.size.half + 0.7 || Math.cos(way.at(q.s).a - b.pose.a) < 0.5) continue;
      const by = q.s - s,
        room =
          by > 0
            ? by - me.size.front - b.size.rear - 1.5 - Math.max(0, me.v ** 2 - b.v ** 2) / 4
            : -by -
              me.size.rear -
              b.size.front -
              Math.max(2.5, 0.3 * b.v + (b.v ** 2 - me.v ** 2) / 2.4);
      if (room < 0 && Math.abs(by) < 40) return b;
    }
    return null;
  }
  /** Follows the car on its way: into the ring, past the exits and out. */
  steer() {
    const { me } = this,
      axle = me.s + me.size.axle[0];
    this.move();
    if (me.over && axle > me.over.to) {
      me.over = null;
      if (this.moved && !this.moved.over) {
        this.moved.over = this.t;
        this.signal = me.signal = 0;
        this.course();
      }
    }
    if (this.where === 'in' && axle > me.way.enter) {
      const first = this.heads === this.exits[0];
      this.entry = { lane: this.lane, t: this.t };
      if (first) this.leaves();
      else {
        this.where = 'ring';
        this.wish = null;
        if (this.signal < 0) this.signal = me.signal = 0;
        this.nears = this.next().to;
        this.course();
      }
    } else if (this.where === 'ring') {
      if (this.signal === 1 && !this.wish) {
        if (axle > me.way.leave) this.leaves();
      } else {
        const { to } = this.next();
        if (to !== this.nears) {
          if (this.nears === this.to) {
            this.laps += 1;
            this.missed = this.t;
          }
          this.nears = to;
          this.course();
        }
      }
    } else if (this.where === 'out') {
      const nose = me.s + me.size.front;
      if (nose > me.way.zebraOut + 1.5) this.signal = me.signal = 0;
      if (nose > me.way.zebraOut + 13) this.ends('out');
    }
  }
  /** The car turns out of the ring: which exit it was, and when the learner showed it. */
  leaves() {
    this.where = 'out';
    this.took = this.heads;
    this.left = { t: this.t, lane: this.lane };
  }

  // -------------------------------------------------------------- what the teacher sees
  /** How far the nose is from the line where one yields, and from what it comes to next. */
  toLine() {
    return this.me.way.yieldAt - this.me.s - this.me.size.front;
  }
  gate() {
    const nose = this.me.s + this.me.size.front;
    return this.me.mine.filter((g) => g.at > nose - 2.6).sort((a, b) => a.at - b.at)[0];
  }
  /** Remembers the worst of each thing, with the moment to see again. */
  note(what, grade, more = {}) {
    const old = this.seen[what],
      worse = { help: 1, miss: 2 };
    if (old && worse[old.grade] >= worse[grade]) return;
    this.seen[what] = { grade, t: this.t, ...more };
  }
  watch() {
    const { me, T } = this,
      nose = me.s + me.size.front;
    // Every sixth step is enough for what is around the car.
    if (++this.n % 6 === 0 || !this.n) {
      const g = this.gate();
      this.at = g && { g, far: g.at - nose, who: T.free(me, g) };
      // Whether there is someone in the lane that the learner has to change to.
      if (this.where === 'in' && !this.wish && !this.fits(this.to, this.lane)) {
        this.full = this.beside(1 - this.lane);
        if (this.full) this.crowded = this.t;
      } else this.full = null;
    }
    this.yields(nose);
    this.hinders();
    this.stands();
    this.saves();
    const hit = T.crash(this.brakes ? 0.2 : 0, me);
    if (hit) {
      const b = hit.find((u) => u !== me);
      this.note(this.moved && !this.moved.over ? 'lane' : 'yield', 'miss', { who: b, what: 'hit' });
      this.brakes ||= { t: this.t, who: b };
      this.ends('stopped');
    }
  }
  /** Who was in the ring before the learner, and who was about to walk over when the learner drove past. */
  yields(nose) {
    const { me, T, plan } = this;
    if (this.where === 'in' && !this.joined) {
      this.inside = new Set(
        T.users
          .filter((b) => b !== me && !b.gone && b.kind !== 'walk' && !b.parked)
          .filter((b) => b.s + b.size.front > b.way.yieldAt + 1)
          .map((b) => b.id),
      );
      const edge = plan.ringAt(plan.lanes - 1) + 1.25;
      if (cornersOf(me).some(([x, y]) => Math.hypot(x, y) < edge)) this.joined = this.t;
    }
    for (const g of me.mine) {
      if (g.kind !== 'zebra' || g.passed || nose < g.at + 0.9) continue;
      g.passed = true;
      if (nose > g.at + 3) continue;
      const b = T.free(me, { ...g, at: nose }, true);
      if (b) this.fault('yield', 'miss', { who: b, what: 'walk' }, `${b.name} skulle gå över`);
    }
  }
  /** Who had to brake because of the learner, and what the learner did then. */
  hinders() {
    const { me, T } = this;
    for (const b of T.users) {
      if (!(b.minds > SLOWS) || b.gone) continue;
      b.most = Math.max(b.most || 0, b.minds);
      const hard = b.minds > BRAKES,
        comes = this.inside.has(b.id) && (!this.joined || this.t - this.joined < 3.5),
        // Who moves over, or leaves from the inner lane, yields to those in the lane beside.
        beside =
          (this.moved && this.t - (this.moved.over || this.t) < 1.5) ||
          (this.where === 'out' && this.last && this.left.lane < this.last);
      const what = comes ? 'yield' : beside ? 'lane' : me.v < 1.2 ? 'flow' : null;
      // To follow a car takes some braking too, so more is asked for before it is a remark.
      if (!what || (what !== 'yield' && !hard)) continue;
      this.fault(
        what,
        b.minds > (what === 'yield' ? BRAKES : 5) && what !== 'flow' ? 'miss' : 'help',
        { who: b, what: 'brakes' },
        `${b.name} fick ${hard ? 'bromsa' : 'sakta in'}`,
      );
    }
  }
  fault(what, grade, more, text) {
    const old = this.seen[what]?.grade;
    this.note(what, grade, more);
    if (old !== this.seen[what].grade) this.just = { text, t: this.t, grade, who: more.who };
  }
  /** How long the car stands without a reason, and who waits behind it. */
  stands() {
    const { me, T, at } = this,
      still = me.v < 0.3,
      who = at?.who && at.far < 9 ? at.who : null,
      ahead = still && this.behindSomeone();
    this.waits = still && who ? who : null;
    if (still && who) this.waited += STEP;
    const reason = who || ahead || this.brakes;
    this.idle = still && !reason ? this.idle + STEP : 0;
    // At the line one may take the time to look, and in the ring everybody else has to stop.
    if (this.idle > 0 && this.where === 'in' && at?.g.kind === 'ring' && at.far < 6) {
      this.open += STEP;
      if (this.idle > 3) this.note('flow', 'help', { what: 'gap' });
    }
    if (this.idle > 0 && this.where !== 'in') {
      this.stood += STEP;
      if (this.idle > 2.5) this.note('flow', 'help', { what: 'stands' });
      if (this.idle > 8) this.note('flow', 'miss', { what: 'stands' });
    }
    // Who has stood behind the learner for a while lets it be heard.
    if (this.idle > (this.where === 'in' ? 5 : 3) && this.t - (this.horn || -9) > 3.6) {
      const b = T.users.find((u) => u !== me && !u.gone && u.v < 0.4 && this.waitsFor(u));
      if (b) {
        this.horn = this.t;
        this.events.push({ kind: 'horn', id: b.id, t: this.t });
      }
    }
  }
  /** Whether someone stands close behind the learner, or in front of the car that is in the way. */
  waitsFor(b) {
    if (b.kind === 'walk' || b.parked || b.px === undefined) return false;
    return cornersOf(this.me).some(([x, y]) => {
      const q = b.way.near(x, y);
      return q.d < b.size.half + 0.4 && q.s > b.s && q.s - b.s - b.size.front < 7;
    });
  }
  behindSomeone() {
    const { me, T } = this;
    return T.users.some((b) => {
      if (b === me || b.gone || b.kind === 'walk' || b.parked || b.px === undefined) return false;
      const q = me.way.near(b.px, b.py);
      return q.d < 1.4 && q.s > me.s && q.s - me.s - me.size.front - b.size.rear < 4 && b.v < 1.5;
    });
  }
  /**
   * The teacher has a brake too. When the car is about to come so near someone that they could not stop
   * softly, and it still helps, the teacher brakes and the lesson stops there.
   */
  saves() {
    const { me, T } = this;
    if (this.brakes) {
      if (me.v < 0.05 || this.t - this.brakes.t > 1.4) this.ends('stopped');
      return;
    }
    if (me.v < 0.8) return;
    // It is the last moment when the way to a stop is as long as the way that is left.
    const stops = (me.v * me.v) / (2 * HARD),
      rest = (me.v * me.v) / (2 * SOFT),
      goes = (t) =>
        this.press
          ? me.v * t + 1.1 * t * t
          : t < me.v / SOFT
            ? me.v * t - (SOFT / 2) * t * t
            : rest;
    for (const b of T.users) {
      if (b === me || b.gone || b.parked || b.px === undefined || T.t < b.start) continue;
      if (Math.hypot(b.px - me.px, b.py - me.py) > 22) continue;
      const walks = b.kind === 'walk';
      if (walks && b.v < 0.05) continue;
      // Those who follow the learner, or whom the learner follows, are looked after by themselves.
      if (!walks && Math.cos(b.pose.a - me.pose.a) > 0.8 && !this.inside.has(b.id)) continue;
      for (let t = 0.1; t < 1.5; t += 0.1) {
        const m = walks ? 0.4 : 0.1,
          far = goes(t);
        if (!touch(cornersOf(me, me.s + far, m), cornersOf(b, b.s + b.v * t, m))) continue;
        const last = far < stops + me.v * 0.16 + 0.35;
        if (last && (walks || (far > stops * 0.7 && b.v / (2 * t) > 4.6))) {
          this.brakes = { t: this.t, who: b };
          this.note('yield', 'miss', { who: b, what: walks ? 'walk' : 'saved' });
          this.events.push({ kind: 'brakes', id: b.id, t: this.t });
          return;
        }
        break;
      }
    }
  }
  ends(how) {
    if (this.done) return;
    this.done = how;
    if (this.brakes) this.seen.yield ??= { grade: 'miss', t: this.t };
  }

  // -------------------------------------------------------------- what the teacher says
  get nth() {
    return NTH[this.exits.indexOf(this.to)];
  }
  /** The more the learner knows, the more the words leave to them: to count the exits, or to find the way. */
  get task() {
    if (this.to === 'S') return 'Vänd i rondellen';
    if (this.help > QUIET) return `Ta ${this.nth} avfarten`;
    const [from, out] = ['S', this.to].map((id) => this.plan.arms.find((q) => q.name === id).a),
      turn = Math.sin(out - from - Math.PI);
    return Math.abs(turn) < 0.6 ? 'Kör rakt fram' : `Sväng ${turn > 0 ? 'vänster' : 'höger'}`;
  }
  /** What is most important to hear now. The first that has something to say is heard. */
  wants() {
    const { help, me, at, where, to, signal, last, lane } = this,
      line = where === 'in' ? this.toLine() : -99,
      braking = at ? (me.v * me.v) / (2 * Math.max(at.far, 0.3)) : 0,
      since = (t) => (t === undefined ? 99 : this.t - t),
      near = where === 'ring' ? this.next() : null;
    if (this.brakes) return ['stop', 'stop', 'Stopp!'];
    if (this.just && since(this.just.t) < 2.8)
      return ['fault', this.just.grade === 'miss' ? 'stop' : 'warn', this.just.text];
    if (this.held) return ['beside', 'warn', `Vänta, ${called(this.held)} är bredvid`];
    // The car stands, and does not have to.
    if (this.idle > 1.6 && where === 'ring')
      return ['flow', 'warn', 'Kör vidare, du stoppar trafiken'];
    if (this.idle > 1.6 && where === 'out') return ['flow', 'warn', 'Kör vidare'];
    if (this.idle > [3.4, 2.2, 0.7][help] && where === 'in') {
      if (at?.g.kind === 'ring' && at.far < 6) return ['flow', 'tip', 'Nu är det fritt, kör in'];
      if (this.t > 2.5)
        return ['flow', 'tip', at?.g.kind === 'zebra' ? 'Kör vidare' : 'Kör fram till linjen'];
    }
    // The lane, while there is time to change it. After that the teacher asks for another exit.
    if (where === 'in' && last && !this.wish && !me.over) {
      const right = this.fits(to, lane);
      if (!right && line < SHUT) {
        const full = since(this.crowded) < 2.5;
        if (!full) this.note('lane', 'help', { what: 'late' });
        this.asks(this.exits[1], full ? 'full' : 'late');
      } else if (
        !right &&
        line < [-9, 30, 99][help] &&
        this.t > 0.5 &&
        (help === GUIDES || since(this.crowded) > 1.5)
      ) {
        if (help < GUIDES) this.note('lane', 'help', { what: 'told' });
        return ['lane', 'tip', `Byt till ${lane ? 'vänster' : 'höger'} körfält`];
      }
      if (right && this.moved && since(this.moved.over) < 1.8)
        return ['good', 'good', 'Bra, rätt körfält'];
    }
    if (since(this.turned?.t) < 3.2)
      return [
        'turned',
        'tip',
        `${this.turned.why === 'late' ? 'För sent att byta' : 'Det är fullt'}, ${called({ name: this.task })}`,
      ];
    if (since(this.missed) < 3) return ['missed', 'tip', 'Du missade avfarten, ta ett varv till'];
    // The blinker.
    if (near && signal === 1 && this.heads !== to && help > QUIET)
      return ['early', 'warn', 'Vänta, inte den här avfarten'];
    if (signal !== 1 && !this.wish) {
      if (
        where === 'in' &&
        to === this.exits[0] &&
        this.fits(to, lane) &&
        line < [2, 9, 26][help] &&
        !(since(this.moved?.t) < 4)
      )
        return this.tells('signal', help === GUIDES ? 'Blinka höger redan nu' : 'Blinka höger');
      if (near?.to === to && near.left < [3.4, 8, 99][help])
        return this.tells(
          'signal',
          help === GUIDES ? 'Nästa är din, blinka höger' : 'Blinka höger',
        );
    }
    // Those who walk, and those in the ring.
    const urgent = this.press && braking > [3.4, 2.4, 0][help];
    if (at?.who && at.far > -1 && at.far < 16 && (urgent || (help === GUIDES && me.v < 0.6))) {
      if (at.who.kind === 'walk') return ['walk', 'tip', `Släpp fram ${called(at.who)}`];
      if (at.g.kind === 'lane') return ['way', 'tip', `Vänta på ${called(at.who)}`];
      return me.v < 0.6
        ? ['wait', 'task', 'Vänta på en lucka']
        : ['way', 'tip', `Väj för ${called(at.who)}`];
    }
    if (this.joined && this.waited > 1 && since(this.joined) < 1.9 && !this.seen.yield)
      return ['good', 'good', 'Bra, du väntade på en lucka'];
    return ['task', 'task', this.task];
  }
  tells(what, text) {
    this.told = what;
    return [what, 'tip', text];
  }
  speak() {
    const [id, tone, text] = this.wants(),
      { line } = this,
      rank = { task: 0, good: 1, tip: 2, warn: 3, stop: 4 };
    if (line?.text === text) return;
    // What is said stays long enough to be read, unless something matters more.
    if (line && rank[tone] <= rank[line.tone] && this.t - line.t < (line.id === 'task' ? 0.4 : 1.5))
      return;
    this.line = { id, tone, text, t: this.t };
    this.events.push({ kind: 'says', tone, text, t: this.t });
  }

  // -------------------------------------------------------------- time
  step(dt) {
    this.owed += dt;
    for (; this.owed >= STEP && !this.done; this.owed -= STEP) {
      this.pilot?.act();
      this.T.step(STEP);
      this.t += STEP;
      this.n ??= -1;
      this.steer();
      this.watch();
      this.speak();
      if (this.n % 2 === 0) this.write();
    }
  }
  /** Writes down where everyone is, 30 times a second, so that a moment can be seen again. */
  write() {
    this.frames.push(
      this.T.users.map((u) => ({
        s: u.s,
        v: u.v,
        acc: u.acc,
        blink: u.blink,
        gone: !!u.gone,
        on: this.T.t >= u.start,
        ...(u === this.me && { p: poseOf(u) }),
      })),
    );
  }

  // -------------------------------------------------------------- the end
  /** What the learner did, one row for each thing, with what the law says about what was not so good. */
  rows() {
    const { seen, took, last } = this,
      n = this.exits.indexOf(took),
      rows = [],
      row = (id, title, text, law) => {
        const { grade = 'good', t, who, what } = seen[id] || {};
        const cited = grade === 'good' ? '' : law;
        rows.push({ id, title, grade, text: text(what, who), law: cited, t, who });
      };
    if (took) {
      if (took !== this.to) this.note('exit', 'help', { t: this.left.t, what: 'other' });
      if (last && !this.fits(took, this.entry.lane)) this.note('lane', 'miss', { what: 'arrows' });
      const { showed, left, entry } = this,
        first = n === 0 && !this.laps,
        soon = first
          ? showed.left < 4 && !showed.stands && showed.t > entry.t - 3
          : showed.left < 5 && !showed.stands;
      if (this.laps) this.note('signal', 'help', { t: this.missed, what: 'lap' });
      else if (soon) this.note('signal', 'help', { t: left.t, what: 'late' });
      else if (showed.told && this.help < GUIDES)
        this.note('signal', 'help', { t: left.t, what: 'told' });
    }
    row(
      'yield',
      'Väjning',
      (what, who) =>
        ({
          hit: `${who?.name} var redan där. Den som kör in väjer.`,
          saved: `${who?.name} var redan i rondellen. Den som kör in väjer.`,
          walk: `${who?.name} skulle gå över. Du väntar före övergångsstället.`,
          brakes: `${who?.name} fick bromsa för att du körde in.`,
        })[what] ||
        (this.waited > 1
          ? 'Du väntade på en lucka och körde in.'
          : 'Du körde in när det var fritt.'),
      seen.yield?.what === 'walk' ? '3 kap. 61 §' : '3 kap. 22 §',
    );
    if (last)
      row(
        'lane',
        'Körfält',
        (what, who) =>
          ({
            beside: `${who?.name} var bredvid när du ville byta.`,
            brakes: `${who?.name} fick bromsa när du bytte körfält.`,
            late: `Du bytte inte i tid, så vi tog ${NTH[1]} avfarten.`,
            told: 'Jag påminde dig om att byta.',
            arrows: `Pilarna i ditt körfält visar inte mot ${NTH[n]} avfarten.`,
            hit: `${who?.name} var bredvid dig.`,
          })[what] ||
          (this.turned
            ? `Det var fullt i ditt körfält, så vi tog ${NTH[1]} avfarten.`
            : this.moved
              ? 'Du bytte i god tid.'
              : 'Du låg rätt från början.'),
        seen.lane?.what === 'arrows' ? '3 kap. 25 §' : '3 kap. 43 §',
      );
    if (took)
      row(
        'signal',
        'Blinkers',
        (what) =>
          ({
            late: 'Du blinkade sent.',
            told: 'Jag påminde dig om att blinka.',
            lap: 'Du glömde blinka, så det blev ett varv till.',
          })[what] || 'Du blinkade höger i god tid.',
        '3 kap. 65 §',
      );
    row(
      'flow',
      'Flyt',
      (what, who) =>
        ({
          stands: `Du stod still i ${Math.round(this.stood)} sekunder fast det var fritt.`,
          gap: 'Det fanns en lucka tidigare som du hade hunnit med.',
          brakes: `${who?.name} fick bromsa för att du stannade.`,
        })[what] || 'Du höll trafiken igång.',
      '3 kap. 16 §',
    );
    if (took)
      row(
        'exit',
        'Avfart',
        () =>
          took === this.to
            ? this.laps
              ? `Du tog ${this.laps === 1 ? 'ett varv' : `${this.laps} varv`} till, och det får man.`
              : `Du tog ${NTH[n]} avfarten.`
            : `Du tog ${NTH[n]} avfarten. Det är fel väg, men inget trafikfel.`,
        '',
      );
    return rows;
  }
  /** How much the teacher should say the next time: less when it went well, and more after a fault. */
  get after() {
    const grades = this.rows().map((q) => q.grade);
    if (grades.includes('miss')) return Math.min(GUIDES, this.help + 1);
    return grades.includes('help') ? this.help : Math.max(QUIET, this.help - 1);
  }
}
