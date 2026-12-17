import { inRect } from './geometry.js';

export const BEAM_WARNING = 0.9; // seconds of amber before it comes on

/**
 * A curtain of light across a passage, on and off on a fixed beat. Walking
 * through a lit one calls the nearest guard. It never moves and never
 * changes its timing, so it can always be learned by watching.
 */
export class Beam {
  constructor(def) {
    this.def = def;
    this.id = def.id;
    this.reset();
  }

  reset() {
    this.clock = this.def.phase ?? 0;
    this.cooldown = 0;
    this.state = 'off'; // off | warn | on | dead
  }

  active(world) {
    const { needs, unless } = this.def;
    return (!needs || world.has(needs)) && !(unless && world.has(unless));
  }

  update(dt, world) {
    this.cooldown -= dt;
    this.clock += dt;
    if (!this.active(world)) {
      this.state = 'dead';
      return;
    }
    const { period, on } = this.def;
    const t = this.clock % period;
    const lit = on * (world.has('perk:chime') ? 0.7 : 1); // the tuning fork shortens every curtain
    this.state = t < lit ? 'on' : t > period - BEAM_WARNING ? 'warn' : 'off';
    const { player } = world;
    if (this.state === 'on' && this.cooldown <= 0 && !player.hidden && inRect(this.def, player.x, player.y)) {
      this.cooldown = 4;
      world.beamAlarm(this);
    }
  }
}
