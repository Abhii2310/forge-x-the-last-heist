import { TILE } from '../config.js';
// Live light drawn over the vault every frame: the core itself, curtains on a
// beat, and solid barriers. All of it goes into one additive graphics object.

const RED = 0xff5a36;
const HOT = 0xffc2a8;
const ICE = 0x8fe6ff;
const AMBER = 0xffc24d;

/** An ellipse drawn as separate strokes, so it can be seen to turn. */
function brokenRing(g, x, y, rx, ry, turn, parts, gap, width, color, alpha) {
  g.lineStyle(width, color, alpha);
  const span = (Math.PI * 2) / parts;
  for (let i = 0; i < parts; i++) {
    g.beginPath();
    for (let k = 0; k <= 10; k++) {
      const a = turn + i * span + (k / 10) * span * (1 - gap);
      const px = x + Math.cos(a) * rx;
      const py = y + Math.sin(a) * ry;
      if (k) g.lineTo(px, py);
      else g.moveTo(px, py);
    }
    g.strokePath();
  }
}

const orb = (g, x, y, r, color, hot, a) => {
  g.fillStyle(color, 0.1 * a).fillCircle(x, y, r * 2.5);
  g.fillStyle(color, 0.2 * a).fillCircle(x, y, r * 1.6);
  g.fillStyle(color, 0.75 * a).fillCircle(x, y, r);
  g.fillStyle(hot, 0.9 * a).fillCircle(x, y, r * 0.55);
};

/** FORGE X. One ring for each layer still up; calm and boxed once isolated; nothing once shut down. */
export function drawCore(g, core, world, t) {
  const x = core.x * 32;
  const y = core.y * 32 - 78;
  if (world.has('core:off')) return;
  if (world.has('core:isolated')) {
    orb(g, x, y, 13 + Math.sin(t * 1.1) * 1.2, 0x3f9cc0, 0xd9fbff, 0.8);
    // a glass case round it: four uprights and two frames
    const [w, d, h] = [40, 17, 54];
    g.lineStyle(1.8, ICE, 0.8);
    for (const s of [-h / 2, h / 2]) g.strokePoints([{ x: x - w, y: y + s }, { x, y: y + s - d }, { x: x + w, y: y + s }, { x, y: y + s + d }], true, true);
    for (const [dx, dy] of [[-w, 0], [0, d], [w, 0], [0, -d]]) g.lineBetween(x + dx, y + dy - h / 2, x + dx, y + dy + h / 2);
    g.fillStyle(ICE, 0.06).fillPoints([{ x: x - w, y: y - h / 2 }, { x, y: y - h / 2 - d }, { x: x + w, y: y - h / 2 }, { x: x + w, y: y + h / 2 }, { x, y: y + h / 2 + d }, { x: x - w, y: y + h / 2 }], true);
    return;
  }
  const down = ['layer:shield', 'layer:reason', 'layer:grip'].filter((f) => world.has(f)).length;
  const fear = down === 3 ? 1 : 0;
  const beat = 1 + Math.sin(t * (2 + down * 1.6)) * 0.06 + (fear ? Math.sin(t * 31) * 0.04 : 0);
  g.fillStyle(RED, 0.1).fillTriangle(x - 34, y + 92, x + 34, y + 92, x, y - 20);
  g.fillStyle(HOT, 0.12).fillTriangle(x - 12, y + 92, x + 12, y + 92, x, y - 20);
  orb(g, x, y, (27 - down * 4) * beat, RED, HOT, 1 - down * 0.12);
  if (!world.has('layer:shield')) {
    brokenRing(g, x, y, 82, 30, t * 0.5, 3, 0.16, 7, RED, 0.75);
    brokenRing(g, x, y, 82, 30, t * 0.5, 3, 0.16, 2, HOT, 0.9);
  }
  if (!world.has('layer:reason')) brokenRing(g, x, y, 60, 46, -t * 0.8, 9, 0.35, 3.4, RED, 0.8);
  if (!world.has('layer:grip')) brokenRing(g, x, y, 42, 50, t * 1.2, 4, 0.5, 3, HOT, 0.7);
  for (let i = 0; i < 9 - down * 3; i++) { // scraps of work, still being pulled in
    const k = (t * 0.24 + i / 9) % 1;
    const a = i * 2.4 + k * 2.6;
    g.fillStyle(HOT, (1 - k) * 0.8).fillRect(x + Math.cos(a) * (130 * (1 - k) + 12), y + Math.sin(a) * (60 * (1 - k) + 8), 3.4, 2.4);
  }
}

