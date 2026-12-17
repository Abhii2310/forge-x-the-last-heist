import { TILE } from '../config.js';
import { currentRoom, secretDoor } from '../sim/mapModel.js';

// Marks drawn over the world to help people find their way. They are paint on
// top of the picture: nothing here adds light a guard could see you by.

const GOLD = 0xffd23f;
const INK = 0x0a0f22;
const LOCK = 0xff6a48;
const KIND = { hide: 0x7fe8bd, read: 0xece4d4 };
const DEVICE = 0x8fc4ff;

const fade = (d, near, far) => Math.max(0, Math.min(1, (far - d) / (far - near)));

function diamond(g, x, y, r, color, alpha) {
  const pts = (k) => [{ x, y: y - k }, { x: x + k, y }, { x, y: y + k }, { x: x - k, y }];
  g.fillStyle(INK, 0.85 * alpha).fillPoints(pts(r + 3), true);
  g.fillStyle(color, alpha).fillPoints(pts(r), true);
}

function chevron(g, x, y, angle, r, color, alpha) {
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  const at = (u, v) => ({ x: x + u * c - v * s, y: y + u * s + v * c });
  const pts = [at(-r * 0.5, -r), at(r * 0.5, 0), at(-r * 0.5, r)];
  g.lineStyle(7, INK, 0.6 * alpha).strokePoints(pts);
  g.lineStyle(3.6, color, alpha).strokePoints(pts);
}

function padlock(g, x, y, alpha) {
  g.fillStyle(INK, 0.86 * alpha).fillCircle(x, y, 10.5);
  g.lineStyle(1.4, LOCK, 0.9 * alpha).strokeCircle(x, y, 10.5);
  g.fillStyle(LOCK, alpha).fillRect(x - 4.4, y - 1, 8.8, 6.4);
  g.lineStyle(1.8, LOCK, alpha).beginPath();
  g.arc(x, y - 1.2, 2.9, Math.PI, 0);
  g.strokePath();
}

/** Small glints over things that can be used, so they read as more than furniture. */
function drawThings(g, world, t, goal) {
  const { level, player: p, focus } = world;
  const room = currentRoom(world);
  for (const it of level.interactables) {
    const d = Math.hypot(it.x - p.x, it.y - p.y);
    if (d > 230 || it === focus || it.id === goal?.id || !world.available(it)) continue;
    if (level.rooms[Math.floor(it.y / TILE) * level.cols + Math.floor(it.x / TILE)] !== room) continue;
    // Secret doors and hidden prototypes are for the player to find.
    if (secretDoor(world, it.id) || it.effects?.some(([, f]) => String(f).startsWith('perk:'))) continue;
    const a = it.type === 'read' ? fade(d, 60, 130) * 0.6 : fade(d, 110, 230) * 0.8;
    if (a > 0.02) diamond(g, it.x, it.y - 36 + Math.sin(t * 2 + it.x) * 1.2, it.type === 'read' ? 2.6 : 3.8, KIND[it.type] ?? DEVICE, a);
  }
}

function drawLocks(g, world) {
  const { level, player: p } = world;
  for (const d of level.doors) {
    if (world.has(`open:${d.id}`) || secretDoor(world, d.id)) continue;
    const a = fade(Math.hypot(d.x + d.w / 2 - p.x, d.y + d.h / 2 - p.y), 150, 300);
    if (a > 0.02) padlock(g, d.x + d.w / 2, d.y - 20, a);
  }
}

/** Dots on the floor, from the player to the doorway or the goal. Only shown to someone who needs them. */
function drawTrail(g, way, t, strength) {
  const { points, exit } = way;
  const end = exit ? exit.length * TILE : Infinity;
  let walked = 0;
  let next = 30;
  for (let i = 1; i < points.length && walked < end; i++) {
    const a = points[i - 1];
    const b = points[i];
    const d = Math.hypot(b.x - a.x, b.y - a.y);
    for (; next <= walked + d && next < end; next += 24) {
      const k = (next - walked) / d;
      const wave = 0.55 + 0.45 * Math.sin(next * 0.035 - t * 5);
      g.fillStyle(INK, 0.5 * strength).fillEllipse(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k, 11, 7);
      g.fillStyle(GOLD, strength * wave).fillEllipse(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k, 7.5, 4.6);
    }
    walked += d;
  }
}

/**
 * @param help 0 to 2: how lost the player seems. More help means brighter marks and a trail.
 * @returns where the soft gold glow belongs, or null
 */
export function drawWayfinding(g, world, { way, help }, t) {
  const p = world.player;
  if (!p.hacking) {
    drawLocks(g, world);
    drawThings(g, world, t, way?.target);
  }
  if (!way || p.hacking || p.hidden) return null;
  const bright = [0.72, 0.88, 1][help];
  if (help) drawTrail(g, way, t, help === 2 ? 0.95 : 0.6);
  const { exit, target } = way;
  if (exit) {
    // Doorways sit square in the walls, so their arrows do too.
    const angle = Math.round(exit.angle / (Math.PI / 2)) * (Math.PI / 2);
    for (let i = 0; i < 3; i++) {
      const k = (i - 1) * 13;
      const pulse = 0.45 + 0.55 * Math.max(0, Math.sin(t * 4 - i * 0.9));
      chevron(g, exit.x + Math.cos(angle) * k, exit.y + Math.sin(angle) * k, angle, 8 + help, GOLD, bright * pulse);
    }
    return { x: exit.x, y: exit.y, size: 130 + help * 30, alpha: 0.2 + help * 0.1 };
  }
  for (const q of [target, ...(target.also ?? [])]) diamond(g, q.x, q.y - 62 + Math.sin(t * 3) * 3, 7.5 + help, GOLD, bright);
  return { x: target.x, y: target.y - 20, size: 120 + help * 30, alpha: 0.16 + help * 0.1 };
}
