/**
 * Pattern recognition: a row of archive stamps follows a rule. Ink the next one.
 * rounds: [{ size, shown: [[cell, ...], ...], answer: [cell, ...], why }]
 */
export class StampPuzzle {
  constructor({ rounds }) {
    this.rounds = rounds;
    this.round = 0;
    this.ink = new Set();
  }

  get now() {
    return this.rounds[Math.min(this.round, this.rounds.length - 1)];
  }

  get solved() {
    return this.round >= this.rounds.length;
  }

  toggle(cell) {
    if (!this.ink.delete(cell)) this.ink.add(cell);
  }

  get right() {
    const { answer } = this.now;
    return answer.length === this.ink.size && answer.every((c) => this.ink.has(c));
  }

  /** @returns {'wrong'|'round'|'solved'} */
  press() {
    if (!this.right) return 'wrong';
    this.round += 1;
    if (this.solved) return 'solved';
    this.ink.clear();
    return 'round';
  }

  /** Put one cell right. @returns the cell, or -1 when all are */
  fixNext() {
    const { answer } = this.now;
    const extra = [...this.ink].find((c) => !answer.includes(c));
    const cell = extra ?? answer.find((c) => !this.ink.has(c)) ?? -1;
    if (cell >= 0) this.toggle(cell);
    return cell;
  }
}
