import Phaser from 'phaser';
import { GUARD, WALL_H } from '../config.js';
import { raycast, viewPolygon } from '../sim/geometry.js';
import { alpha } from './paint.js';
import { sheet, surface } from './surface.js';
import { ARCHIVE_GLOW, ARCHIVE_WALL_GLOW } from './archive.js';
import { isHedge } from './architecture.js';

const RES = 1 / 3; // light is soft, so a third of world resolution is plenty
const AMBIENT = { out: '#2c3868', in: '#272e54', void: '#1a2040' };

/** Surfaces that glow by themselves: [x, y, w, h, colour, bloom radius, bloom strength]. */
const GLOW = {
  lamp: (p) => [[p.w / 2 - 6, p.d / 2 - 84, 12, 14, '#ffe0a0', 62, 0.85]],
  bollard: () => [[1, -10, 7, 4, '#ffdf9e', 20, 0.5]],
  avdesk: () => [[41, -31, 17, 12, '#8fd8ff', 30, 0.4]],
  cabinet: () => [[7, -20, 17, 11, '#8fd8ff', 22, 0.35]],
  vending: () => [[4, -26, 24, 36, '#bfe4ff', 58, 0.5]],
  rack: () => [[3, -28, 34, 48, '#b0402a', 34, 0.25]],
  screen: () => [[4, -74, 262, 80, '#ffb8a0', 210, 0.5]],
  terminal: () => [[4, -30, 26, 18, '#ffb8a0', 36, 0.6]],
  plinth: (p) => (p.item === 'gone' ? [[6, -15, 24, 12, '#c45a40', 24, 0.35]] : []),
  monitors: () => Array.from({ length: 10 }, (_, i) => [8 + (i % 5) * 48, -54 + Math.floor(i / 5) * 25, 42, 20, '#bfdcff', i === 2 ? 120 : 34, 0.28]),
  console: () => [[20, -28, 110, 12, '#8fc4ff', 60, 0.3]],
  breaker: () => [[8, -22, 14, 14, '#ffd75a', 26, 0.4]],
  keysafe: () => [[4, -20, 22, 8, '#8fd8ff', 22, 0.4]],
  shelf: () => [[2, -14, 92, 3, '#c45a40', 34, 0.2]],
  mine: () => [[3, -24, 34, 26, '#8a7a60', 40, 0.35]],
  studydesk: () => [[9, -28, 18, 11, '#8fb0ff', 24, 0.3]],
  labbench: (p) => [[9, -36, 21, 11, '#9fe6f0', 34, 0.34], [p.v === 2 ? 93 : 77, -36, 21, 11, '#a9ccff', 34, 0.34]],
  labdesk: (p) => [[10, -34, 27, 14, ['#9fe6f0', '#b8f0cc', '#ffd29a'][(p.v ?? 1) - 1], 38, 0.36]],
  fume: () => [[8, -30, 40, 14, '#a8e4e4', 30, 0.28]],
  dock: () => [[12, -1, 20, 10, '#ffb65c', 28, 0.4]],
  printer: () => [[11, 1, 12, 7, '#7fe8bd', 22, 0.5]],
  worklamp: (p) => [[-4, -54, 24, 12, '#fff0c0', 54, 0.8, `off:${p.name.toLowerCase()}`]],
  switchbox: () => [[2, -24, 12, 7, '#ffb08a', 16, 0.3]],
  pillar: () => [[7, -13, 16, 12, '#ff8f70', 22, 0.35]],
  generator: () => [[58, -42, 20, 20, '#ffe08a', 24, 0.25]],
  switchgear: () => [[6, -35, 84, 14, '#ffd9a0', 44, 0.3]],
  mast: () => [[9, -70, 8, 6, '#ff5a36', 26, 0.7]],
  transmitter: () => [[10, -25, 46, 14, '#b8a4ff', 46, 0.45]],
  tapes: () => [[6, -6, 36, 8, '#ff9f86', 22, 0.25]],
  recdesk: () => [[8, -32, 20, 11, '#ffcf80', 34, 0.5]],
};
Object.assign(GLOW, ARCHIVE_GLOW);

