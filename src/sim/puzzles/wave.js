const HOLD = 0.7; // seconds matched before a round locks

/** Height at p (0..1) for knob settings 0..8: h height, r ripples, s slide. */
export const waveAt = ({ h, r, s }, p) => (0.2 + h * 0.1) * Math.sin(Math.PI * 2 * (p * (1 + r * 0.5) + s / 9));

/**
 * Cancel a jammer by building its exact wave from three knobs. Later rounds
 * can use a knob that earlier ones left alone (`knobs`).
 */
export class WavePuzzle {
  constructor({ rounds, start }) {
    this.rounds = rounds;
    this.round = 0;
    this.set = { ...start };
    this.hold = 0;
  }

  get goal() {
    return this.rounds[Math.min(this.round, this.rounds.length - 1)];
  }

  get knobs() {
    return this.goal.knobs;
  }

  get solved() {
    return this.round >= this.rounds.length;
  }

  turn(knob, value) {
    if (this.knobs.includes(knob)) this.set[knob] = Math.max(0, Math.min(8, value));
  }

  off(knob) {
    return Math.abs(this.set[knob] - this.goal[knob]);
  }

  get matched() {
    return this.knobs.every((k) => this.off(k) === 0);
  }

  /** How much noise is left, 0..1. Falls as each knob gets closer. */
  get noise() {
    return Math.min(1, this.knobs.reduce((n, k) => n + this.off(k), 0) / (this.knobs.length * 4));
  }

  /** @returns {'round'|'solved'|null} */
  update(dt) {
    if (this.solved) return null;
    this.hold = this.matched ? this.hold + dt : 0;
    if (this.hold < HOLD) return null;
    this.hold = 0;
    this.round += 1;
    if (this.solved) return 'solved';
    return 'round';
  }

  fixNext() {
    const k = this.knobs.find((q) => this.off(q) > 0);
    if (k) this.set[k] = this.goal[k];
    return k ?? null;
  }
}
