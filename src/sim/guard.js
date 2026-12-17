import { GUARD } from '../config.js';
import { angleDiff, turnTowards } from './geometry.js';
import { followPath } from './nav.js';
import { exposure } from './detection.js';

/**
 * patrol      walking the route
 * suspicious  stopped, turning to look at something
 * investigate walking to a noise or last sighting
 * chase       has seen the player
 * search      lost the player, checking nearby
 * errand      called away to do a job; still has eyes
 */
export class Guard {
  constructor(def) {
    this.def = def;
    this.id = def.id;
    this.reset();
  }

  /** During a lockdown some guards are redeployed to a different route. */
  reset(lockdown = false) {
    this.route = (lockdown && this.def.lockRoute) || this.def.route;
    this.pace = lockdown ? 1.18 : 1;
    const { route } = this;
    this.x = route[0].x;
    this.y = route[0].y;
    this.leg = 1 % route.length;
    this.angle = route.length > 1 ? Math.atan2(route[1].y - this.y, route[1].x - this.x) : route[0].look ?? 0;
    this.heading = this.angle;
    this.state = 'patrol';
    this.awareness = 0;
    this.timer = 0;
    this.unseen = 99;
    this.path = null;
    this.pathAge = 0;
    this.target = { x: this.x, y: this.y };
    this.sees = false;
    this.moving = false;
    this.lookFrom = this.angle;
    this.searchLeft = 0;
    this.waiting = 0;
    this.arrived = false;
    this.scan = 0;
    this.stride = 5; // seconds until a sharp guard looks over his shoulder
    this.glancing = 0;
    this.checking = null;
  }

  setState(state, world) {
    if (this.state === state) return;
    const from = this.state;
    this.state = state;
    this.timer = 0;
    this.path = null;
    world.emit('guard-state', { guard: this, from, to: state });
  }

  /** Something worth checking: footsteps, a tannoy, a camera alarm. */
  alertTo(x, y, world, urgent = false) {
    if (this.state === 'chase') return;
    this.target = { x, y };
    this.awareness = Math.max(this.awareness, urgent ? 0.7 : 0.4);
    if (urgent) this.setState('investigate', world);
    else if (this.state !== 'investigate') this.setState('suspicious', world);
    else this.path = null;
  }

  update(dt, world) {
    const { player } = world;
    const look = exposure(world, this, player);
    this.sees = look > 0;
    this.timer += dt;
    this.unseen = this.sees ? 0 : this.unseen + dt;
    if (this.sees) {
      this.awareness = Math.min(1, this.awareness + look * dt);
      this.target = { x: player.x, y: player.y };
    } else if (this.state === 'patrol' || this.state === 'errand') {
      this.awareness = Math.max(0, this.awareness - 0.3 * dt);
    } else if (this.state !== 'chase') {
      this.awareness = Math.max(0.2, this.awareness - 0.1 * dt);
    }
    if (this.awareness >= 1 && this.state !== 'chase') {
      this.setState('chase', world);
      world.stats.spotted += 1;
      if (this.def.sharp) world.radioFor(this);
    }
    const x0 = this.x;
    const y0 = this.y;
    this[this.state](dt, world);
    this.moving = Math.hypot(this.x - x0, this.y - y0) > 8 * dt;
  }

  go(world, x, y, speed, dt) {
    this.pathAge += dt;
    if (!this.path) {
      this.path = world.nav.path(this.x, this.y, x, y) ?? [];
      this.pathAge = 0;
    }
    const done = followPath(this, world.solids, speed, dt, GUARD.radius);
    if (!done) this.angle = turnTowards(this.angle, this.heading, 5.5 * dt);
    return done;
  }

