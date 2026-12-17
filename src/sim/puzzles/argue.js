/** Core layer 2: FORGE X makes a claim. Show it the record that proves it wrong. */
export class ArguePuzzle {
  constructor({ claims }) {
    this.claims = claims; // [{ says, options: [{ text, right, reply }] }]
    this.round = 0;
    this.tried = new Set();
  }

  get now() {
    return this.claims[Math.min(this.round, this.claims.length - 1)];
  }

  get solved() {
    return this.round >= this.claims.length;
  }

  /** @returns {'wrong'|'round'|'solved'} */
  show(i) {
    if (!this.now.options[i].right) {
      this.tried.add(i);
      return 'wrong';
    }
    this.round += 1;
    this.tried.clear();
    return this.solved ? 'solved' : 'round';
  }

  /** Rule out one wrong record. @returns its index, or -1 when only the right one is left */
  fixNext() {
    const i = this.now.options.findIndex((o, k) => !o.right && !this.tried.has(k));
    if (i >= 0) this.tried.add(i);
    return i;
  }
}
