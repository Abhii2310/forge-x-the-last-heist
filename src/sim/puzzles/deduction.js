/** Read damaged records, rule out the ones that can't be right, commit to one. */
export class DeductionPuzzle {
  constructor({ records, answer }) {
    this.records = records;
    this.answer = answer;
    this.ruledOut = new Set();
    this.solved = false;
  }

  /** Cross out one wrong record. Null when only the answer is left. */
  ruleOutNext() {
    const r = this.records.find((q) => q.id !== this.answer && !this.ruledOut.has(q.id));
    if (r) this.ruledOut.add(r.id);
    return r ?? null;
  }

  choose(id) {
    if (id === this.answer) {
      this.solved = true;
      return { ok: true };
    }
    this.ruledOut.add(id);
    return { ok: false, why: this.records.find((r) => r.id === id).why };
  }
}