  patrol(dt, world) {
    if (this.awareness > GUARD.suspicionAt) return this.setState('suspicious', world);
    if (world.errand?.guard === this.id && world.errand.delay <= 0) return this.setState('errand', world);
    const { route } = this;
    const point = route[this.leg];
    if (this.waiting > 0) {
      this.waiting -= dt;
      // Glance either side while paused, so standing still isn't a blind spot.
      const look = (point.look ?? this.heading) + Math.sin((point.wait - this.waiting) * 1.5) * 0.7;
      this.angle = turnTowards(this.angle, look, 2 * dt);
      if (this.waiting <= 0) this.leg = (this.leg + 1) % route.length;
      return;
    }
    if (this.def.sharp && this.#glance(dt, world)) return;
    if (this.go(world, point.x, point.y, GUARD.patrol * this.pace, dt)) {
      this.path = null;
      if (point.wait) this.waiting = point.wait;
      else if (route.length === 1) this.angle = turnTowards(this.angle, point.look ?? this.angle, 2 * dt);
      else this.leg = (this.leg + 1) % route.length;
    }
  }

  /** If you distract him he goes back to it afterwards, so the job always gets done. */
  errand(dt, world) {
    if (this.awareness > GUARD.suspicionAt) return this.setState('suspicious', world);
    const job = world.errand;
    if (job?.guard !== this.id) return this.resume(world);
    if (!this.go(world, job.x, job.y, GUARD.investigate * 1.25, dt)) return void (this.timer = 0);
    this.angle = turnTowards(this.angle, -Math.PI / 2, 6 * dt);
    if (this.timer < job.work) return;
    this.resume(world);
    world.finishErrand();
  }

  /** Sharp guards stop now and then and look behind them. He slows first, so there is time to react. */
  #glance(dt, world) {
    if (this.glancing > 0) {
      this.glancing -= dt;
      if (this.glancing < 1.7) this.angle = turnTowards(this.angle, this.heading + Math.PI, 2.6 * dt);
      return true;
    }
    this.stride -= dt;
    if (this.stride > 0) return false;
    this.stride = 7 + world.random() * 5;
    this.glancing = 2.2;
    return true;
  }

  suspicious(dt, world) {
    const to = Math.atan2(this.target.y - this.y, this.target.x - this.x);
    this.angle = turnTowards(this.angle, to, 3.4 * dt);
    if (this.timer > 1.1) this.setState('investigate', world);
  }

  investigate(dt, world) {
    if (!this.arrived) {
      if (this.sees && this.pathAge > 0.5) this.path = null;
      if (this.go(world, this.target.x, this.target.y, GUARD.investigate, dt) || this.timer > 14) {
        this.arrived = true;
        this.timer = 0;
        this.lookFrom = this.angle;
      }
      return;
    }
    if (this.sees) {
      this.arrived = false;
      this.path = null;
      return;
    }
    this.angle = this.lookFrom + Math.sin(this.timer * 1.7) * 1.25;
    if (this.timer > 3.6) {
      this.arrived = false;
      this.resume(world);
    }
  }

  chase(dt, world) {
    const { player } = world;
    // He keeps reading your movement for a moment after you round a corner.
    if (this.unseen < 0.5 && !player.hidden) this.target = { x: player.x, y: player.y };
    if (this.pathAge > 0.2) this.path = null;
    const arrived = this.go(world, this.target.x, this.target.y, GUARD.chase, dt);
    if (this.sees) {
      this.angle = turnTowards(this.angle, Math.atan2(player.y - this.y, player.x - this.x), 8 * dt);
    }
    if (!player.hidden && Math.hypot(player.x - this.x, player.y - this.y) < GUARD.catchDist && this.unseen < 1) {
      world.caught(this);
      return;
    }
    if (this.unseen > 1.2 && (arrived || this.unseen > 5)) {
      this.awareness = 0.75;
      this.searchLeft = 3;
      if (this.def.sharp) this.checking = world.hideNear(this.target, 150);
      this.setState('search', world);
    }
  }

  search(dt, world) {
    if (this.scan > 0) {
      this.scan -= dt;
      this.angle = this.lookFrom + Math.sin((1.8 - this.scan) * 3.2) * 1.1;
      return;
    }
    if (this.checking) {
      const it = this.checking;
      if (!this.go(world, it.x, it.y + 14, GUARD.investigate, dt)) return;
      this.checking = null;
      this.path = null;
      this.scan = 1.8;
      this.lookFrom = this.angle;
      world.checkHide(it, this);
      return;
    }
    if (!this.path) {
      if (this.searchLeft-- <= 0) return this.resume(world);
      const a = world.random() * Math.PI * 2;
      const r = 60 + world.random() * 80;
      this.spot = { x: this.target.x + Math.cos(a) * r, y: this.target.y + Math.sin(a) * r };
    }
    if (this.go(world, this.spot.x, this.spot.y, GUARD.investigate, dt)) {
      this.path = null;
      this.scan = 1.8;
      this.lookFrom = this.angle;
    }
  }

  resume(world) {
    this.awareness = 0.25;
    this.waiting = 0;
    this.arrived = false;
    this.checking = null;
    this.setState('patrol', world);
  }

  facing(x, y) {
    return Math.abs(angleDiff(Math.atan2(y - this.y, x - this.x), this.angle));
  }
}
