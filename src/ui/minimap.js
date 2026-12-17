import { TILE } from '../config.js';
import { currentRoom, knownDoors, knownFields, knownPlaces, knownRoute, knows } from '../sim/mapModel.js';

const C = {
  floor: '#1b2547', here: '#2b3b70', edge: '#5f7ac0', prop: '#121933',
  open: '#8fa6dd', locked: '#ff6a48', hide: '#7fe8bd', device: '#8fc4ff', used: '#4d5c8c',
  goal: '#ffd23f', you: '#f6efe0', ink: '#080c1d',
};
const ART = 10; // pixels per tile of the cached floor picture
const still = matchMedia('(prefers-reduced-motion: reduce)');

/**
 * Draws what the player knows, straight from the level's own cells and solids,
 * so it cannot disagree with the building. One instance serves both the corner
 * map (follows the player) and the full map (fits everything explored).
 */
export class Minimap {
  constructor(canvas, { follow = true } = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.follow = follow;
    this.art = document.createElement('canvas');
    this.time = 0;
    this.wait = 0;
    this.routeWait = 0;
    this.route = [];
    this.marker = null;
  }

  /** Floor, walls and furniture. Only redrawn when something new is learned. */
  #paintArt(world) {
    const { level } = world;
    const room = currentRoom(world);
    const key = `${world.mapVersion}/${room}`;
    if (this.key === key && this.level === level) return;
    this.key = key;
    this.level = level;
    const { cols, rows } = level;
    this.art.width = cols * ART;
    this.art.height = rows * ART;
    const c = this.art.getContext('2d');
    const seen = (x, y) => level.at(x, y) && world.explored[y * cols + x];
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        if (!seen(x, y)) continue;
        c.fillStyle = room && level.rooms[y * cols + x] === room ? C.here : C.floor;
        c.fillRect(x * ART, y * ART, ART, ART);
      }
    }
    c.fillStyle = C.prop;
    for (const p of level.props) {
      if (!p.spec.solid || !knows(world, p.x + p.w / 2, p.y + p.d / 2)) continue;
      const [x, y, w, h] = p.spec.solidRect ? [p.x + p.spec.solidRect[0], p.y + p.spec.solidRect[1], p.spec.solidRect[2], p.spec.solidRect[3]] : [p.x, p.y, p.w, p.d];
      c.fillRect((x / TILE) * ART, (y / TILE) * ART, Math.max(2, (w / TILE) * ART), Math.max(2, (h / TILE) * ART));
    }
    // A line where floor meets real wall. Floor that merely runs on unseen stays open.
    c.strokeStyle = C.edge;
    c.lineWidth = 1.6;
    c.beginPath();
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        if (!seen(x, y)) continue;
        for (const [dx, dy, ax, ay, bx, by] of [[0, -1, 0, 0, 1, 0], [1, 0, 1, 0, 1, 1], [0, 1, 0, 1, 1, 1], [-1, 0, 0, 0, 0, 1]]) {
          if (level.at(x + dx, y + dy)) continue;
          c.moveTo((x + ax) * ART, (y + ay) * ART);
          c.lineTo((x + bx) * ART, (y + by) * ART);
        }
      }
    }
    c.stroke();
  }

  /** Scale and offset: world units to canvas pixels. */
  #frame(world, w, h) {
    const { level, player } = world;
    if (this.follow) {
      const k = w / (27 * TILE);
      return { k, ox: w / 2 - player.x * k, oy: h / 2 - player.y * k };
    }
    let [x0, y0, x1, y1] = [Infinity, Infinity, 0, 0];
    world.explored.forEach((on, i) => {
      if (!on) return;
      const x = i % level.cols;
      const y = Math.floor(i / level.cols);
      [x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x + 1), Math.max(y1, y + 1)];
    });
    const pad = 2.5;
    const k = Math.min(w / ((x1 - x0 + pad * 2) * TILE), h / ((y1 - y0 + pad * 2) * TILE), w / (24 * TILE));
    return { k, ox: w / 2 - ((x0 + x1) / 2) * TILE * k, oy: h / 2 - ((y0 + y1) / 2) * TILE * k };
  }

  #updateRoute(world, way, dt) {
    const { target } = way ?? {};
    const { player: p } = world;
    this.routeWait -= dt;
    const id = `${target?.id}/${world.mapVersion}`;
    const moved = Math.hypot(p.x - (this.routeX ?? 1e9), p.y - this.routeY) > 14;
    if (id === this.routeId && (!moved || this.routeWait > 0)) return;
    this.routeId = id;
    this.routeWait = 0.3;
    this.routeX = p.x;
    this.routeY = p.y;
    this.route = !way || p.hidden ? [] : knownRoute(world, target, way.points.slice(1));
  }

  update(dt, world, way) {
    this.time += dt;
    this.wait -= dt;
    if (this.wait > 0) return;
    const step = Math.min(0.25, 1 / 30 - this.wait);
    this.wait = 1 / 30;
    this.draw(world, step, way);
  }

  draw(world, dt = 1, way = null) {
    const { canvas, ctx: c } = this;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) {
      canvas.width = Math.round(w * ratio);
      canvas.height = Math.round(h * ratio);
    }
    this.#paintArt(world);
    const { k, ox, oy } = this.#frame(world, w, h);
    const X = (x) => x * k + ox;
    const Y = (y) => y * k + oy;
    c.setTransform(ratio, 0, 0, ratio, 0, 0);
    c.clearRect(0, 0, w, h);
    c.drawImage(this.art, ox, oy, world.level.width * k, world.level.height * k);

    const size = Math.max(5.5, Math.min(9, k * TILE * 0.95)); // symbols never shrink below readable

    const target = way?.target;
    this.#updateRoute(world, way, dt);
    if (this.route.length > 1) {
      c.save();
      c.strokeStyle = C.goal;
      c.globalAlpha = 0.6;
      c.lineWidth = 1.8;
      c.lineCap = 'round';
      c.setLineDash([0.1, 5]);
      c.lineDashOffset = still.matches ? 0 : -this.time * 7;
      c.beginPath();
      c.moveTo(X(world.player.x), Y(world.player.y));
      for (const p of this.route.slice(1)) c.lineTo(X(p.x), Y(p.y));
      c.stroke();
      c.restore();
    }

    for (const f of knownFields(world)) {
      c.fillStyle = f.open ? C.open : C.locked;
      const x = X(f.x + f.w / 2);
      const y = Y(f.y);
      if (!f.open) c.fillRect(x - 1.6, y, 3.2, f.h * k);
      else for (const q of [y, y + f.h * k - 2]) c.fillRect(x - 2.5, q, 5, 2);
    }
    for (const d of knownDoors(world)) this.#door(c, X(d.x), Y(d.y + d.h / 2), d.w * k, d.open, size);
    for (const p of knownPlaces(world)) {
      if (p.id !== target?.id) this.#place(c, X(p.x), Y(p.y) - size * 0.4, p, size);
    }
    if (way?.exit && knows(world, world.player.x, world.player.y)) this.#exit(c, X(way.exit.x), Y(way.exit.y), way.exit.angle, size);
    if (!this.follow) this.#names(c, world, X, Y, w);
    if (world.has('perk:echo')) this.#heard(c, world, X, Y, size);
    for (const q of target?.also ?? []) if (knows(world, q.x, q.y)) this.#gem(c, X(q.x), Y(q.y), size * 0.4);
    if (target) this.#goal(c, w, h, X, Y, target, size, dt);
    this.#player(c, X(world.player.x), Y(world.player.y), world.player.angle, size);
  }

  /** With the earring from Dr. Sen's room you hear patrols nearby, so the map can show them. */
  #heard(c, world, X, Y, s) {
    const { player } = world;
    for (const o of [...world.guards, ...world.drones]) {
      if (o.state === 'docked' || Math.hypot(o.x - player.x, o.y - player.y) > 420) continue;
      c.save();
      c.translate(X(o.x), Y(o.y));
      c.rotate(o.angle);
      this.#arrow(c, s * 0.75, o.high ? '#ffb65c' : '#ff6a48', false);
      c.restore();
    }
  }

  /** The doorway to take next: a yellow chevron through it. */
  #exit(c, x, y, angle, s) {
    c.save();
    c.translate(x, y);
    c.rotate(Math.round(angle / (Math.PI / 2)) * (Math.PI / 2));
    for (const [width, color] of [[5, C.ink], [2.4, C.goal]]) {
      c.lineWidth = width;
      c.strokeStyle = color;
      c.lineCap = c.lineJoin = 'round';
      c.beginPath();
      c.moveTo(-s * 0.3, -s * 0.6);
      c.lineTo(s * 0.3, 0);
      c.lineTo(-s * 0.3, s * 0.6);
      c.stroke();
    }
    c.restore();
  }

  /** Full map only: the name of every room the player has been in or seen. */
  #names(c, world, X, Y, width) {
    const { level } = world;
    const sums = new Map();
    world.explored.forEach((on, i) => {
      const room = on && level.rooms[i];
      if (!room) return;
      const s = sums.get(room) ?? [0, 0, 0];
      sums.set(room, [s[0] + (i % level.cols) + 0.5, s[1] + Math.floor(i / level.cols) + 0.5, s[2] + 1]);
    });
    const px = width < 420 ? 10.5 : 13;
    c.font = `600 ${px}px "IBM Plex Sans Condensed", "Arial Narrow", sans-serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineJoin = 'round';
    c.lineWidth = 3.5;
    c.strokeStyle = C.ink;
    const placed = [];
    for (const [room, [x, y, n]] of [...sums].sort((a, b) => b[1][2] - a[1][2])) {
      const name = level.def.rooms[room];
      if (!name || n < 5) continue;
      const half = c.measureText(name).width / 2 + 2;
      const cx = Math.max(half, Math.min(width - half, X((x / n) * TILE)));
      let cy = Y((y / n) * TILE);
      for (let i = 0; i < 6 && placed.some((q) => Math.abs(q.x - cx) < q.half + half && Math.abs(q.y - cy) < px + 1); i++) cy += px + 2;
      placed.push({ x: cx, y: cy, half });
      c.strokeText(name, cx, cy);
      c.fillStyle = '#dfe6ff';
      c.fillText(name, cx, cy);
    }
  }

  #gem(c, x, y, r) {
    c.save();
    c.translate(x, y);
    c.rotate(Math.PI / 4);
    c.fillStyle = C.ink;
    c.fillRect(-r - 2.6, -r - 2.6, r * 2 + 5.2, r * 2 + 5.2);
    c.fillStyle = '#fffdf4';
    c.fillRect(-r - 1.2, -r - 1.2, r * 2 + 2.4, r * 2 + 2.4);
    c.fillStyle = C.goal;
    c.fillRect(-r, -r, r * 2, r * 2);
    c.restore();
  }

  #door(c, x, y, w, open, s) {
    c.lineCap = 'butt';
    if (open) {
      // two jambs with a clear gap
      c.fillStyle = C.open;
      c.fillRect(x, y - 2.5, 2, 5);
      c.fillRect(x + w - 2, y - 2.5, 2, 5);
      return;
    }
    c.fillStyle = C.locked;
    c.fillRect(x, y - 1.8, w, 3.6);
    // padlock, so locked doesn't rely on colour alone
    const cx = x + w / 2;
    const b = s * 0.42;
    c.fillStyle = C.ink;
    c.fillRect(cx - b - 1.2, y - b - 1.2, b * 2 + 2.4, b * 2 + 2.4);
    c.strokeStyle = c.fillStyle = C.locked;
    c.lineWidth = 1.2;
    c.fillRect(cx - b, y - b * 0.2, b * 2, b * 1.2);
    c.beginPath();
    c.arc(cx, y - b * 0.2, b * 0.62, Math.PI, 0);
    c.stroke();
  }

  #place(c, x, y, p, s) {
    const r = s * 0.5;
    c.lineWidth = 1.3;
    if (p.kind === 'hide') {
      // a locker: upright box with a door line
      c.fillStyle = C.ink;
      c.fillRect(x - r * 0.8, y - r, r * 1.6, r * 2);
      c.strokeStyle = C.hide;
      c.strokeRect(x - r * 0.8, y - r, r * 1.6, r * 2);
      c.beginPath();
      c.moveTo(x, y - r * 0.5);
      c.lineTo(x, y + r * 0.5);
      c.stroke();
      return;
    }
    c.fillStyle = p.used ? C.used : C.device;
    c.beginPath();
    c.arc(x, y, p.used ? r * 0.5 : r * 0.75, 0, Math.PI * 2);
    c.fill();
    if (p.used) return;
    c.fillStyle = C.ink;
    c.beginPath();
    c.arc(x, y, r * 0.3, 0, Math.PI * 2);
    c.fill();
  }

  /** On the map, a diamond. Off the edge, an arrow on the border pointing the way. */
  #goal(c, w, h, X, Y, target, s, dt) {
    const m = (this.marker ??= { x: target.x, y: target.y });
    const ease = still.matches ? 1 : 1 - Math.exp(-6 * dt);
    m.x += (target.x - m.x) * ease;
    m.y += (target.y - m.y) * ease;
    const pad = s + 3;
    const top = pad + (this.follow ? 17 : 0); // room name
    const px = X(m.x);
    const py = Y(m.y);
    const inside = px > pad && py > top && px < w - pad && py < h - pad;
    c.save();
    if (inside) {
      const beat = still.matches ? 0.5 : (this.time * 0.8) % 1;
      c.globalAlpha = (1 - beat) * 0.7;
      c.strokeStyle = C.goal;
      c.lineWidth = 1.5;
      c.beginPath();
      c.arc(px, py, s * (0.8 + beat * 1.2), 0, Math.PI * 2);
      c.stroke();
      c.globalAlpha = 1;
      this.#gem(c, px, py, s * 0.58);
    } else {
      const dx = px - w / 2;
      const dy = py - h / 2;
      const t = Math.min((w / 2 - pad) / Math.max(1e-6, Math.abs(dx)), (dy < 0 ? h / 2 - top : h / 2 - pad) / Math.max(1e-6, Math.abs(dy)));
      c.translate(w / 2 + dx * t, h / 2 + dy * t);
      c.rotate(Math.atan2(dy, dx));
      this.#arrow(c, s * 0.95, C.goal, false);
    }
    c.restore();
  }

  #arrow(c, r, color, notch) {
    c.beginPath();
    c.moveTo(r, 0);
    c.lineTo(-r * 0.75, r * 0.72);
    if (notch) c.lineTo(-r * 0.35, 0);
    c.lineTo(-r * 0.75, -r * 0.72);
    c.closePath();
    c.lineJoin = 'round';
    c.strokeStyle = C.ink;
    c.lineWidth = 3;
    c.stroke();
    c.fillStyle = color;
    c.fill();
  }

  #player(c, x, y, angle, s) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    this.#arrow(c, s * 0.95, C.you, true);
    c.restore();
  }
}
