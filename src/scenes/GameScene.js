import Phaser from 'phaser';
import { COLORS, DRONE, GUARD, PLAYER, WALL_H } from '../config.js';
import { rng } from '../core/rng.js';
import { viewPolygon } from '../sim/geometry.js';
import { Atlas } from '../render/atlas.js';
import { bakeWalls, paintDeepWalls, paintGround } from '../render/architecture.js';
import { bakeDoors, bakeDrone, bakeProps } from '../render/props.js';
import { bakeCharacter, facing, STEPS } from '../render/character.js';
import { drawBarriers, drawCables, drawCore } from '../render/coreView.js';
import { drawWayfinding } from '../render/wayfinding.js';
import { Lighting, torchLook } from '../render/lighting.js';
import { sheet, surface } from '../render/surface.js';

const DEPTH = { ground: -1000, light: 100000, glow: 100010, cover: 100015, cone: 100020, mark: 100030 };
const CHUNK = 512;
const HOVER = 44; // how high drones fly above their shadow
const OWN = /^(ground-|art-|soft(-\d+)?$|shadow$|lightmap$)/; // textures this scene paints

/** Draws the world. It reads simulation state and never changes it. */
export class GameScene extends Phaser.Scene {
  constructor() {
    super('game');
  }

  init({ world, tick, guide, quality }) {
    this.guide = guide;
    this.world = world;
    this.tick = tick;
    this.view = null;
    this.spare = quality === 'low'; // be careful with graphics memory
    this.artScale = quality === 'low' ? 1.5 : 2;
    this.charScale = quality === 'low' ? 2.5 : 3;
  }