const WALL_GLOW = {
  windows: (w) => Array.from({ length: Math.round(w / 64) }, (_, i) => {
    const pw = w / Math.round(w / 64);
    return [i * pw + 4, 6, pw - 8, 25, '#ffd79a', 46, 0.34];
  }),
  shutter: (w) => [[w / 2 - 28, 14, 56, 14, '#ff9a78', 40, 0.4], [0, 3, w, 4, '#ff9a78', 0, 0]],
  keypad: () => [[2, 12, 11, 8, '#a8ffdc', 18, 0.45]],
  plaque: (w) => [[2, 4, w - 4, 16, '#b08a4c', 34, 0.18]],
  cardreader: () => [[3, 13, 10, 5, '#ff9a78', 18, 0.45]],
  sign: (w, a) => [[0, a.above ? 0 : 6, w, 10, '#6f86b8', 0, 0]],
  exitsign: (w) => [[0, 0, w, 10, '#ff9a78', 30, 0.5]],
  screens: (w) => Array.from({ length: Math.round(w / 34) }, (_, i) => [i * 34 + 1, 4, 28, 18, '#9fdcf0', 40, 0.3]),
  eye: () => [[4, 12, 10, 10, '#ffc070', 24, 0.6]],
};

Object.assign(WALL_GLOW, ARCHIVE_WALL_GLOW);

export class Lighting {
  constructor(scene, level, world, spare = false) {
    this.scene = scene;
    this.spare = spare;
    this.world = world;
    this.level = level;
    this.base = sheet(level.width * RES, level.height * RES, spare);
    this.ambient = { ...AMBIENT, ...level.def.ambient }; // the epilogue happens in daylight
    this.flickers = [];
    this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.glows = this.#collectGlows();
  }

