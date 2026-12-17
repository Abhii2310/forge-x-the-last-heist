import { GUARD } from '../config.js';
import { angleDiff, lineClear } from './geometry.js';

/** Light falling on a point, 0 (dark) to 1 (fully lit). Shadows behind tall cover count. */
export function lightAt(world, x, y) {
  let total = 0;
  for (const l of world.level.lights) {
    if (l.decor || !world.lightOn(l)) continue;
    const d = Math.hypot(l.x - x, l.y - y);
    if (d >= l.r) continue;
    const k = 1 - d / l.r;
    const v = k * k * (l.i ?? 1) * 1.5;
    if (v > 0.04 && lineClear(world.solids, l.x, l.y, x, y)) total += v;
  }
  return Math.min(1, total);
}

/** Can the observer see any part of the player right now? */
export function canSee(world, observer, player) {
  if (player.hidden || player.masked) return false;
  const fov = observer.fov ?? GUARD.fov;
  const range = observer.range ?? GUARD.range;
  const dx = player.x - observer.x;
  const dy = player.y - observer.y;
  const d = Math.hypot(dx, dy);
  if (d > range) return false;
  const close = !observer.fov && d < GUARD.closeSense && !player.crouching;
  if (!close && Math.abs(angleDiff(Math.atan2(dy, dx), observer.angle)) > fov) return false;
  // Centre plus both shoulders: peeking a shoulder out is a risk, but a fair one.
  const sx = (-dy / (d || 1)) * 6;
  const sy = (dx / (d || 1)) * 6;
  for (const k of [0, 1, -1]) {
    if (lineClear(world.solids, observer.x, observer.y, player.x + sx * k, player.y + sy * k, player.crouching && !observer.high)) {
      return true;
    }
  }
  return false;
}

/** Awareness gained per second. 0 when unseen. */
export function exposure(world, observer, player) {
  if (!canSee(world, observer, player)) return 0;
  const range = observer.range ?? GUARD.range;
  const d = Math.hypot(player.x - observer.x, player.y - observer.y) / range;
  let rate = 3.4 + (0.65 - 3.4) * Math.min(1, d * 1.15);
  if (player.crouching) rate *= 0.65;
  // Drones film what is lit. Guards carry their own torch.
  rate *= observer.high ? 0.1 + 0.9 * Math.min(1, player.light * 1.4) : 0.5 + 0.5 * player.light;
  return rate;
}