  create() {
    const { level } = this.world;
    // After a change of chapter the old building's art is still in memory.
    for (const key of this.textures.getTextureKeys()) if (OWN.test(key)) this.textures.remove(key);
    this.plain = this.sys.renderer.type === Phaser.CANVAS;
    this.alarm = false;
    this.covers = null;
    this.screenGlow = null;
    this.cameras.main.setBackgroundColor('#080a16');
    this.atlas = new Atlas(this, 'art', this.spare);
    this.#ground(level);
    this.#build(level);
    this.#textures();
    this.atlas.upload();

    this.lighting = new Lighting(this, level, this.world, this.spare);
    this.lighting.bake(this.world.solids);
    this.#glows();
    this.#actors();
    this.#powerLamps();
    this.#air();

    this.cones = this.add.graphics().setDepth(DEPTH.cone).setBlendMode(Phaser.BlendModes.ADD);
    this.live = this.add.graphics().setDepth(DEPTH.glow + 2).setBlendMode(Phaser.BlendModes.ADD);
    this.marks = this.add.graphics().setDepth(DEPTH.mark);
    this.cables = this.add.graphics().setDepth(DEPTH.ground + 2);
    this.wayMarks = this.add.graphics().setDepth(DEPTH.mark - 2);
    this.wayGlow = this.#tint(this.add.image(0, 0, 'soft'), 0xffd23f).setDepth(DEPTH.glow).setBlendMode(Phaser.BlendModes.ADD).setVisible(false);
    this.focusX = this.world.player.x;
    this.focusY = this.world.player.y;
    this.shot = null; // cutscene framing: { x, y, zoom, ease }
    this.zoomNow = 1;
    this.shakeLeft = 0;
    if (this.onResize) this.scale.off('resize', this.onResize);
    this.onResize = () => this.frame();
    this.scale.on('resize', this.onResize);
    this.frame();

    this.heard = [];
    const on = (name, fn) => this.heard.push(this.world.on(name, fn));
    on('door', ({ id }) => {
      this.#openDoor(id);
      this.#syncHidden();
    });
    on('shut', ({ id }) => {
      this.closeDoor(id);
      this.lighting.bake(this.world.solids);
    });
    on('restored', () => this.#syncDoors());
    on('lights', () => this.#relight());
    on('flag', () => {
      this.#syncItems();
      this.#relight();
    });
    on('lure', (p) => this.#pulse(p.x, p.y, COLORS.signal, 5));
    on('step', (s) => {
      if (!s.crouching) this.#ring(s.x, s.y, PLAYER.walkNoise);
    });
    this.#syncDoors();
    this.setStage(null);
    this.events.emit('ready');
  }

  /** Stop listening to the world, because another scene is about to draw it. */
  retire() {
    for (const off of this.heard ?? []) off();
  }

  // ---------- building ----------

  #ground(level) {
    const s = this.artScale;
    const big = sheet(level.width * s, level.height * s, this.spare);
    const c = big.getContext('2d');
    c.scale(s, s);
    c.lineCap = 'round';
    paintGround(c, level);
    paintDeepWalls(c, level);
    for (let y = 0; y < level.height; y += CHUNK) {
      for (let x = 0; x < level.width; x += CHUNK) {
        const key = `ground-${x}-${y}`;
        const w = Math.min(CHUNK, level.width - x);
        const h = Math.min(CHUNK, level.height - y);
        const tex = surface(this.textures, key, w * s, h * s, this.spare);
        tex.context.drawImage(big, x * s, y * s, w * s, h * s, 0, 0, w * s, h * s);
        tex.refresh();
        this.add.image(x, y, key).setOrigin(0).setScale(1 / s).setDepth(DEPTH.ground);
      }
    }
    big.width = big.height = 0; // give the memory back straight away on phones
  }

  #build(level) {
    const s = this.artScale;
    const strips = bakeWalls(this.atlas, level, s);
    bakeProps(this.atlas, level, s);
    bakeDoors(this.atlas, level, s, WALL_H);
    if (level.drones.length) bakeDrone(this.atlas, s + 0.5);
    for (const who of level.def.cast) bakeCharacter(this.atlas, who, this.charScale);
    for (const w of strips) this.atlas.image(w.id, 0, 0).setOrigin(0).setPosition(w.left, w.top).setDepth(w.depth);
    this.propViews = new Map();
    for (const p of level.props) {
      const solid = p.spec.solidRect;
      const depth = solid ? p.y + solid[1] + solid[3] : p.y + p.d;
      this.propViews.set(p.key, this.atlas.image(p.frame, p.x, p.y).setDepth(depth));
    }
    this.doorViews = new Map(
      level.doors.map((d) => [d.id, this.atlas.image(`door-${d.id}`, d.x, d.y).setDepth(d.y + d.h - 0.5)])
    );
  }

  #textures() {
    const soft = surface(this.textures, 'soft', 128, 128, this.spare);
    const g = soft.context.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.25, 'rgba(255,255,255,.45)');
    g.addColorStop(0.6, 'rgba(255,255,255,.1)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    soft.context.fillStyle = g;
    soft.context.fillRect(0, 0, 128, 128);
    soft.refresh();
    const sh = surface(this.textures, 'shadow', 64, 32, this.spare);
    sh.context.scale(1, 0.5);
    const g2 = sh.context.createRadialGradient(32, 32, 0, 32, 32, 32);
    g2.addColorStop(0, 'rgba(5,7,20,.85)');
    g2.addColorStop(0.55, 'rgba(5,7,20,.5)');
    g2.addColorStop(1, 'rgba(5,7,20,0)');
    sh.context.fillStyle = g2;
    sh.context.fillRect(0, 0, 64, 64);
    sh.refresh();
  }