/** A curtain seen edge-on: posts, then a sheet of light as tall as the wall. */
function sheet(g, r, color, strength, t, seed) {
  const x = r.x + r.w / 2;
  const top = r.y - 34;
  const h = r.h + 30;
  g.fillStyle(color, 0.1 * strength).fillRect(x - 17, top, 34, h);
  g.fillStyle(color, 0.28 * strength).fillRect(x - 6, top, 12, h);
  g.fillStyle(color, 0.95 * strength).fillRect(x - 1.8, top, 3.6, h);
  for (let i = 0; i < 4; i++) {
    const k = (t * 0.5 + i / 4 + seed) % 1;
    g.fillStyle(0xffffff, 0.5 * strength).fillRect(x - 1.4, top + k * h, 2.8, 12);
  }
}
const posts = (g, r, color, a) => {
  const x = r.x + r.w / 2;
  for (const y of [r.y - 4, r.y + r.h - 8]) g.fillStyle(color, a).fillRect(x - 5, y, 10, 4);
};

export function drawBarriers(g, world, t, view) {
  const near = (r) => r.x > view.x - 60 && r.x < view.right + 60;
  world.level.fields.forEach((f, i) => {
    if (!near(f)) return;
    const open = world.has(f.unless);
    posts(g, f, open ? 0x7fe8bd : AMBER, 0.9);
    if (!open) sheet(g, f, AMBER, 0.85, t, i * 0.3);
  });
  world.beams.forEach((b, i) => {
    const r = b.def;
    if (!near(r)) return;
    const x = r.x + r.w / 2;
    posts(g, r, b.state === 'dead' ? 0x7fe8bd : b.state === 'off' ? 0x5c6f9c : RED, 0.9);
    if (b.state === 'dead') return;
    // The line on the floor never goes out, so nobody walks into one by surprise.
    g.fillStyle(RED, 0.4).fillRect(x - 1, r.y, 2, r.h);
    if (b.state === 'on') sheet(g, r, RED, 1, t, i * 0.3);
    if (b.state === 'warn' && Math.sin(t * 34) > -0.2) sheet(g, r, AMBER, 0.28, t, i * 0.3);
  });
}

/** Cables lying on the floor. A live one glows, with a pulse running the way the current goes. */
export function drawCables(g, world, t) {
  for (const { on, c, pts } of world.level.def.cables) {
    const live = world.has(on);
    const color = parseInt(c.slice(1), 16);
    const at = pts.map(([x, y]) => ({ x: x * TILE, y: y * TILE }));
    const trace = (w, col, a) => {
      g.lineStyle(w, col, a).beginPath().moveTo(at[0].x, at[0].y);
      for (const p of at.slice(1)) g.lineTo(p.x, p.y);
      g.strokePath();
    };
    trace(6, 0x0b0f22, 0.75);
    if (live) trace(10, color, 0.2);
    trace(2.6, color, live ? 1 : 0.32);
    if (!live) continue;
    const legs = at.slice(1).map((p, i) => ({ from: at[i], to: p, len: Math.hypot(p.x - at[i].x, p.y - at[i].y) }));
    const total = legs.reduce((n, l) => n + l.len, 0);
    for (let d = (t * 110) % 90; d < total; d += 90) {
      let left = d;
      const leg = legs.find((l) => (left <= l.len ? true : ((left -= l.len), false)));
      const k = left / leg.len;
      g.fillStyle(0xffffff, 0.9).fillCircle(leg.from.x + (leg.to.x - leg.from.x) * k, leg.from.y + (leg.to.y - leg.from.y) * k, 2.6);
    }
  }
}
