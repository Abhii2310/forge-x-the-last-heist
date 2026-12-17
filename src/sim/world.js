import { PLAYER, TILE } from '../config.js';
import { Emitter } from '../core/events.js';
import { rng } from '../core/rng.js';
import { inRect, lineClear, resolveCircle, turnTowards } from './geometry.js';
import { NavGrid } from './nav.js';
import { Guard } from './guard.js';
import { SecurityCamera } from './camera.js';
import { Drone } from './drone.js';
import { Beam } from './beam.js';
import { lightAt } from './detection.js';
import { packCells, unpackCells } from './mapModel.js';

const SIGHT_TILES = 6.5; // how far into the next room the map fills in

/**
 * The complete game state and rules. Knows nothing about Phaser or the DOM:
 * it takes input, advances time and emits events for the outside to present.
 */
export class World extends Emitter {
  constructor(level) {
    super();
    this.level = level;
    this.random = rng(7);
    this.guards = level.guards.map((g) => new Guard(g));
    this.cameras = level.cameras.map((c) => new SecurityCamera(c));
    this.drones = level.drones.map((d) => new Drone(d));
    this.beams = level.beams.map((b) => new Beam(b));
    this.player = {
      x: level.start.x,
      y: level.start.y,
      angle: level.start.angle ?? 0,
      crouching: false,
      hidden: null,
      hacking: null,
      moving: false,
      speed: 0,
      light: 0,
    };
    this.flags = new Set([...(level.def.flags ?? []), ...(level.def.always ?? [])]); // everything permanent: opened doors, finished hacks, fired zones
    this.stats = { time: 0, spotted: 0, restarts: 0 };
    this.frozen = false; // cutscenes, being caught
    this.stepClock = 0;
    this.errand = null; // a job a guard has been called to: { guard, x, y, delay, work, effects, objective, say }
    this.timers = []; // { id, left, effect }: things on their way, like a lift
    this.objective = '';
    this.explored = new Uint8Array(level.cols * level.rows); // floor cells the player has seen
    this.mapVersion = 0; // bumped whenever the map picture must change
    this.checkpoint = { id: 'start', x: level.start.x, y: level.start.y, flags: [...this.flags] };
    this.rebuild();
  }

  has(flag) {
    return this.flags.has(flag);
  }

  /** Doors change the collision world, so solids and navigation are derived from flags. */
  rebuild() {
    this.solids = [...this.level.solids, ...this.level.doors.filter((d) => !this.has(`open:${d.id}`)), ...this.level.fields.filter((f) => !this.has(f.unless))];
    this.nav = new NavGrid(this.level.width, this.level.height, this.solids);
    this.openGrid = null;
    this.airSolids = this.solids.filter((s) => s.tall); // drones pass over low things
    if (this.drones.length) this.airNav = new NavGrid(this.level.width, this.level.height, this.airSolids);
    this.lastCell = -1; // an opened door shows new floor without taking a step
    this.mapVersion++;
  }

  /** The floor as if every ordinary door were open, for giving directions. Secret doors still count as wall. */
  get openNav() {
    const secret = this.level.doors.filter((d) => d.look === 'panel' && !this.has(`open:${d.id}`));
    return (this.openGrid ??= new NavGrid(this.level.width, this.level.height, [...this.level.solids, ...secret]));
  }

  openDoor(id) {
    if (this.has(`open:${id}`)) return;
    this.flags.add(`open:${id}`);
    this.rebuild();
    this.emit('door', { id });
  }

  /** Shut a door again, for good: the way back closes behind the player. */
  shutDoor(id) {
    if (!this.flags.delete(`open:${id}`)) return;
    this.rebuild();
    this.emit('shut', { id });
  }

  // ---------- frame ----------

  update(dt, move) {
    if (this.frozen) return;
    this.stats.time += dt;
    this.#movePlayer(dt, move);
    this.#tickTimers(dt);
    for (const c of this.cameras) c.update(dt, this);
    if (this.frozen) return; // the core's gaze can end it on its own
    for (const d of this.drones) d.update(dt, this);
    for (const b of this.beams) b.update(dt, this);
    for (const g of this.guards) {
      g.update(dt, this);
      if (this.frozen) return;
    }
    this.explore();
    this.#zones();
  }