  /** Colour a glow. Without WebGL Phaser can't tint, and every light would burn white, so those are painted. */
  #tint(img, color) {
    if (!this.plain) return img.setTint(color);
    const key = `soft-${color}`;
    if (!this.textures.exists(key)) {
      const tex = surface(this.textures, key, 128, 128, this.spare);
      const c = tex.context;
      c.drawImage(this.textures.get('soft').source[0].image, 0, 0);
      c.globalCompositeOperation = 'source-in';
      c.fillStyle = `#${color.toString(16).padStart(6, '0')}`;
      c.fillRect(0, 0, 128, 128);
      tex.refresh();
    }
    return img.texture.key === key ? img : img.setTexture(key);
  }

  #glows() {
    // Multiplied light can't exceed the paint's own brightness, so each real
    // light also adds a little colour on top. This is what makes lamps feel hot.
    this.lightViews = [];
    for (const l of this.world.level.lights) {
      if (l.decor || l.flicker) continue;
      const halo = this.#tint(this.add.image(l.x, l.y, 'soft'), Phaser.Display.Color.HexStringToColor(l.c).color).setDepth(DEPTH.glow - 1).setBlendMode(Phaser.BlendModes.ADD)
        .setAlpha(0.2 * l.i).setDisplaySize(l.r * 1.7, l.r * 1.35);
      this.lightViews.push({ halo, on: () => this.world.lightOn(l) });
    }
    for (const [x, y, w, h, color, r, a, unless] of this.lighting.glows) {
      if (!r) continue;
      const img = this.add.image(x + w / 2, y + h / 2, 'soft').setDepth(DEPTH.glow).setBlendMode(Phaser.BlendModes.ADD);
      this.#tint(img, Phaser.Display.Color.HexStringToColor(color).color).setAlpha(a * 0.5);
      img.setDisplaySize(Math.max(w * 1.6, r * 2), Math.max(h * 1.6, r * 1.7));
      if (r === 210) this.screenGlow = img;
      if (unless) this.lightViews.push({ halo: img, on: () => !this.world.has(unless) });
    }
    this.#relight(false);
  }

  #relight(bake = true) {
    for (const { halo, on } of this.lightViews) halo.setVisible(on());
    if (bake) this.lighting.bake(this.world.solids);
  }

  /** Secret rooms would show over the wall tops, so cover them until found. */
  #syncHidden() {
    this.covers ??= (this.world.level.def.hidden ?? []).map(([door, x, y, w, h]) => {
      const d = this.world.level.def.doors.find((q) => q.id === door);
      const below = d.y >= y + h; // the door is in the room's south wall
      const top = below ? (y - 1) * 32 - WALL_H : (d.y + 1) * 32 - WALL_H;
      const end = below ? (d.y + 1) * 32 - WALL_H - 32 : (y + h + 1) * 32;
      const view = this.add.rectangle((x - 1) * 32, top, (w + 2) * 32, end - top, 0x040614).setOrigin(0).setDepth(DEPTH.cover);
      return { door, view };
    });
    for (const { door, view } of this.covers) {
      const open = this.world.has(`open:${door}`);
      this.tweens.killTweensOf(view);
      if (!open) view.setAlpha(1);
      else if (view.alpha > 0) this.tweens.add({ targets: view, alpha: 0, duration: 500 });
    }
  }

  #syncItems() {
    for (const p of this.world.level.props) {
      if (p.taken) this.atlas.swap(this.propViews.get(p.key), this.world.has(p.taken) ? p.emptyFrame : p.frame);
    }
  }

  #actor(name) {
    return {
      name,
      shadow: this.add.image(0, 0, 'shadow').setDisplaySize(30, 14),
      sprite: this.atlas.image(`${name}-s-0-i0`, 0, 0),
      ghost: this.atlas.image(`${name}-s-0-i0`, 0, 0).setDepth(DEPTH.light + 5).setVisible(false),
      travel: 0,
      lx: 0,
      ly: 0,
      speed: 0,
    };
  }

  #actors() {
    this.cast = [];
    this.stage = null;
    const actor = (name) => this.#actor(name);
    this.hero = actor('builder');
    this.hero.ghost.setTintFill(COLORS.signal);
    this.guardViews = this.world.guards.map((g) => {
      const v = actor('guard');
      v.ghost.setTintFill(COLORS.amber);
      v.guard = g;
      return v;
    });
    this.droneViews = this.world.drones.map((d) => ({
      d, h: 0, p: d.x,
      shadow: this.add.image(0, 0, 'shadow').setDisplaySize(34, 15),
      body: this.atlas.image('drone-0', 0, 0),
      eye: this.add.image(0, 0, 'soft').setDisplaySize(20, 20).setDepth(DEPTH.glow).setBlendMode(Phaser.BlendModes.ADD),
    }));
    this.cameraViews = this.world.cameras.filter((c) => !c.def.spin).map((cam) => {
      const body = this.add.graphics().setDepth(cam.y + 60);
      const led = this.add.image(cam.x, cam.y - 26, 'soft').setDisplaySize(26, 26).setDepth(DEPTH.glow).setBlendMode(Phaser.BlendModes.ADD);
      return { cam, body, led };
    });
  }

  /** Small lamps that show at a glance whether a powered device is live. */
  #powerLamps() {
    this.lamps = this.world.level.interactables.flatMap((it) =>
      (it.requires ?? []).filter(([flag]) => flag.startsWith('power:')).map(([flag]) => ({
        flag, img: this.add.image(it.x, it.y - 42, 'soft').setDisplaySize(34, 34).setDepth(DEPTH.glow + 1).setBlendMode(Phaser.BlendModes.ADD),
      }))
    );
  }

  /** Dust indoors, mist and moths outdoors. A few dozen sprites, recycled. */
  #air() {
    const r = rng(5);
    this.dust = Array.from({ length: 34 }, () => {
      const img = this.add.image(0, 0, 'soft').setDepth(DEPTH.glow).setBlendMode(Phaser.BlendModes.ADD);
      this.#tint(img, 0xffe9c4).setDisplaySize(5, 5);
      return { img, x: r() * 900, y: r() * 600, vx: r.range(-5, 5), vy: r.range(-6, -1.5), p: r() * 6 };
    });
    const outside = this.world.level.grid.includes('court');
    this.mist = Array.from({ length: outside ? 6 : 0 }, (_, i) => {
      const img = this.add.image(0, 0, 'soft').setDepth(DEPTH.glow - 2).setBlendMode(Phaser.BlendModes.ADD);
      this.#tint(img, 0x7d92cc).setDisplaySize(620, 210).setAlpha(0.07);
      return { img, x: i * 260, y: (25.5 + r() * 9) * 32, v: r.range(5, 11) };
    });
    this.moths = this.world.level.lights.filter((l) => l.lamp).flatMap((l) =>
      Array.from({ length: 3 }, (_, i) => ({
        img: this.#tint(this.add.image(0, 0, 'soft'), 0xfff0cf).setDisplaySize(4.5, 4.5).setDepth(DEPTH.glow + 1), l, p: i * 2.1 + l.x,
      }))
    );
  }

  // ---------- framing ----------

  frame() {
    const { width, height } = this.scale.gameSize;
    const css = window.innerHeight;
    const units = css < 500 ? 370 : 470; // world units visible top to bottom
    // Always show enough to plan a route, even in a tall window; never so much
    // that an ultrawide screen gives the level away.
    // A phone held upright trades width for size, or the characters become specks.
    this.upright = height > width && window.innerWidth <= 700;
    this.baseZoom = Math.max(Math.min(height / units, width / (this.upright ? 470 : 640)), width / 1050);
    this.cameras.main.setZoom(this.baseZoom);
    this.lighting.resize(width / (this.baseZoom * 0.86), height / (this.baseZoom * 0.86));
  }

  setShot(shot, { cut = false } = {}) {
    this.shot = shot;
    if (shot && cut) {
      this.focusX = shot.x;
      this.focusY = shot.y;
      this.zoomNow = shot.zoom ?? 1;
    }
  }

  /**
   * Cutscene staging. Live guards leave the frame; extras listed in `cast`
   * walk their paths. Pass null to hand the stage back to the simulation.
   */
  setStage(stage) {
    for (const a of this.cast) [a.sprite, a.shadow, a.ghost].forEach((o) => o.destroy());
    this.stage = stage;
    this.alarm = Boolean(stage?.alarm);
    // Between scenes the epilogue's people stay where they are.
    this.cast = (stage ? stage.cast ?? [] : this.world.level.def.extras ?? []).map((def) => {
      const v = this.#actor(def.who);
      const [first, ...rest] = def.path.map(([x, y]) => ({ x: x * 32, y: y * 32 }));
      if (def.who === 'commander') v.sprite.setScale(v.sprite.scale * 1.16);
      v.body = { ...first, angle: ((def.look ?? 90) * Math.PI) / 180, todo: rest, def };
      v.loop = def.loop ? def.path.map(([x, y]) => ({ x: x * 32, y: y * 32 })) : null;
      v.lx = first.x;
      v.ly = first.y;
      return v;
    });
  }

  #moveCast(dt, t) {
    for (const v of this.cast) {
      const b = v.body;
      const to = b.todo[0];
      if (to) {
        const dx = to.x - b.x;
        const dy = to.y - b.y;
        const d = Math.hypot(dx, dy);
        const step = b.def.speed * dt;
        if (d <= step) {
          b.todo.shift();
          if (!b.todo.length && v.loop) b.todo = [...v.loop];
          if (!b.todo.length && b.def.look !== undefined) b.angle = (b.def.look * Math.PI) / 180;
        } else {
          b.x += (dx / d) * step;
          b.y += (dy / d) * step;
          b.angle = Math.atan2(dy, dx);
        }
      }
      this.#pose(v, b, dt, t, false, true);
    }
  }

  shake(time = 0.3) {
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) this.shakeLeft = time;
  }

  snapCamera() {
    this.focusX = this.world.player.x;
    this.focusY = this.world.player.y;
  }

  #camera(dt) {
    const cam = this.cameras.main;
    const { level, player: p } = this.world;
    const s = this.shot;
    let tx = p.x;
    let ty = p.y - 16;
    let zoom = 1;
    let ease = 5;
    if (s) {
      ({ x: tx, y: ty } = s);
      zoom = s.zoom ?? 1;
      ease = s.ease ?? 1.6;
    } else if (p.hacking) {
      // Slide the action left (or up) so the phone never covers the player.
      if (this.upright) ty += (this.scale.height / this.baseZoom) * 0.2;
      else tx += (this.scale.width / this.baseZoom) * 0.17;
      zoom = 1.12;
    } else if (p.hidden) {
      zoom = 1.12;
    } else if (p.moving) {
      tx += Math.cos(p.angle) * 34;
      ty += Math.sin(p.angle) * 26;
    }
    const k = 1 - Math.exp(-ease * dt);
    const kz = 1 - Math.exp(-3 * dt);
    this.focusX += (tx - this.focusX) * k;
    this.focusY += (ty - this.focusY) * k;
    this.zoomNow += (zoom - this.zoomNow) * kz;
    cam.setZoom(this.baseZoom * this.zoomNow);
    const hw = cam.width / cam.zoom / 2;
    const hh = cam.height / cam.zoom / 2;
    const clamp = (v, half, size) => (size < half * 2 ? size / 2 : Phaser.Math.Clamp(v, half, size - half));
    let x = clamp(this.focusX, hw, level.width);
    // Upright, thumbs and speech cover the bottom: let the view run past the map edge.
    let y = clamp(this.focusY, hh, level.height + (this.upright ? hh * 0.6 : 0));
    if (this.shakeLeft > 0) {
      this.shakeLeft -= dt;
      x += (Math.random() - 0.5) * 12 * this.shakeLeft;
      y += (Math.random() - 0.5) * 12 * this.shakeLeft;
    }
    cam.centerOn(x, y);
    this.view = new Phaser.Geom.Rectangle(x - hw, y - hh, hw * 2, hh * 2);
  }

  // ---------- per frame ----------

  update(time, delta) {
    const dt = Math.min(delta, 60) / 1000;
    this.tick(dt);
    const t = time / 1000;
    const { world } = this;
    this.#camera(dt);

    const p = world.player;
    const { stage } = this;
    this.#pose(this.hero, p, dt, t, p.crouching, !p.hidden && (!stage || stage.hero));
    for (const v of this.guardViews) this.#pose(v, v.guard, dt, t, false, !stage);
    this.#drones(dt, t, !stage);
    this.#moveCast(dt, t);
    this.lighting.update(this.view, world, t, { alarm: this.alarm || world.has('lockdown'), stage });
    if (stage) {
      this.cones.clear();
      this.marks.clear();
    } else {
      this.#cones();
      this.#marks(t);
    }
    this.#wayfinding(t, !stage && !this.shot);
    this.#securityCameras(t);
    const { core } = world.level.def;
    this.live.clear();
    if (world.beams.length || world.level.fields.length) drawBarriers(this.live, world, t, this.view);
    this.cables.clear();
    if (world.level.def.cables) drawCables(this.cables, world, t);
    if (core) drawCore(this.live, core, world, t);
    for (const { flag, img } of this.lamps) {
      const on = world.has(flag);
      this.#tint(img, on ? COLORS.signal : COLORS.forge).setAlpha(on ? 0.95 : Math.sin(t * 3) > 0.6 ? 0.5 : 0.08);
    }
    this.#drift(dt, t);
    this.screenGlow?.setAlpha(0.26 + Math.sin(t * 1.3) * 0.05 + (this.shot?.pulse ? Math.abs(Math.sin(t * 5)) * 0.12 : 0));
  }

  #pose(v, a, dt, t, crouch, visible) {
    const dist = Math.hypot(a.x - v.lx, a.y - v.ly);
    v.lx = a.x;
    v.ly = a.y;
    v.speed += ((dist < 40 ? dist / Math.max(dt, 0.001) : 0) - v.speed) * Math.min(1, dt * 14);
    const walking = v.speed > 12;
    // Legs advance with distance covered, so feet never slide.
    v.travel = walking ? v.travel + dist / (crouch ? 40 : 54) : 0;
    const { dir, flip } = facing(a.angle);
    const gait = crouch ? 'c' : 's';
    const step = walking ? `w${Math.floor(v.travel * STEPS) % STEPS}` : `i${Math.sin(t * 2.2) > 0 ? 1 : 0}`;
    const id = `${v.name}-${gait}-${dir}-${step}`;
    this.atlas.swap(v.sprite, id);
    v.sprite.setFlipX(flip).setPosition(a.x, a.y).setDepth(a.y + 4).setVisible(visible);
    v.shadow.setPosition(a.x + 1, a.y + 1).setDepth(a.y - 30).setVisible(visible);
    const covered = visible && this.#occluded(a);
    v.ghost.setVisible(covered);
    if (covered) {
      this.atlas.swap(v.ghost, id);
      v.ghost.setFlipX(flip).setPosition(a.x, a.y).setAlpha(0.3);
    }
  }

  /** Standing behind something tall: show a silhouette so nobody gets lost. */
  #occluded(a) {
    return this.world.solids.some((s) => s.tall && a.x > s.x - 4 && a.x < s.x + s.w + 4 && a.y < s.y + 2 && a.y > s.y - WALL_H + 6);
  }

  #poly(g, ox, oy, pts, color, alpha) {
    g.fillStyle(color, alpha);
    g.beginPath();
    g.moveTo(ox, oy);
    for (const q of pts) g.lineTo(q.x, q.y);
    g.closePath();
    g.fillPath();
  }

  #drones(dt, t, visible) {
    for (const v of this.droneViews) {
      const { d } = v;
      const up = d.state !== 'docked';
      v.h += ((up ? HOVER + Math.sin(t * 2.4 + v.p) * 2.5 : 9) - v.h) * Math.min(1, dt * 3);
      const { hex } = torchLook(d);
      const y = d.y - v.h;
      v.shadow.setPosition(d.x, d.y).setDepth(d.y - 30).setAlpha(up ? 0.6 : 1).setVisible(visible);
      this.atlas.swap(v.body, `drone-${up ? Math.floor(t * 30) % 3 : 0}`);
      v.body.setPosition(d.x, y).setDepth(d.y + 60).setVisible(visible).setRotation(up ? Math.cos(d.heading) * 0.1 : 0);
      this.#tint(v.eye, hex).setPosition(d.x + Math.cos(d.angle) * 7, y + 5 + Math.sin(d.angle) * 3).setAlpha(up ? 0.95 : 0.15).setVisible(visible);
    }
  }

  #cones() {
    const g = this.cones.clear();
    const { world, view } = this;
    const draw = (o, half, range, color, strong) => {
      if (o.x < view.x - range || o.x > view.right + range || o.y < view.y - range || o.y > view.bottom + range) return;
      // Two layers: everything in sight, and what stays in sight if you crouch.
      // The dimmer band behind low cover is exactly where crouching keeps you safe.
      const full = viewPolygon(world.solids, o.x, o.y, o.angle, half, range, 64);
      const low = o.high ? full : viewPolygon(world.solids, o.x, o.y, o.angle, half, range, 64, true);
      this.#poly(g, o.x, o.y, full, color, strong ? 0.07 : 0.035);
      this.#poly(g, o.x, o.y, low, color, strong ? 0.13 : 0.08);
      g.lineStyle(1.1, color, strong ? 0.5 : 0.26);
      g.beginPath();
      low.forEach((q, i) => (i ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y)));
      g.strokePath();
    };
    for (const gd of world.guards) draw(gd, GUARD.fov, GUARD.range, torchLook(gd).hex, gd.awareness > 0.3);
    for (const c of world.cameras) {
      if (c.on(world)) draw(c, c.fov, c.range, c.awareness > 0.05 ? 0xff5c45 : 0xff9a70, c.awareness > 0.05);
    }
    for (const d of world.drones) if (d.state !== 'docked') draw(d, DRONE.fov, DRONE.range, torchLook(d).hex, d.awareness > 0.2);
  }

  #marks(t) {
    const g = this.marks.clear();
    const { world } = this;
    const meter = (x, y, value, hot) => {
      if (value < 0.04) return;
      const r = 7.5;
      g.fillStyle(0x0a0f22, 0.82).fillCircle(x, y, r + 2.4);
      g.lineStyle(3, hot ? 0xff5c45 : 0xffb65c, 1);
      g.beginPath();
      g.arc(x, y, r - 0.6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, value));
      g.strokePath();
      g.fillStyle(hot ? 0xff5c45 : 0xece4d4, 1);
      g.fillRect(x - 1.1, y - 4.2, 2.2, 5);
      g.fillRect(x - 1.1, y + 2.2, 2.2, 2.2);
    };
    for (const gd of world.guards) meter(gd.x, gd.y - 62 - (gd.state === 'chase' ? Math.abs(Math.sin(t * 9)) * 3 : 0), gd.state === 'chase' ? 1 : gd.awareness, gd.state === 'chase');
    for (const d of world.drones) meter(d.x, d.y - HOVER - 24, d.awareness, d.awareness > 0.8);
    for (const c of world.cameras) {
      meter(c.x, c.y - 46, c.awareness, c.awareness > 0.8);
      if (c.looped > 0) {
        g.fillStyle(0x0a0f22, 0.82).fillCircle(c.x, c.y - 46, 9.5);
        g.lineStyle(3, COLORS.signal, 1);
        g.beginPath();
        g.arc(c.x, c.y - 46, 6.6, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * c.looped) / 32);
        g.strokePath();
      }
    }

    // Corner brackets around whatever the interact button will use.
    const it = world.focus;
    if (it && !world.player.hidden) {
      const s = 13 + Math.sin(t * 4) * 1.2;
      const y = it.y - 29; // frame the device, not the floor in front of it
      g.lineStyle(1.8, it.type === 'hack' ? COLORS.signal : COLORS.bone, 0.95);
      for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        g.beginPath();
        g.moveTo(it.x + sx * s, y + sy * (s - 5));
        g.lineTo(it.x + sx * s, y + sy * s);
        g.lineTo(it.x + sx * (s - 5), y + sy * s);
        g.strokePath();
      }
    } else if (world.player.hidden) {
      g.lineStyle(1.4, COLORS.signal, 0.5 + Math.sin(t * 2) * 0.2);
      const h = world.player.hidden;
      g.strokeRoundedRect(h.x - 33, h.y - 56, 66, 50, 4);
    }
  }

  #wayfinding(t, on) {
    this.wayMarks.clear();
    const glow = on ? drawWayfinding(this.wayMarks, this.world, this.guide(), t) : null;
    this.wayGlow.setVisible(Boolean(glow));
    if (glow) this.wayGlow.setPosition(glow.x, glow.y).setDisplaySize(glow.size * 1.3, glow.size).setAlpha(glow.alpha * (0.85 + Math.sin(t * 2.4) * 0.15));
  }

  #securityCameras(t) {
    for (const { cam, body, led } of this.cameraViews) {
      const y = cam.y - 26;
      const dx = Math.cos(cam.angle);
      const dy = Math.sin(cam.angle) * 0.6;
      body.clear();
      body.lineStyle(3, 0x2b3150).lineBetween(cam.x, y - 6, cam.x, y);
      body.lineStyle(9, 0x0f1428).lineBetween(cam.x - dx * 5, y - dy * 5, cam.x + dx * 10, y + dy * 10);
      body.lineStyle(6.5, 0xd8d3c8).lineBetween(cam.x - dx * 4, y - dy * 4, cam.x + dx * 8, y + dy * 8);
      body.fillStyle(0x0f1428).fillCircle(cam.x + dx * 10, y + dy * 10, 3.2);
      led.setPosition(cam.x + dx * 11, y + dy * 11);
      const dead = cam.looped <= 0 && !cam.on(this.world);
      this.#tint(led, cam.looped > 0 ? COLORS.signal : COLORS.forge).setAlpha(dead ? 0 : cam.looped > 0 ? 0.9 : 0.6 + Math.sin(t * 5) * 0.3);
    }
  }

  #drift(dt, t) {
    const { view } = this;
    const wrap = (v, lo, size) => lo + ((((v - lo) % size) + size) % size);
    const outdoors = this.world.level.at(Math.floor(this.focusX / 32), Math.floor(this.focusY / 32)) === 'court';
    for (const d of this.dust) {
      d.x += (d.vx + Math.sin(t + d.p) * 3) * dt;
      d.y += d.vy * dt;
      d.img.setPosition(wrap(d.x, view.x, view.width), wrap(d.y, view.y, view.height));
      d.img.setAlpha((outdoors ? 0.1 : 0.22) + Math.sin(t * 1.4 + d.p) * 0.09);
    }
    for (const m of this.mist) {
      m.x += m.v * dt;
      m.img.setPosition(wrap(m.x, -200, 1800), m.y);
    }
    for (const m of this.moths) {
      const a = t * 2.6 + m.p;
      m.img.setPosition(m.l.x + Math.sin(a * 1.3) * 15 + Math.sin(a * 3.7) * 4, m.l.y - 76 + Math.cos(a) * 9);
    }
  }

  // ---------- moments ----------

  #slideDoor(id, from, to, duration) {
    const v = this.doorViews.get(id);
    const w = v.frame.width;
    v.sliding?.remove();
    v.setVisible(true);
    v.sliding = this.tweens.addCounter({
      from, to, duration, ease: 'Cubic.easeInOut',
      onUpdate: (tw) => v.setCrop(w * (1 - tw.getValue()), 0, w * tw.getValue(), v.frame.height),
      onComplete: () => v.setVisible(to > 0),
    });
  }

  #openDoor(id) {
    this.#slideDoor(id, 1, 0, 620);
    const d = this.world.level.doors.find((q) => q.id === id);
    if (d) this.#pulse(d.x + d.w / 2, d.y + d.h / 2, COLORS.signal, 2);
    this.lighting.bake(this.world.solids);
  }

  /** Cutscene only: shuts a door on screen without changing the simulation. */
  closeDoor(id) {
    this.#slideDoor(id, 0, 1, 1100);
  }

  #syncDoors() {
    for (const [id, v] of this.doorViews) {
      v.sliding?.remove();
      v.setCrop();
      v.setVisible(!this.world.has(`open:${id}`));
    }
    this.#relight();
    this.#syncItems();
    this.#syncHidden();
    this.snapCamera();
  }

  /** Footstep noise, drawn at its true radius so players can learn it by eye. */
  #ring(x, y, radius) {
    if (!this.world.guards.some((g) => Math.hypot(g.x - x, g.y - y) < 330)) return;
    const c = this.add.circle(x, y, radius).setStrokeStyle(1.2, COLORS.bone, 0.28).setDepth(DEPTH.cone).setScale(0.2);
    this.tweens.add({ targets: c, scale: 1, alpha: 0, duration: 520, ease: 'Quad.easeOut', onComplete: () => c.destroy() });
  }

  #pulse(x, y, color, count) {
    for (let i = 0; i < count; i++) {
      const c = this.add.circle(x, y, 90).setStrokeStyle(2, color, 0.8).setDepth(DEPTH.cone).setScale(0.1);
      this.tweens.add({ targets: c, scale: 1, alpha: 0, delay: i * 380, duration: 900, onComplete: () => c.destroy() });
    }
  }
}
