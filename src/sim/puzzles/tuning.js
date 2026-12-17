const REACH = 1.3; // how far from a station you start to hear it
const HOLD = 1.1; // seconds on the right station to lock on

/** One period of each wave shape, -1..1. */
export const SHAPES = {
  sine: (p) => Math.sin(p * Math.PI * 2),
  saw: (p) => (p % 1) * 2 - 1,
  pulse: (p) => (p % 1 < 0.18 ? 1 : p % 1 < 0.3 ? -0.7 : p % 1 < 0.42 ? 0.6 : -0.15),
};

/** Sweep a band, tell stations apart by wave shape, and hold the right one. */
export class TuningPuzzle {
  constructor({ min, max, start, stations }) {
    Object.assign(this, { min, max, stations, value: start });
    this.hold = 0;
    this.solved = false;
    this.wrongFor = 0;
  }

  set(v) {
    this.value = Math.round(Math.max(this.min, Math.min(this.max, v)) * 10) / 10;
  }

  get station() {
    return this.stations.reduce((a, b) => (Math.abs(b.f - this.value) < Math.abs(a.f - this.value) ? b : a));
  }

  /** 0 is static, 1 is perfectly tuned. */
  get clarity() {
    return Math.max(0, 1 - Math.abs(this.station.f - this.value) / REACH);
  }

  get tuned() {
    return this.clarity > 0.7;
  }

  /** @returns {'solved'|'wrong'|null} 'wrong' once per stay on another station */
  update(dt) {
    if (this.solved) return null;
    const right = this.tuned && this.station.target;
    this.hold = right ? this.hold + dt : Math.max(0, this.hold - dt * 3);
    if (this.hold >= HOLD) {
      this.solved = true;
      return 'solved';
    }
    const before = this.wrongFor;
    this.wrongFor = this.tuned && !right ? before + dt : 0;
    return before < 2.5 && this.wrongFor >= 2.5 ? 'wrong' : null;
  }

  get progress() {
    return Math.min(1, this.hold / HOLD);
  }
}
