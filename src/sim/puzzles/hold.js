/**
 * Core layer 3: keep your hand on FORGE X's grip while it tries to shake you
 * off. Progress fills while you are on it and slips slowly when you are not,
 * so it can take longer but never be lost.
 * stages: [{ width, speed, sway, seconds }]
 */
export class HoldPuzzle {
  constructor({ stages }) {
    this.stages = stages;
    this.stage = 0;
    this.pos = 0.5;
    this.clock = 0;
    this.progress = 0;
    this.ease = 0; // help makes the grip wider
  }

  get now() {
    return this.stages[Math.min(this.stage, this.stages.length - 1)];
  }

  get width() {
    return Math.min(0.6, this.now.width + this.ease);
  }

  get target() {
    const { speed, sway } = this.now;
    const t = this.clock * speed;
    return 0.5 + sway * (0.72 * Math.sin(t) + 0.28 * Math.sin(t * 2.3 + 1));
  }

  get on() {
    return Math.abs(this.pos - this.target) <= this.width / 2;
  }

  get solved() {
    return this.stage >= this.stages.length;
  }

  move(to) {
    this.pos = Math.max(0, Math.min(1, to));
  }

  /** @returns {'stage'|'solved'|null} */
  update(dt) {
    if (this.solved) return null;
    this.clock += dt;
    this.progress = this.on ? this.progress + dt / this.now.seconds : Math.max(0, this.progress - dt * 0.05);
    if (this.progress < 1) return null;
    this.progress = 0;
    this.stage += 1;
    return this.solved ? 'solved' : 'stage';
  }
}