  /** Being in a room shows all of it; through openings you see only what is in sight. */
  explore() {
    const { level, player } = this;
    const { cols } = level;
    const cx = Math.floor(player.x / TILE);
    const cy = Math.floor(player.y / TILE);
    const cell = cy * cols + cx;
    if (cell === this.lastCell || !level.at(cx, cy)) return;
    this.lastCell = cell;
    const room = level.rooms[cell];
    const barriers = [...level.walls, ...level.doors.filter((d) => !this.has(`open:${d.id}`))];
    let found = false;
    for (let i = 0; i < level.grid.length; i++) {
      if (!level.grid[i] || this.explored[i]) continue;
      if (!room || level.rooms[i] !== room) {
        const x = (i % cols) + 0.5;
        const y = Math.floor(i / cols) + 0.5;
        if (Math.hypot(x * TILE - player.x, y * TILE - player.y) > SIGHT_TILES * TILE) continue;
        if (!lineClear(barriers, player.x, player.y, x * TILE, y * TILE)) continue;
      }
      this.explored[i] = 1;
      found = true;
    }
    if (found) this.mapVersion++;
  }

  /** Saves from before the map existed: show the rooms whose events already fired. */
  #exploredFromFlags() {
    const { level } = this;
    const visited = new Set();
    for (const z of level.zones) {
      if (!this.has(`zone:${z.id}`)) continue;
      const room = level.rooms[Math.floor((z.y + z.h / 2) / TILE) * level.cols + Math.floor((z.x + z.w / 2) / TILE)];
      if (room) visited.add(room);
    }
    return Uint8Array.from(level.rooms, (r) => (visited.has(r) ? 1 : 0));
  }

  #movePlayer(dt, move) {
    const p = this.player;
    const len = p.hidden || p.hacking ? 0 : Math.hypot(move.x, move.y);
    p.moving = len > 0.12;
    if (p.moving) {
      const speed = (p.crouching ? PLAYER.crouch : PLAYER.walk) * Math.min(1, len);
      const x0 = p.x;
      const y0 = p.y;
      p.x += (move.x / len) * speed * dt;
      p.y += (move.y / len) * speed * dt;
      resolveCircle(this.solids, p, PLAYER.radius);
      p.angle = turnTowards(p.angle, Math.atan2(move.y, move.x), 14 * dt);
      p.speed = Math.hypot(p.x - x0, p.y - y0) / dt;
      this.stepClock += p.speed * dt;
      if (this.stepClock > (p.crouching ? 26 : 34)) {
        this.stepClock = 0;
        this.emit('step', { x: p.x, y: p.y, crouching: p.crouching, floor: this.floorAt(p.x, p.y) });
        if (!p.crouching) this.noise(p.x, p.y, this.stepNoise * Math.min(1, len));
      }
    } else {
      p.speed = 0;
    }
    p.light = lightAt(this, p.x, p.y);
  }

  /** How far walking carries. Soft soles help. */
  get stepNoise() {
    return PLAYER.walkNoise * (this.has('perk:soles') ? 0.55 : 1);
  }

  /** Lights can wait for power, or be switched off. */
  lightOn(l) {
    return (!l.needs || this.has(l.needs)) && !(l.unless && this.has(l.unless));
  }

  #tickTimers(dt) {
    if (this.errand) this.errand.delay -= dt;
    for (const t of [...this.timers]) {
      t.left -= dt;
      if (t.left > 0) continue;
      this.timers.splice(this.timers.indexOf(t), 1);
      this.#effect(...t.effect);
      this.setObjective(t.objective);
      this.emit('timer', t);
    }
  }

  /** Text, or a list of [flag, text] where the first flag held decides. */
  /** `done` is false when the old goal turned out to need something else first. */
  setObjective(goal, done = true) {
    const text = Array.isArray(goal) ? goal.find(([flag]) => !flag || this.has(flag))?.[1] : goal;
    if (!text || text === this.objective) return;
    this.objective = text;
    this.emit('objective', text, done);
  }

  floorAt(x, y) {
    return this.level.at(Math.floor(x / TILE), Math.floor(y / TILE));
  }

  #zones() {
    for (const z of this.level.zones) {
      const flag = `zone:${z.id}`;
      if (this.has(flag) || (z.needs && !this.has(z.needs)) || (z.unless && this.has(z.unless)) || !inRect(z, this.player.x, this.player.y)) continue;
      this.flags.add(flag);
      this.setObjective(z.objective); // before saving, so Continue shows the right goal
      if (z.checkpoint) this.saveCheckpoint(z);
      this.emit('zone', z);
      if (z.cutscene) {
        this.frozen = true;
        this.emit('cutscene', z.cutscene);
        return;
      }
    }
  }

  // ---------- sound ----------

  /** Walls muffle: sound through a wall carries less than half as far. */
  noise(x, y, radius, urgent = false) {
    for (const g of this.guards) {
      const d = Math.hypot(g.x - x, g.y - y);
      if (d > radius) continue;
      if (!urgent && d > radius * 0.45 && !lineClear(this.solids, x, y, g.x, g.y)) continue;
      g.alertTo(x, y, this, urgent);
    }
  }

  /** A drone has you: the two nearest guards come, and cameras nearby turn to look. */
  droneAlarm(drone) {
    this.stats.spotted += 1;
    this.alertedBy = 'drone';
    this.emit('drone-alarm', drone);
    const { x, y } = this.player;
    const reach = (o) => Math.hypot(o.x - x, o.y - y);
    this.guards.filter((g) => reach(g) < 760).sort((a, b) => reach(a) - reach(b)).slice(0, 2).forEach((g) => g.alertTo(x, y, this, true));
    for (const c of this.cameras) if (reach(c) < 420 && c.on(this)) c.lookTo(x, y);
  }

  /** A sharp guard starting a chase calls the other sharp guards in earshot. */
  radioFor(guard) {
    for (const g of this.guards) {
      if (g !== guard && g.def.sharp && Math.hypot(g.x - guard.x, g.y - guard.y) < 560) g.alertTo(this.player.x, this.player.y, this, true);
    }
  }

  hideNear(p, reach) {
    let best = null;
    for (const it of this.level.interactables) {
      const d = it.type === 'hide' ? Math.hypot(it.x - p.x, it.y - p.y) : Infinity;
      if (d < reach) [best, reach] = [it, d];
    }
    return best;
  }

  checkHide(it, guard) {
    if (this.player.hidden === it) {
      this.alertedBy = 'hide';
      this.caught(guard);
    } else this.emit('hide-checked', it);
  }

  /** Walked through a lit curtain: the nearest guard comes to look. */
  beamAlarm(beam) {
    this.stats.spotted += 1;
    this.alertedBy = 'beam';
    this.emit('beam-alarm', beam);
    const { x, y } = this.player;
    for (const d of this.drones) if (Math.hypot(d.x - x, d.y - y) < 760) d.alertTo(x, y);
    this.#callNearest(x, y);
  }

  #callNearest(x, y) {
    const nearest = [...this.guards].sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
    nearest?.alertTo(x, y, this, true);
  }

  cameraAlarm(camera) {
    this.stats.spotted += 1;
    this.alertedBy = camera.def.final ? 'gaze' : 'camera';
    if (camera.def.final) return this.caught(camera);
    this.emit('camera-alarm', camera);
    const { x, y } = this.player;
    for (const d of this.drones) if (Math.hypot(d.x - x, d.y - y) < 760) d.alertTo(x, y);
    this.#callNearest(x, y);
  }

  // ---------- interaction ----------

  available(it) {
    return (!it.needs || this.has(it.needs)) && !(it.unless && this.has(it.unless)) && !(it.once && this.has(`done:${it.id}`));
  }

  /** The single thing the interact button would act on right now. */
  get focus() {
    const p = this.player;
    if (this.frozen || p.hacking) return null;
    if (p.hidden) return p.hidden;
    let best = null;
    let bestD = PLAYER.interactRange;
    for (const it of this.level.interactables) {
      if (!this.available(it)) continue;
      const d = Math.hypot(it.x - p.x, it.y - p.y);
      if (d < bestD) {
        bestD = d;
        best = it;
      }
    }
    return best;
  }

  interact() {
    const p = this.player;
    const it = this.focus;
    if (!it) return;
    if (it.type === 'hide') return p.hidden ? this.#leaveHiding() : this.#hide(it);
    const missing = it.requires?.find(([flag]) => !this.has(flag));
    if (missing) {
      this.setObjective(missing[2], false);
      this.emit('denied', { it, say: missing[1] });
      return;
    }
    if (it.type === 'hack' || it.type === 'pin') {
      p.hacking = it;
      // Dev covers you at the vault's own panels, unless someone is already after you.
      p.masked = Boolean(it.masked) && !this.guards.some((g) => g.state === 'chase');
      p.angle = Math.atan2(it.y - p.y, it.x - p.x);
      this.emit('hack-start', it);
      return;
    }
    this.#complete(it);
    this.emit('use', it);
  }

  #complete(it) {
    if (it.once) this.flags.add(`done:${it.id}`);
    this.setObjective(it.objective);
    for (const [kind, arg] of it.effects ?? []) this.#effect(kind, arg, it);
  }

  #hide(it) {
    const p = this.player;
    // Diving in while someone is looking straight at you doesn't work.
    const watcher = this.guards.find((g) => g.state === 'chase' && g.sees);
    p.returnTo = { x: p.x, y: p.y };
    p.hidden = it;
    p.crouching = false;
    p.x = it.x;
    p.y = it.y;
    this.emit('hide', it);
    if (watcher) {
      this.caught(watcher);
    }
  }

  #leaveHiding() {
    const p = this.player;
    p.x = p.returnTo.x;
    p.y = p.returnTo.y;
    p.angle = Math.PI / 2;
    const it = p.hidden;
    p.hidden = null;
    this.emit('unhide', it);
  }

  toggleCrouch() {
    const p = this.player;
    if (this.frozen || p.hidden || p.hacking) return;
    p.crouching = !p.crouching;
    this.emit('crouch', p.crouching);
  }

  finishHack(success) {
    const it = this.player.hacking;
    if (!it) return;
    this.player.hacking = null;
    this.player.masked = false;
    if (success) this.#complete(it);
    this.emit('hack-end', { it, success });
  }

  #effect(kind, arg, it) {
    if (kind === 'open') this.openDoor(arg);
    if (kind === 'loop') {
      const cam = this.cameras.find((c) => c.id === arg);
      cam.looped = it.duration;
      this.emit('camera-looped', cam);
    }
    if (kind === 'give') {
      this.flags.add(`item:${arg}`);
      this.emit('item', arg);
    }
    if (kind === 'flag') {
      this.flags.add(arg);
      this.emit('flag', arg);
    }
    if (kind === 'toggle') {
      for (const f of arg) if (!this.flags.delete(f)) this.flags.add(f);
      if (this.level.fields.some((f) => arg.includes(f.unless))) this.rebuild();
      this.emit('lights');
    }
    // Runs its own effects once every flag listed is set.
    if (kind === 'when' && arg.flags.every((f) => this.has(f)) && !this.has(`met:${arg.id}`)) {
      this.flags.add(`met:${arg.id}`);
      this.setObjective(arg.objective); // before the effects, which may save
      for (const [k, a] of arg.effects) this.#effect(k, a, it);
      this.emit('met', arg);
    }
    if (kind === 'power') {
      this.flags.add(`power:${arg}`);
      this.emit('power', { id: arg, it });
      this.emit('lights');
    }
    if (kind === 'after') this.timers.push({ id: it.id, left: arg.seconds, total: arg.seconds, effect: arg.effect, objective: arg.objective });
    if (kind === 'cutscene') {
      this.frozen = true;
      this.emit('cutscene', arg);
    }
    if (kind === 'summon') this.errand = { ...arg, x: arg.x * TILE, y: arg.y * TILE, it };
    if (kind === 'noise') this.noise(it.x, it.y, arg.r * TILE, true);
    // For things that can be looked at again but only happen the first time.
    if (kind === 'once' && !this.has(`once:${it.id}`)) {
      this.flags.add(`once:${it.id}`);
      for (const [k, a] of arg) this.#effect(k, a, it);
    }
    if (kind === 'save') this.saveCheckpoint(arg);
    if (kind === 'lure') {
      const spot = { x: arg.x * TILE, y: arg.y * TILE };
      this.emit('lure', spot);
      this.noise(spot.x, spot.y, arg.r * TILE, true);
    }
  }

  finishErrand() {
    const job = this.errand;
    this.errand = null;
    this.setObjective(job.objective); // before the effects, which may save
    for (const [k, a] of job.effects) this.#effect(k, a, job.it);
    this.emit('met', job);
  }

  /** FORGE X traced the hack: nearby guards come to look. */
  traced() {
    const { x, y } = this.player;
    this.emit('traced', this.player.hacking);
    this.noise(x, y, 620, true);
  }

  /** FORGE X seals the building: guards redeploy and move faster from here on. */
  beginLockdown({ objective, flags = [], shut, ...save }) {
    for (const f of ['lockdown', ...flags]) this.flags.add(f);
    if (shut) this.shutDoor(shut);
    this.guards.forEach((g) => g.reset(true));
    this.drones.forEach((d) => d.reset(true));
    this.cameras.forEach((c) => c.reset());
    this.frozen = false;
    this.setObjective(objective);
    this.emit('lockdown');
    this.saveCheckpoint(save);
  }

  /** Carry on after a scene that is not a lockdown. */
  resume({ flags = [], objective, save } = {}) {
    this.frozen = false;
    for (const f of flags) this.flags.add(f);
    if (flags.length) this.emit('flag', flags[0]);
    this.setObjective(objective);
    if (save) this.saveCheckpoint(save);
  }

  // ---------- failure and checkpoints ----------

  caught(guard) {
    if (this.frozen) return;
    this.frozen = true;
    this.player.hacking = null;
    this.player.masked = false;
    this.emit('caught', { guard });
  }

  saveCheckpoint(z) {
    const spawn = z.spawn ? { x: z.spawn[0] * TILE, y: z.spawn[1] * TILE } : { x: this.player.x, y: this.player.y };
    this.checkpoint = { id: z.id, ...spawn, flags: [...this.flags], objective: this.objective, stats: { ...this.stats }, explored: packCells(this.explored) };
    this.emit('checkpoint', this.checkpoint);
  }

  /** Loads a checkpoint: from disk on Continue, or the latest one after being caught. */
  restore(checkpoint = this.checkpoint, { restart = false } = {}) {
    const restarts = this.stats.restarts + (restart ? 1 : 0);
    if (!restart && checkpoint.stats) this.stats = { ...checkpoint.stats };
    else this.stats.restarts = restarts;
    this.checkpoint = checkpoint;
    this.flags = new Set([...checkpoint.flags, ...(this.level.def.always ?? [])]);
    // Saves keep the objective as text, so older wording is translated.
    this.objective = this.level.def.renamed?.[checkpoint.objective] ?? checkpoint.objective ?? '';
    this.timers = [];
    this.errand = null;
    // Being caught costs progress, not what you learned about the building.
    if (!restart) this.explored = unpackCells(checkpoint.explored, this.explored.length) ?? this.#exploredFromFlags();
    this.rebuild();
    Object.assign(this.player, {
      x: checkpoint.x, y: checkpoint.y, crouching: false, hidden: null, hacking: null, masked: false, moving: false,
      angle: this.level.start.angle ?? 0,
    });
    this.guards.forEach((g) => g.reset(this.has('lockdown')));
    this.drones.forEach((d) => d.reset(this.has('lockdown')));
    this.alertedBy = null;
    this.cameras.forEach((c) => c.reset());
    this.beams.forEach((b) => b.reset());
    this.frozen = false;
    this.explore();
    this.emit('restored', checkpoint);
  }

  /** 0 hidden, 1 about to be caught. Drives HUD and music. */
  get threat() {
    let t = 0;
    for (const g of this.guards) t = Math.max(t, g.state === 'chase' ? 1 : g.awareness * 0.8);
    for (const c of this.cameras) t = Math.max(t, c.awareness * 0.8);
    for (const d of this.drones) t = Math.max(t, d.awareness * 0.8);
    return t;
  }
}