  #collectGlows() {
    const out = [];
    for (const p of this.level.props) {
      for (const g of GLOW[p.t]?.(p) ?? []) out.push([p.x + g[0], p.y + g[1], ...g.slice(2)]);
    }
    for (const a of this.level.def.wallArt) {
      for (const g of WALL_GLOW[a.t]?.(a.w * 32, a) ?? []) {
        out.push([a.x * 32 + g[0], (a.y + 1) * 32 - WALL_H + g[1], ...g.slice(2)]);
      }
    }
    return out;
  }

  /** Outline of everything a light reaches, with rays aimed at every corner. */
  #reach(solids, x, y, r) {
    const near = solids.filter((s) => s.tall && s.x < x + r && s.x + s.w > x - r && s.y < y + r && s.y + s.h > y - r);
    const angles = [];
    for (let i = 0; i < 120; i++) angles.push((i / 120) * Math.PI * 2 - Math.PI);
    for (const s of near) {
      for (const [cx, cy] of [[s.x, s.y], [s.x + s.w, s.y], [s.x, s.y + s.h], [s.x + s.w, s.y + s.h]]) {
        if (Math.hypot(cx - x, cy - y) > r * 1.5) continue;
        const a = Math.atan2(cy - y, cx - x);
        angles.push(a - 0.0008, a, a + 0.0008);
      }
    }
    angles.sort((a, b) => a - b);
    return angles.map((a) => {
      const dx = Math.cos(a);
      const dy = Math.sin(a);
      const hit = raycast(near, x, y, dx, dy, r);
      // Light climbing a wall that faces the camera.
      const climb = hit.ny === 1 && hit.t < r ? WALL_H : 0;
      return [x + dx * hit.t, y + dy * hit.t - climb];
    });
  }

  #light(c, solids, l, ox = 0, oy = 0) {
    // Five offset copies turn hard shadow edges into soft ones.
    const jitter = [[0, 0], [4, 0], [-4, 0], [0, 4], [0, -4]];
    c.save();
    c.globalCompositeOperation = 'lighter';
    for (const [jx, jy] of jitter) {
      const x = l.x + jx;
      const y = l.y + jy;
      const pts = this.#reach(solids, x, y, l.r);
      const g = c.createRadialGradient((x - ox) * RES, (y - oy) * RES, 0, (x - ox) * RES, (y - oy) * RES, l.r * RES);
      const i = (l.i ?? 1) / jitter.length;
      g.addColorStop(0, alpha(l.c, Math.min(1, i)));
      g.addColorStop(0.28, alpha(l.c, i * 0.72));
      g.addColorStop(0.62, alpha(l.c, i * 0.28));
      g.addColorStop(1, alpha(l.c, 0));
      c.fillStyle = g;
      c.beginPath();
      pts.forEach(([px, py]) => c.lineTo((px - ox) * RES, (py - oy) * RES));
      c.fill();
    }
    c.restore();
  }

  /** Static light only needs redoing when a door changes what it can reach. */
  bake(solids) {
    const { level } = this;
    const c = this.base.getContext('2d');
    c.globalCompositeOperation = 'source-over';
    c.fillStyle = this.ambient.void;
    c.fillRect(0, 0, this.base.width, this.base.height);
    const t = 32 * RES;
    for (let y = 0; y < level.rows; y++) {
      for (let x = 0; x < level.cols; x++) {
        const f = level.at(x, y);
        const outdoors = f === 'court' || (!f && isHedge(level, x, y));
        if (!f && !outdoors) continue;
        c.fillStyle = outdoors ? this.ambient.out : this.ambient.in;
        const up = level.at(x, y - 1) ? 0 : WALL_H * RES;
        c.fillRect(x * t - 0.5, y * t - 0.5 - up, t + 1, t + 1 + up);
      }
    }
    this.flickers = [];
    for (const l of level.lights) {
      if (!this.world.lightOn(l)) continue;
      if (!l.flicker) {
        this.#light(c, solids, l);
        continue;
      }
      const side = Math.ceil(l.r * 2 * RES) + 2;
      const own = sheet(side, side, this.spare);
      this.#light(own.getContext('2d'), solids, l, l.x - l.r, l.y - l.r);
      this.flickers.push({ l, canvas: own });
    }
    c.globalCompositeOperation = 'lighter';
    for (const [x, y, w, h, color, , , unless] of this.glows) {
      if (unless && this.world.has(unless)) continue;
      c.fillStyle = color;
      c.fillRect(x * RES, y * RES, w * RES, h * RES);
    }
  }

  /** (Re)creates the screen-sized light layer. Called on load and on resize. */
  resize(viewW, viewH) {
    const w = Math.ceil(viewW * RES) + 4;
    const h = Math.ceil(viewH * RES) + 4;
    if (this.tex && this.tex.width === w && this.tex.height === h) return;
    const { textures } = this.scene;
    this.sprite?.destroy();
    if (textures.exists('lightmap')) textures.remove('lightmap');
    this.tex = surface(textures, 'lightmap', w, h, this.spare);
    this.sprite = this.scene.add.image(0, 0, 'lightmap').setOrigin(0).setScale(1 / RES).setDepth(100000);
    this.sprite.setBlendMode(Phaser.BlendModes.MULTIPLY);
  }

  /** @param stage set during cutscenes: which live characters are in frame */
  update(view, world, time, { alarm = false, stage = null } = {}) {
    const { context: c, canvas } = this.tex;
    const step = 1 / RES;
    // Snap to the light grid so shadows don't shimmer as the camera moves.
    const ox = Math.floor(view.x / step) * step - step;
    const oy = Math.floor(view.y / step) * step - step;
    this.sprite.setPosition(ox, oy);
    c.globalCompositeOperation = 'source-over';
    c.fillStyle = this.ambient.void;
    c.fillRect(0, 0, canvas.width, canvas.height);
    c.drawImage(this.base, -ox * RES, -oy * RES);
    c.globalCompositeOperation = 'lighter';

    for (const { l, canvas: own } of this.flickers) {
      const n = Math.sin(time * 11 + l.x) * Math.sin(time * 4.3) * Math.sin(time * 1.1);
      c.globalAlpha = n > 0.35 ? 0.35 : 0.92 + Math.sin(time * 50) * 0.04;
      c.drawImage(own, (l.x - l.r - ox) * RES, (l.y - l.r - oy) * RES);
      c.globalAlpha = 1;
    }

    if (alarm) {
      // Lockdown: a slow red breath over the whole building.
      const k = this.calm ? 0.16 : 0.1 + 0.14 * (0.5 + 0.5 * Math.sin(time * 3.2));
      c.fillStyle = alpha('#ff3a22', k);
      c.fillRect(0, 0, canvas.width, canvas.height);
    }
    const p = world.player;
    if (!p.hidden && (!stage || stage.hero)) {
      // Just enough to always find yourself in the dark.
      this.#pool(c, p.x - ox, p.y - 14 - oy, p.hacking ? 62 : 74, p.hacking ? '#5fae94' : '#5c6b9c', 0.55);
    }
    for (const g of stage ? [] : [...world.guards, ...world.drones.filter((d) => d.state !== 'docked')]) {
      const { color } = torchLook(g);
      const fov = g.fov ?? GUARD.fov;
      const range = g.range ?? GUARD.range;
      const hx = g.x + Math.cos(g.angle) * 12;
      const hy = g.y + Math.sin(g.angle) * 12;
      if (hx < view.x - 260 || hx > view.right + 260 || hy < view.y - 260 || hy > view.bottom + 260) continue;
      const pts = viewPolygon(world.solids, g.x, g.y, g.angle, fov, range, g.high ? 48 : 90);
      const grad = c.createRadialGradient((g.x - ox) * RES, (g.y - oy) * RES, 0, (g.x - ox) * RES, (g.y - oy) * RES, range * RES);
      grad.addColorStop(0, alpha(color, 0.95));
      grad.addColorStop(0.45, alpha(color, 0.6));
      grad.addColorStop(0.9, alpha(color, 0.22));
      grad.addColorStop(1, alpha(color, 0));
      c.fillStyle = grad;
      c.beginPath();
      c.moveTo((g.x - ox) * RES, (g.y - oy) * RES);
      for (const q of pts) c.lineTo((q.x - ox) * RES, (q.y - (q.south ? WALL_H : 0) - oy) * RES);
      c.fill();
      this.#pool(c, g.x - ox, g.y - 14 - oy, 46, color, 0.4);
    }
    this.tex.refresh();
  }

  #pool(c, x, y, r, color, a) {
    const g = c.createRadialGradient(x * RES, y * RES, 0, x * RES, y * RES, r * RES);
    g.addColorStop(0, alpha(color, a));
    g.addColorStop(1, alpha(color, 0));
    c.fillStyle = g;
    c.fillRect((x - r) * RES, (y - r) * RES, r * 2 * RES, r * 2 * RES);
  }
}

/** Torch colour doubles as the guard's mood, readable at a glance. */
export function torchLook(g) {
  if (g.high) return g.state === 'track' ? { color: '#ff5c45', hex: 0xff5c45 } : g.state === 'inspect' ? { color: '#ffb04d', hex: 0xffb04d } : { color: '#a9d8ff', hex: 0xa9d8ff };
  if (g.state === 'chase') return { color: '#ff5c45', hex: 0xff5c45 };
  if (g.state === 'patrol' && g.awareness < 0.1) return { color: '#ffe7b8', hex: 0xffe7b8 };
  return { color: '#ffb04d', hex: 0xffb04d };
}
