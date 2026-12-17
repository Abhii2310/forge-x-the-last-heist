const STEPS = 12;
const wrap = (n) => ((n % STEPS) + STEPS) % STEPS;

/**
 * Core layer 1: three rings, each with one gap. Bring every gap to the top.
 * Rings are geared: turning one drags others. links[i] = [[ring, +1 | -1], ...]
 */
export class RingPuzzle {
  steps = STEPS;

  constructor({ start, links }) {
    this.at = [...start];
    this.links = links;
  }

  turn(i, by) {
    this.at[i] = wrap(this.at[i] + by);
    for (const [j, dir] of this.links[i]) this.at[j] = wrap(this.at[j] + by * dir);
  }

  open(i) {
    return this.at[i] === 0;
  }

  get solved() {
    return this.at.every((a) => a === 0);
  }

  /** Each ring only drags ones further in, so working inwards always finishes. */
  fixNext() {
    const i = this.at.findIndex((a) => a !== 0);
    if (i >= 0) this.turn(i, -this.at[i]);
    return i;
  }
}
