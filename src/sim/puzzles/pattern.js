import { rng } from '../../core/rng.js';

/** Watch a run of lights, repeat it. Each round adds to the same run. */
export class PatternPuzzle {
  constructor({ rounds = [3, 4], pads = 4, seed = 1 } = {}) {
    const random = rng(seed);
    this.rounds = rounds;
    this.round = 0;
    this.at = 0;
    this.sequence = [];
    while (this.sequence.length < rounds.at(-1)) {
      const next = random.int(0, pads - 1);
      if (next !== this.sequence.at(-1)) this.sequence.push(next); // repeats are hard to see
    }
  }

  /** The part of the run to show this round. */
  get shown() {
    return this.sequence.slice(0, this.rounds[this.round]);
  }

  get solved() {
    return this.round >= this.rounds.length;
  }

  /** @returns {'next'|'round'|'solved'|'wrong'} a mistake only restarts this round */
  press(pad) {
    if (this.solved) return 'solved';
    if (pad !== this.shown[this.at]) {
      this.at = 0;
      return 'wrong';
    }
    this.at += 1;
    if (this.at < this.shown.length) return 'next';
    this.at = 0;
    this.round += 1;
    return this.solved ? 'solved' : 'round';
  }
}
