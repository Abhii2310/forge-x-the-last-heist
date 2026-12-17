/**
 * Data recovery: each missing file is a drawing torn into strips. Every strip
 * sits on a roller with pieces of other projects. Turn the rollers until one
 * whole drawing, the one that was asked for, is left.
 */
export class MendPuzzle {
  /** @param rounds [{ want, start: [offset per strip], title, note }] @param files project ids on each roller */
  constructor({ files, rounds }) {
    this.files = files;
    this.rounds = rounds;
    this.round = 0;
    this.#load();
  }

  #load() {
    this.at = this.now ? [...this.now.start] : this.at;
  }

  get now() {
    return this.rounds[this.round];
  }

  get solved() {
    return this.round >= this.rounds.length;
  }

  /** Rollers are not in the same order, so turning them all equally never works. */
  piece(strip, offset = 0) {
    const n = this.files.length;
    const step = [1, 2, 3, 4][strip % 4];
    return this.files[(((this.at[strip] + offset) * step) % n + n) % n];
  }

  right(strip) {
    return this.piece(strip) === this.now.want;
  }

  turn(strip, by) {
    const n = this.files.length;
    if (!this.solved) this.at[strip] = (((this.at[strip] + by) % n) + n) % n;
  }

  /** @returns {'round'|'solved'|null} */
  check() {
    if (this.solved || !this.at.every((_, i) => this.right(i))) return null;
    this.round += 1;
    this.#load();
    return this.solved ? 'solved' : 'round';
  }

  /** Turn one wrong roller to the right piece. @returns its index, or -1 */
  fixNext() {
    const i = this.at.findIndex((_, k) => !this.right(k));
    if (i >= 0) while (!this.right(i)) this.turn(i, 1);
    return i;
  }
}
