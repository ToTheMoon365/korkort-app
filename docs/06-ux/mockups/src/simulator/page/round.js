// A round of five situations of one kind: what comes next, how it went at the first try, and what comes
// once more because it was missed. It draws nothing, so a test can play it.

export class Round {
  /** `other` gives the same rule in a new picture, for the one who missed it. */
  constructor(kind, list, other) {
    Object.assign(this, { kind, list, other });
    this.queue = list.map((sit, i) => ({ sit, n: i + 1 }));
    this.at = 0;
    // Whether each one was right at the first try, in the order that they came.
    this.first = [];
    this.rules = new Map();
    this.began = null;
  }
  get now() {
    return this.queue[this.at];
  }
  /** Which of the five it is, or that it comes once more. */
  get count() {
    const { n, again } = this.now;
    return again ? 'En gång till' : `${n} av ${this.list.length}`;
  }
  get last() {
    return this.at === this.queue.length - 1;
  }
  get right() {
    return this.first.filter(Boolean).length;
  }
  /** Goes on to the next one, which is null after the last. */
  next() {
    this.at += 1;
    return this.now || null;
  }
  /**
   * The first answer to a situation counts. What was missed comes back after two others, or last, until it
   * is right. `seen` is what the answer says of each rule: { id, title, grade }, where the grade is good,
   * help or miss.
   */
  answer(right, seen) {
    const { now } = this;
    if (now.done) return false;
    now.done = true;
    if (!now.again) {
      this.first.push(right);
      for (const { id, title, grade } of seen) {
        const q = this.rules.get(id) || { id, title, sit: now.sit, good: 0, help: 0, miss: 0 };
        q[grade] += 1;
        if (grade === 'miss') q.sit = now.sit;
        this.rules.set(id, q);
      }
    }
    if (!right)
      this.queue.splice(Math.min(this.at + 3, this.queue.length), 0, {
        sit: this.other(now.sit),
        n: now.n,
        again: true,
      });
    return !now.again;
  }
  /** The rules of the round with how each one stands now, and the missed ones first. */
  get stands() {
    const rank = { not: 0, partly: 1, understood: 2 };
    return [...this.rules.values()]
      .map((q) => ({ ...q, state: q.miss ? 'not' : q.help ? 'partly' : 'understood' }))
      .sort((a, b) => rank[a.state] - rank[b.state]);
  }
}
