import { CAMERA } from '../config.js';
import { turnTowards } from './geometry.js';
import { exposure } from './detection.js';

/** Wall-mounted camera sweeping between two angles. Can be looped from a phone. */
export class SecurityCamera {
  constructor(def) {
    this.def = def;
    this.fov = def.fov ?? CAMERA.fov;
    this.range = def.range ?? CAMERA.range;
    this.high = Boolean(def.high); // looks down over low things
    this.id = def.id;
    this.x = def.x;
    this.y = def.y;
    this.reset();
  }

  reset() {
    this.clock = this.def.phase ?? 0;
    this.angle = this.def.from;
    this.awareness = 0;
    this.looped = 0;
    this.sees = false;
    this.cooldown = 0;
    this.cue = null;
  }

  /** Some cameras are dead until the power is back. */
  on(world) {
    const { needs, unless } = this.def;
    return this.looped <= 0 && (!needs || world.has(needs)) && !(unless && world.has(unless));
  }

  /** A drone has someone in view: look there too. */
  lookTo(x, y) {
    this.cue = { x, y, left: 3.5 };
  }

  update(dt, world) {
    if (this.looped <= 0 && !this.on(world)) {
      this.sees = false;
      this.awareness = 0;
      return;
    }
    if (this.looped > 0) {
      this.looped -= dt;
      this.sees = false;
      this.awareness = 0;
      if (this.looped <= 0) world.emit('camera-online', this);
      return;
    }
    let look = exposure(world, this, world.player);
    if (world.has('perk:veil')) look *= 0.6;
    this.sees = look > 0;
    this.cooldown -= dt;
    if (this.sees) {
      const { x, y } = world.player;
      // The core's gaze drags as it passes over you, but never stops.
      if (this.def.spin) this.angle += this.def.spin * 0.45 * dt;
      else this.angle = turnTowards(this.angle, Math.atan2(y - this.y, x - this.x), 0.7 * dt);
      this.awareness = Math.min(1, this.awareness + look * dt);
      if (this.awareness >= 1 && this.cooldown <= 0) {
        this.cooldown = 5;
        world.cameraAlarm(this);
      }
      return;
    }
    this.awareness = Math.max(0, this.awareness - 0.45 * dt);
    if (this.def.spin) {
      this.angle += this.def.spin * dt;
      return;
    }
    if (this.cue) {
      this.angle = turnTowards(this.angle, Math.atan2(this.cue.y - this.y, this.cue.x - this.x), 1.2 * dt);
      this.cue.left -= dt;
      if (this.cue.left <= 0) this.cue = null;
      return;
    }
    this.clock += dt;
    // Ease to each end and hold there, which gives the player a readable beat.
    const { from, to, period = 9 } = this.def;
    const t = (this.clock % period) / period;
    const swing = t < 0.5 ? t * 2 : 2 - t * 2;
    const k = Math.min(1, Math.max(0, (swing - 0.12) / 0.76));
    this.angle = turnTowards(this.angle, from + (to - from) * (k * k * (3 - 2 * k)), 1.4 * dt);
  }
}
