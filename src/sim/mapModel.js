import { TILE } from '../config.js';

// What the player is allowed to know about the building. Pure rules, no drawing.

/** Explored cells as hex text, small enough to live in a save. */
export function packCells(cells) {
  let out = '';
  for (let i = 0; i < cells.length; i += 4) {
    out += (cells[i] | (cells[i + 1] << 1) | (cells[i + 2] << 2) | (cells[i + 3] << 3)).toString(16);
  }
  return out;
}

/** @returns {Uint8Array|null} null if missing or made for a differently sized level */
export function unpackCells(text, length) {
  if (typeof text !== 'string' || text.length !== Math.ceil(length / 4)) return null;
  const cells = new Uint8Array(length);
  for (let i = 0; i < length; i++) cells[i] = (parseInt(text[i >> 2], 16) >> (i & 3)) & 1;
  return cells;
}

export const knows = (world, x, y) => {
  const { cols } = world.level;
  return world.explored[Math.floor(y / TILE) * cols + Math.floor(x / TILE)] === 1;
};

export function currentRoom(world) {
  const { level, player } = world;
  return level.rooms[Math.floor(player.y / TILE) * level.cols + Math.floor(player.x / TILE)] ?? null;
}

/** Doors appear once the floor on either side has been seen. Secret ones only once they are open. */
export function knownDoors(world) {
  return world.level.doors
    .filter((d) => {
      if (secretDoor(world, d.id)) return false;
      for (let x = d.x + TILE / 2; x < d.x + d.w; x += TILE) {
        if (knows(world, x, d.y - TILE / 2) || knows(world, x, d.y + TILE * 1.5)) return true;
      }
      return false;
    })
    .map((d) => ({ id: d.id, x: d.x, y: d.y, w: d.w, h: d.h, open: world.has(`open:${d.id}`) }));
}

/** A disguised door nobody has found yet. Nothing may give it away. */
export const secretDoor = (world, id) => !world.has(`open:${id}`) && world.level.doors.some((d) => d.id === id && d.look === 'panel');

/** Barriers of light, once the floor under them has been seen. */
export function knownFields(world) {
  return world.level.fields
    .filter((f) => knows(world, f.x + f.w / 2, f.y + f.h / 2))
    .map((f) => ({ id: f.id, x: f.x, y: f.y, w: f.w, h: f.h, open: world.has(f.unless) }));
}

/** Hiding spots and devices in explored rooms. Notes are clues, so they never appear. */
export function knownPlaces(world) {
  return world.level.interactables
    .filter((it) => it.type !== 'read' && knows(world, it.x, it.y) && !secretDoor(world, it.id))
    .map((it) => ({ id: it.id, x: it.x, y: it.y, kind: it.type === 'hide' ? 'hide' : 'device', used: Boolean(it.once && world.has(`done:${it.id}`)) }));
}

const holds = (world, cond) =>
  (cond === null ? [] : Array.isArray(cond) ? cond : [cond]).every((f) => (f[0] === '!' ? !world.has(f.slice(1)) : world.has(f)));

/**
 * Where the current objective is, or null if it has no place. `targets` gives, per objective:
 *   'id'                       an interactable, or a name from `spots`
 *   [x, y]                     a spot in tiles
 *   [[cond, goal, 'reach']..]  the first line that holds. cond: null, 'flag', '!flag' or a list of them;
 *                              'reach' skips the line while the way there is shut. goal may be a list: the nearest one.
 */
export function objectiveTarget(world) {
  const { level, player } = world;
  const spot = level.def.targets?.[world.objective];
  if (!spot) return null;
  const find = (id) => {
    const words = level.def.places?.[id] ?? [id, 'the marker'];
    const at = level.def.spots?.[id];
    if (at) return { id, x: at[0] * TILE, y: at[1] * TILE, words };
    const it = level.interactables.find((i) => i.id === id);
    return it ? { id, x: it.x, y: it.y, words } : null;
  };
  const far = (t) => Math.hypot(t.x - player.x, t.y - player.y);
  const pick = (goal) => {
    if (!Array.isArray(goal)) return find(goal);
    const [first, ...also] = goal.map(find).sort((a, b) => far(a) - far(b));
    return { ...first, also };
  };
  if (typeof spot === 'string') return find(spot);
  if (typeof spot[0] === 'number') return { id: world.objective, x: spot[0] * TILE, y: spot[1] * TILE, words: [world.objective, 'the marker'] };
  for (const [cond, goal, reach] of spot) {
    if (!holds(world, cond)) continue;
    const t = pick(goal);
    const from = player.hidden ? player.returnTo : player;
    if (t && (!reach || world.nav.connected(from.x, from.y, t.x, t.y))) return t;
  }
  return null;
}

/** Walking route to the objective, cut off where unexplored floor begins. */
export function knownRoute(world, target, path = target && world.nav.path(world.player.x, world.player.y, target.x, target.y)) {
  const { player } = world;
  if (!path) return [];
  const out = [{ x: player.x, y: player.y }];
  for (const p of path) {
    const from = out.at(-1);
    const steps = Math.max(1, Math.ceil(Math.hypot(p.x - from.x, p.y - from.y) / 8));
    for (let i = 1; i <= steps; i++) {
      const x = from.x + ((p.x - from.x) * i) / steps;
      const y = from.y + ((p.y - from.y) * i) / steps;
      if (knows(world, x, y)) continue;
      const k = (i - 1) / steps;
      out.push({ x: from.x + (p.x - from.x) * k, y: from.y + (p.y - from.y) * k });
      return out;
    }
    out.push(p);
  }
  return out;
}
