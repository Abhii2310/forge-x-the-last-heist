import { DRONE } from '../config.js';
import { turnTowards } from './geometry.js';
import { followPath } from './nav.js';
import { exposure } from './detection.js';

/**
 * A patrol drone. It flies, so it sees over low cover, but its camera needs
 * light: in the dark it barely notices anyone. It never catches the player.
 * It follows, and calls guards and cameras to look where it is looking.
 *
 * docked   off, sitting on its pad
 * patrol   flying the route
 * inspect  checking a spot someone reported
 * track    has the player in view
 */
export class Drone {
  fov = DRONE.fov;
  range = DRONE.range;
  high = true;

  constructor(def) {
    this.def = def;
    this.id = def.id;
    this.reset();
  }

  reset(lockdown = false) {
    const [a, b = a] = this.def.route;
    this.x = a.x;
    this.y = a.y;
    this.leg = 1 % this.def.route.length;
    this.angle = this.heading = Math.atan2(b.y - a.y, b.x - a.x);
    this.pace = lockdown ? 1.15 : 1;
    this.state = 'docked';
    this.awareness = 0;
    this.waiting = 0;
    this.cooldown = 0;
    this.unseen = 99;
    this.timer = 0;
    this.sees = false;
    this.path = null;
    this.target = null;
  }

  active(world) {
    const { needs, unless } = this.def;
    return (!needs || world.has(needs)) && !(unless && world.has(unless));
  }

  alertTo(x, y) {
    if (this.state === 'docked' || this.state === 'track') return;
    this.target = { x, y };
    this.state = 'inspect';
    this.timer = 0;
    this.path = null;
  }

  update(dt, world) {
    if (!this.active(world)) {
      this.#flyHome(dt, world);
      return;
    }
    if (this.state === 'docked') this.state = 'patrol';
    const { player } = world;
    let look = exposure(world, this, player);
    if (world.has('perk:moth')) look *= 0.6;
    this.sees = look > 0;
    this.cooldown -= dt;
    this.timer += dt;
    this.unseen = this.sees ? 0 : this.unseen + dt;
    this.awareness = this.sees ? Math.min(1, this.awareness + look * dt) : Math.max(0, this.awareness - 0.35 * dt);
    if (this.sees && this.awareness > 0.3) {
      this.state = 'track';
      this.target = { x: player.x, y: player.y };
    }
    if (this.awareness >= 1 && this.cooldown <= 0) {
      this.cooldown = 6;
      world.droneAlarm(this);
    }
    this[this.state](dt, world);
  }

  #go(world, x, y, speed, dt) {
    this.path ??= world.airNav.path(this.x, this.y, x, y) ?? [];
    const done = followPath(this, world.airSolids, speed, dt, DRONE.radius);
    if (done) this.path = null;
    return done;
  }

  #flyHome(dt, world) {
    this.sees = false;
    this.awareness = 0;
    if (this.state === 'docked') return;
    const pad = this.def.route[0];
    if (this.state !== 'home') this.path = null;
    this.state = 'home';
    this.angle = turnTowards(this.angle, this.heading, 4 * dt);
    if (this.#go(world, pad.x, pad.y, DRONE.patrol, dt)) this.state = 'docked';
  }

  home() {
    this.state = 'patrol'; // woken on the way back
    this.path = null;
  }

  patrol(dt, world) {
    const { route } = this.def;
    const point = route[this.leg];
    if (this.waiting > 0) {
      this.waiting -= dt;
      // At some stops it turns a full circle before moving on.
      if (point.spin) this.angle += ((Math.PI * 2) / point.wait) * dt;
      else if (point.look !== undefined) this.angle = turnTowards(this.angle, point.look, 2.4 * dt);
      if (this.waiting <= 0) this.leg = (this.leg + 1) % route.length;
      return;
    }
    this.angle = turnTowards(this.angle, this.heading, 3 * dt);
    if (this.#go(world, point.x, point.y, DRONE.patrol * this.pace, dt)) {
      if (point.wait) this.waiting = point.wait;
      else this.leg = (this.leg + 1) % route.length;
    }
  }

  inspect(dt, world) {
    if (!this.arrived) {
      this.angle = turnTowards(this.angle, this.heading, 4 * dt);
      if (this.#go(world, this.target.x, this.target.y, DRONE.rush * this.pace, dt) || this.timer > 9) {
        this.arrived = true;
        this.timer = 0;
      }
      return;
    }
    this.angle += 2.4 * dt;
    if (this.timer > 2.8) {
      this.arrived = false;
      this.path = null;
      this.state = 'patrol';
    }
  }

  track(dt, world) {
    this.arrived = false;
    const { x, y } = this.target;
    this.angle = turnTowards(this.angle, Math.atan2(y - this.y, x - this.x), 2.6 * dt);
    if (Math.hypot(x - this.x, y - this.y) > DRONE.keep) {
      if (this.timer > 0.3) {
        this.path = null;
        this.timer = 0;
      }
      this.#go(world, x, y, DRONE.follow * this.pace, dt);
    }
    if (this.unseen > 1.4) {
      this.state = 'patrol';
      this.alertTo(x, y);
    }
  }
}
